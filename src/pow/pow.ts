/* The proof-of-work engine. Finds every proof your empire owes the ledger — toys being made, the day's
 * digging and popping, grabs to finish — hashes them on a pool of Web Workers, and submits each proof
 * the moment the chain will accept it.
 *
 * Since v0.24 a job is a challenge the chain hands out, and a proof is a nonce with a low enough score
 * (target.ts). The challenge stays the same while the job lives, so the engine keeps the lowest score
 * found so far: once it is low enough for the *next* block, it is sent. Makes and grabs open late and
 * get easier with age, so hashing starts just early enough to be ready when they open; a day's dig or
 * pop is one fixed amount of work, done straight away. Workers go to the jobs closest to finishing; a
 * WebGPU device, when there is one (gpu.ts), takes the biggest. */
import { live } from '../chain/live';
import { empire, isRig, type PlayerState } from '../game/empire';
import { txq } from '../wallet/queue';
import { wallet } from '../wallet/wallet';
import { scoreLimit, scoreOf, timedSteps, timedWork } from './target';
import { GpuHasher, proofHex } from './gpu';
import { safeEach } from '../core/util';
import { leader } from '../core/leader';
import { b64Hex, num, type RawProduction, type RawWindow } from '../chain/lcd';
import { fmtWait, toy } from '../lore';

export type TaskKind = 'build' | 'mine' | 'refine' | 'raid';
export type TaskStatus = 'idle' | 'hashing' | 'submitting' | 'done' | 'failed';

export interface PowTask {
  id: string;
  kind: TaskKind;
  objectId: string;        // struct (build/mine/refine) or fleet (raid)
  planetId?: string;
  /** What is hashed: 32 bytes the chain chose, as hex. */
  challenge: string;
  /** A make or a grab: when it began, and the range it gets easier over (a grab's follows the fort). */
  start: number;
  range: number;
  /** A day's dig or pop instead: the hashes it takes on average, the first height it may be sent, and
   * the chain time (unix seconds) when the day, and the step with it, is over. */
  day?: { work: number; opens: number; deadline: number };
  account: number;
  playerId: string;
  label: string;
  /** The lowest score found so far (a digest sorts by its score). */
  best: { nonce: string; hash: string } | null;
  hashes: number;
  rate: number;            // hashes / s, smoothed
  workers: number;
  status: TaskStatus;
  jobId?: string;
  error?: string;
  /** No auto-submit before this height (after a refusal). */
  holdUntil?: number;
  /** Refusals in a row, for how long to wait before the next try. */
  refused?: number;
  /** The chain took it. */
  landed?: boolean;
  /** A raid's isle owner: their Elder Wyrm, standing at home, keeps the plunder out. */
  owner?: string;
  /** Why a ripe chant is not being spoken yet (their Wyrm still guards the isle). */
  waits?: string;
  createdAt: number;
  doneAt?: number;
}

type Fn = () => void;
const SETTINGS = 'pippop.chant';
const STEADY = 'pippop.chant.rate';
/** The best proof per challenge, so a reload does not start a day's dig over. */
const BEST = 'pippop.chant.best';

export type PowEngineKind = 'auto' | 'cpu' | 'gpu';
interface PowSettings { enabled: boolean; threads: number; autoSubmit: boolean; engine: PowEngineKind; signers?: Record<string, number> }
/** The GPU lane: `available` once a WebGPU device is up; `error` says why it isn't. */
export interface GpuState { available: boolean; adapter: string; rate: number; task: string | null; error?: string }

class PowEngine {
  tasks = new Map<string, PowTask>();
  private workers: { w: Worker; task: string | null }[] = [];
  private listeners = new Set<Fn>();
  private emitTimer = 0;
  settings: PowSettings;
  totalHashes = 0;
  rate = 0;
  private rateWindow: { t: number; n: number }[] = [];
  gpu: GpuState = { available: false, adapter: '', rate: 0, task: null };
  private gpuHasher: GpuHasher | null = null;
  private gpuOpening = false;

