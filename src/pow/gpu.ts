/* The GPU engine: WebGPU SHA-256 proof-of-work, ~100× a CPU thread.
 *
 * A try is sha256(challenge ‖ nonce), 40 bytes, one block (see sha.ts). Words 0-7 are the challenge and
 * word 8 the nonce's high half, so for a whole dispatch rounds 0-8 are constant: the CPU runs them and
 * hands over the state. Each GPU thread owns PER_ROW nonces in a row (the low half, word 9) and works
 * out the schedule words that do not depend on it once.
 *
 * Each dispatch reports, per count z of leading zero bits, one index whose score has exactly z and is
 * under the task's best (slot z + 1; slot 0 holds the highest z + 1). Any index found in a slot is
 * therefore a real hit, with no read-modify-write race. Every proof is re-hashed on the CPU with
 * @noble/hashes before it is believed; a mismatch switches the engine off. */
import { sha256 } from '@noble/hashes/sha2.js';
import { IV, K, TWO32, digestHex, hiOf, loOf, makeJob, randomNonce, rounds, tryNonce, type HashJob } from './sha.ts';

/* ── CPU side (pure) ── */

export const PER_ROW = 256;
const SLOTS = 66;   // slot 0, then z = 0..64
/** The most rows one dispatch may take: 65535 workgroups of 64. */
const MAX_ROWS = 65535 * 64;

const bytesOf = (hex: string) => Uint8Array.from(hex.match(/../g)!, (x) => parseInt(x, 16));
/** The proof for a nonce, the long way round. */
export function proofHex(challenge: string, nonce: number): string {
  const m = new Uint8Array(40);
  m.set(bytesOf(challenge));
  new DataView(m.buffer).setBigUint64(32, BigInt(nonce));
  return Array.from(sha256(m), (x) => x.toString(16).padStart(2, '0')).join('');
}
/** Leading zero bits of a score. */
export const bitsOf = (hash: string) => { const a = parseInt(hash.slice(0, 8), 16); return a ? Math.clz32(a) : 32 + Math.clz32(parseInt(hash.slice(8, 16), 16)); };

/** Best hit in a readback. */
export function decodeSlots(a: Uint32Array): { bits: number; index: number } | null {
  const s = a[0];
  return s && s < SLOTS && a[s] ? { bits: s - 1, index: a[s] - 1 } : null;
}

/** What a dispatch needs besides its range: the state after round 8 and the message's 16 words. */
function uniforms(job: HashJob, hi: number, lo: number, rows: number, floor: string): Uint32Array {
  const u = new Uint32Array(28);
  const w = job.w.slice(0, 16), pre = job.mid.slice();
  w[8] = hi; w[9] = 0;
  rounds(pre, w, 8, 9);
  u.set(pre, 0); u.set(w, 8);
  u[24] = lo; u[25] = rows;
  u[26] = floor ? parseInt(floor.slice(0, 8), 16) : 0xffffffff;
  u[27] = floor ? parseInt(floor.slice(8, 16), 16) : 0xffffffff;
  return u;
}

/* ── The shader ── */

const u = (n: number) => `0x${(n >>> 0).toString(16)}u`;