  constructor() {
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    this.settings = { enabled: true, threads: Math.max(1, Math.min(8, Math.floor(cores / 2))), autoSubmit: true, engine: 'auto' };
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem(SETTINGS) || '{}')); } catch { /* defaults */ }
    if (typeof window === 'undefined') return;
    try { this.helping = new Map(JSON.parse(localStorage.getItem('pippop.chant.help') || '[]')); } catch { /* none */ }
    for (const pid of this.helping.keys()) empire.watch(pid);
    empire.onChange(() => this.discover());
    // forgotten or replaced in any tab: every tab hears it, and its chants for that soulstone stop
    wallet.onForget(() => this.resetForVault());
    leader.onChange(() => this.schedule());
    live.onBlock(() => { this.tick(); });
    txq.onSettled((j) => {
      for (const t of this.tasks.values()) {
        if (t.jobId !== j.id) continue;
        if (j.status === 'success') { t.status = 'done'; t.landed = true; t.doneAt = Date.now(); this.release(t.id); this.forget(t); }
        else {
          // Keep the proof: it stays good while its job lives. The ledger says when a job opens; for
          // anything else, look again at what the job is now and wait a little longer each time.
          const why = `${j.log || ''} ${j.error || ''}`, opens = /not_open until height (\d+)/.exec(why);
          t.status = 'idle'; t.error = j.error; t.jobId = undefined;
          t.refused = (t.refused || 0) + 1;
          t.holdUntil = opens ? Number(opens[1]) - 1 : live.height + Math.min(40, 2 ** t.refused);
          void empire.refresh(t.playerId);
        }
        this.emit();
      }
    });
    setInterval(() => this.sampleRate(), 1000);
  }

  onChange(f: Fn) { this.listeners.add(f); f(); return () => this.listeners.delete(f); }

  /* Playing with the busy box helps for real: for a little while after each twirl the engine hashes
   * on every spare core, and starts on jobs well before they open (so a proof is ready the moment they
   * do). */
  private boostUntil = 0;
  private boostTimer = 0;
  get boosting() { return Date.now() < this.boostUntil; }
  boost(ms = 8000) {
    const was = this.boosting;
    this.boostUntil = Date.now() + ms;
    clearTimeout(this.boostTimer);
    this.boostTimer = window.setTimeout(() => { this.schedule(); this.emit(); }, ms + 50);
    if (!was) { this.schedule(); this.emit(); }
  }
  private threadsNow() {
    const cores = navigator.hardwareConcurrency || 4;
    return this.boosting ? Math.max(this.settings.threads, Math.min(12, cores - 1)) : this.settings.threads;
  }
  private emit() {
    if (this.emitTimer) return;
    this.emitTimer = window.setTimeout(() => { this.emitTimer = 0; safeEach(this.listeners, (f) => f()); }, 120);
  }

  save(patch: Partial<PowSettings>) {
    Object.assign(this.settings, patch);
    try { localStorage.setItem(SETTINGS, JSON.stringify(this.settings)); } catch { /* ignore */ }
    if (patch.threads != null) { for (const x of this.workers) x.w.terminate(); this.workers = []; }
    this.schedule();
    this.emit();
  }

  /** Hashes a proof takes on average if it lands in the block at `height`; 0 while none would be taken. */
  private workAt(t: PowTask, height: number): number {
    if (t.day) return height >= t.day.opens ? t.day.work : 0;
    return timedWork(t.start, height, t.range);
  }
  /** True when the best proof so far would be taken in the next block. */
  private ripe(t: PowTask): boolean {
    return !!t.best && live.height > 0 && scoreOf(t.best.hash) <= scoreLimit(this.workAt(t, live.height + 1));
  }

  /** The soonest a job can be done, and whether to hash for it now. For each step its work falls by,
   * it is done when that step has come and the hashing it takes is through (hashing ahead counts); the
   * soonest step is the plan. Hashing waits until it would be ready just in time, with a margin for bad
   * luck, and stops once the best proof in hand is as early as any new one would be. */
  private plan(t: PowTask, pace = this.pace()): { secs: number; hash: boolean; work: number } {
    const next = live.height + 1;
    const steps = t.day ? [{ height: t.day.opens, work: t.day.work }] : timedSteps(t.start, t.range);
    const score = t.best ? scoreOf(t.best.hash) : null;
    let have = Infinity, soon = Infinity, wait = 0, grind = 0, work = 0;
    for (const s of steps) {
      const w = Math.max(0, s.height - next) * live.blockTime, g = s.work / Math.max(1, pace);
      if (w >= soon && w >= have) break;               // easier steps only come later
      if (have === Infinity && score != null && score <= scoreLimit(s.work)) have = w;
      if (Math.max(w, g) < soon) { soon = Math.max(w, g); wait = w; grind = g; work = s.work; }
    }
    const better = have > soon + live.blockTime || have === Infinity;
    return { secs: Math.min(have, soon), hash: better && work > 0 && (this.boosting || wait <= grind * 3 + 5), work };
  }

  /** When a job will be done, as a player feels it: seconds left and how far along it is (0..1). */
  eta(t: PowTask): { secs: number; frac: number } {
    const h = live.height;
    if (!h) return { secs: Infinity, frac: 0 };
    if (t.status === 'submitting' || (this.ripe(t) && !t.waits)) return { secs: 0, frac: 1 };
    const raw = this.plan(t).secs;
    // a time only ever counts down smoothly: good news shows at once, bad news creeps in
    const now = performance.now(), was = this.shown.get(t.id);
    let secs = raw;
    if (was && Number.isFinite(was.secs)) {
      const ticking = Math.max(0, was.secs - (now - was.at) / 1000);
      // many places ask each second; the reckoning moves on at most once a second
      if (now - was.at < 1000) secs = Math.min(raw, ticking);
      else if (raw > ticking) secs = ticking + (raw - ticking) * 0.08;
    }
    if (!was || now - was.at >= 1000 || secs < (was.secs - (now - was.at) / 1000)) this.shown.set(t.id, { secs, at: now });
    if (this.shown.size > 200) this.shown.clear();
    // a make or a grab fills up with time, a day's dig or pop with the hashing done for it
    const past = Math.max(0, h - t.start) * live.blockTime;
    const frac = t.day ? (this.ripe(t) ? 1 : t.hashes / (t.hashes + t.day.work)) : past / Math.max(1, past + secs);
    return { secs: t.waits ? Infinity : secs, frac: Math.max(0.03, Math.min(0.97, frac)) };
  }

  /** What a player reads for a task: its time left, or the one thing it waits for. */
  say(t: PowTask): string { return t.waits === 'juice' ? 'Juice' : t.waits === 'raid' ? 'Raid' : t.waits ? 'Bear' : fmtWait(this.eta(t).secs); }

  get active() { return [...this.tasks.values()].filter((t) => t.status !== 'done'); }

  /* ── Discovery: what does the empire owe? ─────────────────────────── */

  /** Guildmates whose proofs this browser grinds (player id → our signing account). The chain
   * accepts a proof from anyone the owner granted the matching Hash permission. */
  helping = new Map<string, number>();

  help(playerId: string, signer: number) {
    const fresh = !this.helping.has(playerId);
    this.helping.set(playerId, signer);
    this.saveHelping();
    if (fresh) empire.watch(playerId);
    this.discover();
  }
  private raidWatch = new Set<string>();
  stopHelping(playerId: string) {
    this.helping.delete(playerId);
    this.saveHelping();
    empire.unwatch(playerId);
    this.discover();
  }
  /** Sign one player's proofs with another key (a linked field key with the Hash permissions). */
  setSigner(playerId: string, account: number | null) {
    const m = { ...(this.settings.signers || {}) };
    if (account == null) delete m[playerId]; else m[playerId] = account;
    // Tasks already found keep their signer: let them be found again with the new one.
    for (const [id, t] of this.tasks) if (t.playerId === playerId && t.status !== 'submitting') { this.release(id); this.tasks.delete(id); }
    this.save({ signers: m });
    this.discover();
  }
  /** The soulstone was forgotten or replaced (in this tab or another): its chants stop here, unsung and
   * unspoken, and every per-vault setting (crew, signers) goes, since they name accounts of a phrase that is gone. */
  resetForVault() {
    for (const id of this.tasks.keys()) this.release(id);
    this.tasks.clear();
    const crew = [...this.helping.keys()];
    this.helping.clear();
    this.saveHelping();
    for (const pid of crew) empire.unwatch(pid);
    this.save({ signers: {} });
    this.discover();
  }
  private saveHelping() { try { localStorage.setItem('pippop.chant.help', JSON.stringify([...this.helping])); } catch { /* ignore */ } }

  discover() {
    const seen = new Set<string>();
    for (const p of empire.players.values()) {
      // a warden whose soulstone was just forgotten lingers in the empire a moment: it owes us nothing now
      if (p.account >= 0 && !wallet.byPlayer(p.playerId)) continue;
      for (const t of tasksFor(p, p.account < 0 ? this.helping.get(p.playerId) : this.settings.signers?.[p.playerId])) {
        seen.add(t.id);
        const had = this.tasks.get(t.id);
        if (!had) { t.best = this.recall(t.challenge); this.tasks.set(t.id, t); continue; }
        // the same job as it is now: a fort built up or knocked down moves a grab's range
        had.range = t.range; had.day = t.day;
        // it went away for a while (no ore, a read that failed) and is back, its best proof with it
        if (had.status === 'done' && !had.landed) { had.status = 'idle'; had.doneAt = undefined; }
      }
    }
    // a raid's isle owner is followed while the raid lasts: the chant waits on their Elder Wyrm
    const owners = new Set([...this.tasks.values()].filter((t) => t.kind === 'raid' && seen.has(t.id) && t.owner).map((t) => t.owner!));
    for (const o of owners) if (!this.raidWatch.has(o)) { this.raidWatch.add(o); empire.watch(o); }
    for (const o of [...this.raidWatch]) if (!owners.has(o)) { this.raidWatch.delete(o); empire.unwatch(o); }
    for (const t of this.tasks.values()) t.waits = waitsOf(t);
    // A task whose condition went away (built, clock reset, raid over) retires.
    for (const [id, t] of this.tasks) {
      if (!seen.has(id) && t.status !== 'submitting') {
        if (t.status !== 'done') { t.status = 'done'; t.doneAt = t.doneAt ?? Date.now(); }
        this.release(id);
        if (Date.now() - (t.doneAt || 0) > 10 * 60_000) this.tasks.delete(id);
      }
    }
    this.schedule();
    this.emit();
  }

  /* ── Each block: submit what's ready, re-plan the workers ─────────── */

  private tick() {
    for (const t of this.tasks.values()) {
      if (t.status === 'done' || t.status === 'submitting') continue;
      // the day is over: the step is lost, and the next one is a new job
      if (t.day && live.now() >= t.day.deadline) { t.status = 'done'; t.doneAt = Date.now(); this.release(t.id); this.forget(t); continue; }
      if (!t.best) continue;
      this.offer(t);
    }
    this.schedule();
    this.emit();
  }

  /** Send a job's best proof if the chain would take it in the next block. */
  private offer(t: PowTask) {
    t.waits = waitsOf(t);
    if (!leader.isLeader || !this.settings.autoSubmit || t.waits || t.status === 'submitting' || t.status === 'done') return;
    if ((t.holdUntil && live.height < t.holdUntil) || !this.ripe(t)) return;
    this.submit(t);
  }

  submit(t: PowTask) {
    if (!t.best || !wallet.account(t.account)) return;
    const value: Record<string, unknown> = t.kind === 'raid'
      ? { fleetId: t.objectId, proof: t.best.hash, nonce: t.best.nonce }
      : { structId: t.objectId, proof: t.best.hash, nonce: t.best.nonce };
    const type = { build: 'MsgStructBuildComplete', mine: 'MsgStructOreMinerComplete', refine: 'MsgStructOreRefineryComplete', raid: 'MsgPlanetRaidComplete' }[t.kind];
    try {
      const job = txq.enqueue({ typeUrl: `/structs.structs.${type}`, value }, { account: t.account, playerId: t.playerId, source: 'pow', label: t.label, front: true, maxAttempts: 2 });
      t.jobId = job.id;
      t.status = 'submitting';
      this.release(t.id);
    } catch (e) {
      t.error = (e as Error).message;
    }
    this.emit();
  }

  /** Point the worker pool at the most promising tasks. */
  private schedule() {
    // Only the signing tab hashes, and only while its vault is open: a locked vault grinds nothing.
    const active = this.settings.enabled && leader.isLeader;
    const gpuOn = active && this.settings.engine !== 'cpu';
    if (gpuOn) this.openGpu();
    const g = gpuOn ? this.gpuHasher : null;
    const want = active && !(g && this.settings.engine === 'gpu') ? this.threadsNow() : 0;
    const pace = this.pace();
    const candidates = [...this.tasks.values()]
      .filter((t) => (t.status === 'idle' || t.status === 'hashing') && live.height > 0 && wallet.account(t.account))
      .map((t) => ({ t, ...this.plan(t, pace) }))
      .filter((c) => c.hash)
      .sort((a, b) => a.secs - b.secs || a.t.createdAt - b.t.createdAt);
    // The GPU takes the biggest job, leaving the CPU threads the rest; with a single one they share it.
    let gpuTask: string | null = null;
    if (g && candidates.length) {
      const big = candidates.reduce((a, b) => (b.work > a.work ? b : a));
      gpuTask = big.t.id;
      if (candidates.length > 1) candidates.splice(candidates.indexOf(big), 1);
    }
    if (g) {
      if (gpuTask) { const t = this.tasks.get(gpuTask)!; g.run(t.id, t.challenge, t.best?.hash ?? ''); } else g.stop();
      this.gpu.task = g.task;
    } else if (this.gpuHasher) { this.gpuHasher.stop(); this.gpu.task = null; this.gpu.rate = 0; }
    // Spread threads: each candidate gets ⌊want/n⌋, the closest get the remainder.
    const plan = new Map<string, number>();
    if (candidates.length && want) {
      const n = Math.min(candidates.length, want);
      for (let i = 0; i < want; i++) { const id = candidates[i % n].t.id; plan.set(id, (plan.get(id) || 0) + 1); }
    }
    // Grow or shrink the pool.
    while (this.workers.length < want) this.workers.push({ w: this.spawn(), task: null });
    while (this.workers.length > want) this.workers.pop()!.w.terminate();
    // Keep workers already on a planned task; reassign the rest.
    const have = new Map<string, number>();
    for (const x of this.workers) if (x.task && plan.has(x.task) && (have.get(x.task) || 0) < plan.get(x.task)!) have.set(x.task, (have.get(x.task) || 0) + 1); else if (x.task) { x.w.postMessage({ type: 'stop' }); x.task = null; }
    for (const x of this.workers) {
      if (x.task) continue;
      const next = [...plan].find(([id, k]) => (have.get(id) || 0) < k);
      if (!next) break;
      const t = this.tasks.get(next[0])!;
      have.set(t.id, (have.get(t.id) || 0) + 1);
      x.task = t.id;
      x.w.postMessage({ type: 'start', taskId: t.id, challenge: t.challenge, floor: t.best?.hash ?? '' });
    }
    for (const t of this.tasks.values()) {
      t.workers = this.workers.filter((x) => x.task === t.id).length;
      const busy = t.workers > 0 || this.gpu.task === t.id;
      if (t.status === 'idle' && busy) t.status = 'hashing';
      if (t.status === 'hashing' && !busy) t.status = 'idle';
    }
  }

  /** This machine's ordinary hashing pace (hashes a second): what it has managed lately when not
   * boosted, else what it is doing now, else a guess from its thread count. The scheduler and the
   * times a player sees both reckon from it, so they always agree on when hashing begins. */
  pace(): number { return this.steady || this.rate || this.settings.threads * 4e6; }
  private release(id: string) {
    for (const x of this.workers) if (x.task === id) { x.w.postMessage({ type: 'stop' }); x.task = null; }
    if (this.gpuHasher && this.gpu.task === id) { this.gpuHasher.stop(); this.gpu.task = null; this.gpu.rate = 0; }
  }

  /** Bring up the GPU lane once; without WebGPU this quietly leaves the CPU pool in charge. */
  private openGpu() {
    if (this.gpuHasher || this.gpuOpening || this.gpu.error) return;
    this.gpuOpening = true;
    void GpuHasher.open().then((g) => {
      this.gpuOpening = false;
      if (!g) { this.gpu.error = 'WebGPU unavailable'; this.emit(); return; }
      this.gpuHasher = g;
      Object.assign(this.gpu, { available: true, adapter: g.adapter });
      g.onProgress = (taskId, n, ms) => {
        this.gpu.rate = g.rate;
        this.progress(taskId, n);
        const t = this.tasks.get(taskId);
        if (t && !t.workers) t.rate = n / (ms / 1000);   // with CPU threads too, their reports add the GPU's rate
        this.emit();
      };
      g.onFound = (f) => {
        const t = this.tasks.get(f.taskId);
        if (!t) return;
        this.found(t, f.nonce, f.hash);
      };
      g.onFail = (why) => {
        this.gpuHasher = null;
        Object.assign(this.gpu, { available: false, rate: 0, task: null, error: why });
        this.schedule();
        this.emit();
      };
      this.schedule();
      this.emit();
    });
  }

  private progress(taskId: string, n: number) {
    const t = this.tasks.get(taskId);
    if (t) t.hashes += n;
    this.totalHashes += n;
    this.rateWindow.push({ t: performance.now(), n });
  }

  private found(t: PowTask, nonce: string, hash: string) {
    if (t.best && hash >= t.best.hash) return;
    t.best = { nonce, hash };
    this.remember(t);
    this.offer(t);
    // good enough: move the hashing on now, not at the next block
    if (t.status === 'hashing' && !this.plan(t).hash) this.schedule();
    this.emit();
  }

  /* Proofs in hand, by challenge. Only worth keeping once some real hashing went into them. */
  private remember(t: PowTask) {
    if (t.best!.hash.startsWith('00000')) this.keep((m) => { m[t.challenge] = t.best!.nonce; });
  }
  private forget(t: PowTask) { this.keep((m) => { delete m[t.challenge]; }); }
  private keep(change: (m: Record<string, string>) => void) {
    try {
      const m = JSON.parse(localStorage.getItem(BEST) || '{}') as Record<string, string>;
      change(m);
      localStorage.setItem(BEST, JSON.stringify(Object.fromEntries(Object.entries(m).slice(-24))));
    } catch { /* storage blocked: it is only found again */ }
  }
  private recall(challenge: string): PowTask['best'] {
    try {
      const nonce = (JSON.parse(localStorage.getItem(BEST) || '{}') as Record<string, string>)[challenge];
      return nonce && Number.isSafeInteger(Number(nonce)) ? { nonce, hash: proofHex(challenge, Number(nonce)) } : null;
    } catch { return null; }
  }

  private spawn(): Worker {
    const w = new Worker(new URL('./hash.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent) => {
      const m = e.data as { type: string; taskId: string; nonce?: string; hash?: string; hashes?: number; ms?: number };
      const t = this.tasks.get(m.taskId);
      if (!t) return;
      if (m.type === 'progress') {
        this.progress(t.id, m.hashes!);
        const r = m.hashes! / (m.ms! / 1000) * t.workers + (this.gpu.task === t.id ? this.gpu.rate : 0);
        t.rate = t.rate ? t.rate * 0.8 + r * 0.2 : r;
        this.emit();
      } else if (m.type === 'found') this.found(t, m.nonce!, m.hash!);
    };
    w.onerror = (e) => { console.error('[pow] worker', e.message); };
    return w;
  }

  private sampleRate() {
    const now = performance.now();
    this.rateWindow = this.rateWindow.filter((x) => now - x.t < 4000);
    const n = this.rateWindow.reduce((s, x) => s + x.n, 0);
    this.rate = this.rateWindow.length ? n / 4 : 0;
    // the steady rate: this machine's ordinary pace, slow to move, not bumped by a boost, and
    // remembered across reloads; the times a player sees are reckoned from it so they don't jump
    if (this.rate > 0 && !this.boosting) {
      this.steady = this.steady ? this.steady * 0.97 + this.rate * 0.03 : this.rate;
      if (now - this.steadySaved > 30_000) { this.steadySaved = now; try { localStorage.setItem(STEADY, String(Math.round(this.steady))); } catch { /* fine */ } }
    }
  }
  private steady = (() => { try { return Number(localStorage.getItem(STEADY)) || 0; } catch { return 0; } })();
  private steadySaved = 0;
  private shown = new Map<string, { secs: number; at: number }>();
}