export function shaderSource(): string {
  // Which schedule words move with the low nonce word (9)? The rest are the same for the whole thread.
  const dep = new Array<boolean>(64).fill(false);
  dep[9] = true;
  for (let j = 16; j < 64; j++) dep[j] = dep[j - 2] || dep[j - 7] || dep[j - 15] || dep[j - 16];
  const word = (i: number) => (i < 16 ? `let w${i} = P[${2 + (i >> 2)}].${'xyzw'[i & 3]};` : `let w${i} = g1(w${i - 2}) + w${i - 7} + g0(w${i - 15}) + w${i - 16};`);
  const round = (i: number) => `t1 = h + S1(e) + ch(e, f, g) + ${u(K[i])} + w${i}; t2 = S0(a) + mj(a, b, c); h = g; g = f; f = e; e = d + t1; d = c; c = b; b = a; a = t1 + t2;`;
  const outer: string[] = [], inner: string[] = ['let w9 = base + k;'];
  for (let i = 0; i < 64; i++) if (i !== 9) (dep[i] ? inner : outer).push(word(i));
  for (let i = 9; i < 64; i++) inner.push(round(i));
  return /* wgsl */ `
@group(0) @binding(0) var<uniform> P: array<vec4<u32>, 7>;   // state(2) words(4) ctl(low nonce, rows, best score hi, lo)
@group(0) @binding(1) var<storage, read_write> best: array<atomic<u32>, ${SLOTS}>;

fn rotr(x: u32, n: u32) -> u32 { return (x >> n) | (x << (32u - n)); }
fn S0(x: u32) -> u32 { return rotr(x, 2u) ^ rotr(x, 13u) ^ rotr(x, 22u); }
fn S1(x: u32) -> u32 { return rotr(x, 6u) ^ rotr(x, 11u) ^ rotr(x, 25u); }
fn g0(x: u32) -> u32 { return rotr(x, 7u) ^ rotr(x, 18u) ^ (x >> 3u); }
fn g1(x: u32) -> u32 { return rotr(x, 17u) ^ rotr(x, 19u) ^ (x >> 10u); }
fn ch(x: u32, y: u32, z: u32) -> u32 { return z ^ (x & (y ^ z)); }
fn mj(x: u32, y: u32, z: u32) -> u32 { return (x & y) | (z & (x | y)); }

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ctl = P[6];
  let t = gid.x;
  if (t >= ctl.y) { return; }
  let base = ctl.x + t * ${PER_ROW}u;
  ${outer.join('\n  ')}
  for (var k = 0u; k < ${PER_ROW}u; k++) {
    var a = P[0].x; var b = P[0].y; var c = P[0].z; var d = P[0].w;
    var e = P[1].x; var f = P[1].y; var g = P[1].z; var h = P[1].w;
    var t1: u32; var t2: u32;
    ${inner.join('\n    ')}
    let hi = a + ${u(IV[0])};
    if (hi <= ctl.z) {
      let lo = b + ${u(IV[1])};
      if (hi < ctl.z || lo < ctl.w) {
        var z = countLeadingZeros(hi);
        if (z == 32u) { z += countLeadingZeros(lo); }
        atomicMax(&best[0], z + 1u);
        atomicStore(&best[z + 1u], t * ${PER_ROW}u + k + 1u);
      }
    }
  }
}`;
}

/* ── The engine ───────────────────────────────────────────────────────────────────────── */

export interface GpuFound { taskId: string; nonce: string; hash: string }

/** `floor`: the best score found so far, as hex ('' for none); `nonce`: the next one to try. */
interface Task { id: string; challenge: string; job: HashJob; nonce: number; floor: string }
interface Slot { uni: GPUBuffer; res: GPUBuffer; read: GPUBuffer; bind: GPUBindGroup }
interface Flight { slot: Slot; task: Task; base: number; rows: number; done: Promise<Uint32Array> }

const TARGET_MS = 40;
const MIN_ROWS = 16;
// Usage flags (lib.dom has the types but not the GPUBufferUsage constants).
const MAP_READ = 1, COPY_SRC = 4, COPY_DST = 8, UNIFORM = 64, STORAGE = 128, COMPUTE = 4;

export class GpuHasher {
  adapter = '';
  rate = 0;              // hashes / s, smoothed
  task: string | null = null;
  error = '';
  onFound: (f: GpuFound) => void = () => {};
  onProgress: (taskId: string, hashes: number, ms: number) => void = () => {};
  onFail: (why: string) => void = () => {};

  private pipe: Promise<GPUComputePipeline> | null = null;
  private layout: GPUBindGroupLayout;
  private slots: Slot[];
  private cur: Task | null = null;
  private rows = 256;
  private spinning = false;
  private dead = false;
  private acc = { n: 0, t: 0 };

  private constructor(private device: GPUDevice, adapter: string) {
    this.adapter = adapter;
    this.layout = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: COMPUTE, buffer: { type: 'storage' } },
    ] });
    this.slots = [0, 1].map(() => {
      const uni = device.createBuffer({ size: 112, usage: UNIFORM | COPY_DST });
      const res = device.createBuffer({ size: SLOTS * 4, usage: STORAGE | COPY_SRC | COPY_DST });
      const read = device.createBuffer({ size: SLOTS * 4, usage: MAP_READ | COPY_DST });
      const bind = device.createBindGroup({ layout: this.layout, entries: [{ binding: 0, resource: { buffer: uni } }, { binding: 1, resource: { buffer: res } }] });
      return { uni, res, read, bind };
    });
    device.lost.then((info) => { if (!this.dead) this.fail(`device lost: ${info.message || info.reason}`); });
    device.addEventListener('uncapturederror', (e) => this.fail(`webgpu: ${(e as GPUUncapturedErrorEvent).error.message}`));
  }

  /** A hasher on the best GPU, or null where WebGPU isn't there (never throws). A software
   *  fallback adapter (SwiftShader) would only steal cores from the CPU workers, so it's
   *  refused unless `allowFallback` (the browser check page uses it). */
  static async open(opts: { allowFallback?: boolean } = {}): Promise<GpuHasher | null> {
    try {
      const gpu = (typeof navigator !== 'undefined' && navigator.gpu) || null;
      if (!gpu) return null;
      const ad = await gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!ad) return null;
      const fallback = (ad.info as { isFallbackAdapter?: boolean } | undefined)?.isFallbackAdapter || (ad as { isFallbackAdapter?: boolean }).isFallbackAdapter;
      if (fallback && !opts.allowFallback) return null;
      const dev = await ad.requestDevice();
      const i = ad.info;
      const name = [i?.vendor, i?.architecture, i?.device || i?.description].filter(Boolean).join(' ') || 'WebGPU';
      const h = new GpuHasher(dev, name);
      if (!(await h.selfTest())) { h.fail('self-test: GPU hashes disagree with the CPU'); return null; }
      return h.dead ? null : h;
    } catch (e) {
      console.info('[pow] no GPU engine:', (e as Error).message);
      return null;
    }
  }

  /** Grind `challenge` for a score under `floor` (switches immediately). */
  run(taskId: string, challenge: string, floor: string) {
    if (this.dead) return;
    if (this.cur?.id === taskId && this.cur.challenge === challenge) { if (floor && (!this.cur.floor || floor < this.cur.floor)) this.cur.floor = floor; return; }
    this.cur = { id: taskId, challenge, job: makeJob(challenge), nonce: randomNonce(), floor };
    this.task = taskId;
    this.acc = { n: 0, t: performance.now() };
    if (!this.spinning) { this.spinning = true; void this.spin(); }
  }

  stop() { this.cur = null; this.task = null; }

  destroy() {
    this.stop();
    this.dead = true;
    this.device.destroy();
  }

  private pipeline(): Promise<GPUComputePipeline> {
    if (!this.pipe) {
      this.pipe = this.device.createComputePipelineAsync({
        layout: this.device.createPipelineLayout({ bindGroupLayouts: [this.layout] }),
        compute: { module: this.device.createShaderModule({ code: shaderSource() }), entryPoint: 'main' },
      });
      this.pipe.catch((e) => this.fail(`shader: ${(e as Error).message}`));
    }
    return this.pipe;
  }

  /* Two dispatches in flight: the GPU never waits on a readback, and a task switch lands
   * within one dispatch (~40 ms). Results for a task that's no longer current are dropped. */
  private async spin() {
    const flights: Flight[] = [];
    let lastDone = 0, measured = false;
    let win = { n: 0, t: 0 };
    try {
      while (!this.dead && (this.cur || flights.length)) {
        while (this.cur && flights.length < 2 && !this.dead) {
          const free = this.slots.find((s) => !flights.some((f) => f.slot === s))!;
          const f = await this.dispatch(free, this.cur);
          if (!f) break;
          if (!flights.length) { lastDone = performance.now(); win = { n: 0, t: lastDone }; }
          flights.push(f);
        }
        const f = flights.shift();
        if (!f) continue;     // the task switched mid-dispatch: go again with the new one
        let a: Uint32Array;
        try { a = await f.done; } catch (e) { this.fail(`readback: ${(e as Error).message}`); break; }
        const now = performance.now();
        const gap = now - lastDone;
        lastDone = now;
        const hashes = f.rows * PER_ROW;
        // Size dispatches to TARGET_MS from throughput over half-second windows (completions
        // can land in the same tick, so single gaps lie); before the first window, ramp up.
        win.n += hashes;
        if (now - win.t >= 500) {
          const perMs = win.n / (now - win.t);
          this.rate = measured ? this.rate * 0.7 + perMs * 300 : perMs * 1000;
          this.rows = Math.round(Math.min(MAX_ROWS, Math.max(MIN_ROWS, (perMs * TARGET_MS) / PER_ROW)));
          win = { n: 0, t: now };
          measured = true;
        } else if (!measured && gap < TARGET_MS / 2) this.rows = Math.min(MAX_ROWS, this.rows * 2);
        if (f.task !== this.cur) continue;
        this.acc.n += hashes;
        if (now - this.acc.t > 250) { this.onProgress(f.task.id, this.acc.n, now - this.acc.t); this.acc = { n: 0, t: now }; }
        const hit = decodeSlots(a);
        if (hit) this.report(f, hit.bits, hit.index);
      }
    } finally {
      this.spinning = false;   // synchronous with the exit, so run() can never miss a stopped loop
    }
  }

  private async dispatch(slot: Slot, task: Task): Promise<Flight | null> {
    const pipe = await this.pipeline().catch(() => null);
    if (!pipe || this.dead || task !== this.cur) return null;
    // the high half of the nonce is fixed for a dispatch, so one never runs across its roll-over
    const left = Math.floor((TWO32 - loOf(task.nonce)) / PER_ROW);
    if (left < 1) task.nonce = (hiOf(task.nonce) + 1) * TWO32;
    const base = task.nonce, rows = left < 1 ? this.rows : Math.min(this.rows, left);
    task.nonce += rows * PER_ROW;
    return { slot, task, base, rows, done: this.launch(slot, pipe, task.job, base, rows, task.floor) };
  }

  /** One dispatch over `rows` rows of nonces from `base`; resolves to the readback slots. */
  private launch(slot: Slot, pipe: GPUComputePipeline, job: HashJob, base: number, rows: number, floor: string): Promise<Uint32Array> {
    this.device.queue.writeBuffer(slot.uni, 0, uniforms(job, hiOf(base), loOf(base), rows, floor) as Uint32Array<ArrayBuffer>);
    const enc = this.device.createCommandEncoder();
    enc.clearBuffer(slot.res);
    const pass = enc.beginComputePass();
    pass.setPipeline(pipe);
    pass.setBindGroup(0, slot.bind);
    pass.dispatchWorkgroups(Math.ceil(rows / 64));
    pass.end();
    enc.copyBufferToBuffer(slot.res, 0, slot.read, 0, SLOTS * 4);
    this.device.queue.submit([enc.finish()]);
    return slot.read.mapAsync(1).then(() => {
      const a = new Uint32Array(slot.read.getMappedRange()).slice();
      slot.read.unmap();
      return a;
    });
  }

  /** A small dispatch checked against the CPU before the engine is trusted: the most zero bits must
   *  match a full CPU search of the same nonces (so no thread skipped work or ran past its bound), and
   *  every slot's nonce must hash to exactly its count. A second one, with that best as the floor,
   *  must stay silent except for a better one. */
  private async selfTest(): Promise<boolean> {
    const challenge = 'de356aaeba5a939d6c166370a32bd22d8fe14e87ad821f71e896947eb0f7e2c4', base = 7 * TWO32 + 4242, rows = 70;
    const job = makeJob(challenge), out = new Int32Array(8);
    let top = '';
    for (let i = 0; i < rows * PER_ROW; i++) {
      tryNonce(job, hiOf(base + i), loOf(base + i), out);
      const hash = digestHex(out);
      if (!top || hash < top) top = hash;
    }
    const pipe = await this.pipeline();
    const a = await this.launch(this.slots[0], pipe, job, base, rows, '');
    if (a[0] !== bitsOf(top) + 1) return false;
    for (let s = 1; s < SLOTS; s++) {
      if (!a[s]) continue;
      const i = a[s] - 1;
      if (i >= rows * PER_ROW || bitsOf(proofHex(challenge, base + i)) !== s - 1) return false;
    }
    const b = await this.launch(this.slots[0], pipe, job, base, rows, top);
    return b.every((x) => x === 0);
  }

  /** Re-hash on the CPU before believing anything the GPU says. */
  private report(f: Flight, bits: number, index: number) {
    if (index >= f.rows * PER_ROW) { this.fail(`index ${index} outside dispatch of ${f.rows} rows`); return; }
    const nonce = f.base + index, hash = proofHex(f.task.challenge, nonce);
    if (bitsOf(hash) !== bits) { this.fail(`proof mismatch: GPU claimed ${bits} bits, CPU got ${hash} for nonce ${nonce}`); return; }
    // the dispatch may have started before the last find: only a lower score is news
    if (f.task.floor && hash >= f.task.floor) return;
    f.task.floor = hash;
    this.onFound({ taskId: f.task.id, nonce: String(nonce), hash });
  }

  private fail(why: string) {
    if (this.dead) return;
    console.warn('[pow] GPU engine disabled:', why);
    this.error = why;
    this.dead = true;
    this.cur = null; this.task = null; this.rate = 0;
    try { this.device.destroy(); } catch { /* already gone */ }
    this.onFail(why);
  }
}