/** The proofs one player owes, from their live state. `signer` grinds and signs for a player we
 * only watch (crew help); without it, watched players owe us nothing. */
function tasksFor(p: PlayerState, signer?: number): PowTask[] {
  const out: PowTask[] = [];
  if (p.account < 0 && signer == null) return out;
  const add = (kind: TaskKind, objectId: string, challenge: string, label: string, rest: Partial<PowTask>) => out.push({
    id: `${kind}:${objectId}:${challenge.slice(0, 16)}`, kind, objectId, challenge, label, start: 0, range: 0,
    account: signer ?? p.account, playerId: p.playerId, best: null, hashes: 0, rate: 0, workers: 0, status: 'idle', createdAt: Date.now(), ...rest,
  });
  for (const s of p.structs.values()) if (s.work && !s.built && !s.destroyed) add('build', s.id, s.work.challenge, `Make · ${toy(s.typeId).word}`, { start: s.work.start, range: s.work.range });
  const today = p.production;
  if (today) for (const kind of ['mine', 'refine'] as const) {
    const day = stepOf(today[kind], today.window);
    if (day) add(kind, today[kind].structId, day.challenge, kind === 'mine' ? 'Dig' : 'Pop', { planetId: today[kind].planetId, day });
  }
  // A grab: our wagon first in line over somebody's mat (their Bear has to be down or away as well; a
  // proof found before that waits for it).
  const tgt = p.target;
  if (tgt && p.raid && p.fleet?.status === 'away') add('raid', p.fleetId, p.raid.challenge, 'Grab', { planetId: tgt.Planet.id, owner: tgt.Planet.owner, start: p.raid.start, range: p.raid.range });
  if (signer != null && p.account < 0) for (const t of out) t.label = `${p.name}: ${t.label}`;
  return out;
}

/** The step a Digger or Popper is on today, or null: asleep, done for today, or nothing to work on. */
function stepOf(v: RawProduction, w: RawWindow): { challenge: string; work: number; opens: number; deadline: number } | null {
  const j = v.job, challenge = b64Hex(j?.challenge);
  if (!j || !challenge || j.version !== 1 || !v.online || v.solvedToday || !v.hasOre || v.submissionBlocker === 'invalid_challenge' || j.day !== w.day) return null;
  return { challenge, work: num(j.work), opens: num(v.firstLegalHeight) || num(j.startHeight) + 1, deadline: num(w.deadline) };
}

/** Why a ripe proof is not being sent yet: the owner has no juice, somebody's wagon is over their mat
 * (no digging or popping lands then), or a grab's Bear still guards. An owner whose load is over their
 * capacity is offline, and the ledger refuses every finish then; a new toy also has to fit in the juice
 * there is. Sending would only fail, so the proof is kept until things change. */
export function waitsOf(t: PowTask): string | undefined {
  const owner = empire.players.get(t.playerId);
  if (owner && !owner.online) return 'juice';
  if (owner && t.kind === 'build') {
    const type = owner.structs.get(t.objectId)?.type;
    if (type && !isRig(type) && owner.load + owner.structsLoad - BigInt(type.buildDraw) + BigInt(type.passiveDraw) > owner.capacity + owner.connectionCapacity) return 'juice';
  }
  if (t.kind === 'mine' || t.kind === 'refine') return owner?.production?.[t.kind].underRaid ? 'raid' : undefined;
  return raidWaits(t);
}

/** The ledger refuses a plunder while the isle's owner has an Elder Wyrm awake at home (their
 * ward holds): say so, and keep the ripe chant until it falls. Unknown owners are tried. */
function raidWaits(t: PowTask): string | undefined {
  if (t.kind !== 'raid' || !t.owner) return undefined;
  const o = empire.players.get(t.owner);
  if (!o || !o.fleet || o.fleet.status === 'away' || !o.fleet.commandStruct) return undefined;
  const w = o.structs.get(o.fleet.commandStruct);
  return w && !w.destroyed && w.online ? 'their Elder Wyrm still guards the isle' : undefined;
}

export const pow = new PowEngine();
