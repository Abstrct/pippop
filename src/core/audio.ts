/* Toy sounds, made live with WebAudio: xylophone taps, pops, boings, a squeaky bonk, and a little
 * music box that plays a lullaby while you play. One switch silences it all. */
import { strike, type Material } from './material';
export type { Material } from './material';

const MUTE = 'pippop.quiet';

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let echo: DelayNode | null = null;
// Touch WebKit may grant playback on release, then interrupt it again on a
// phone call or a trip to the lock screen. Retry in the next real gesture.
let activated = false;
let pressedAt = Infinity;
function activate(event: Event) {
  if (!event.isTrusted || document.hidden || (ctx?.state === 'running' && out)) return;
  if (event instanceof KeyboardEvent && event.key === 'Tab') return;
  if (event.target instanceof Element && event.target.closest('button[aria-label=Sound]')) {
    if (event.type === 'click') activated = true; // toggle() handles unmute
    return;
  }
  activated = true;
  if (event.type === 'pointerdown' && (event as PointerEvent).isPrimary) pressedAt = performance.now();
  // A child may hold the first key longer than the normal deadline.
  // A release-only unlock gets one response, even after an interruption.
  if ((event.type === 'pointerup' || event.type === 'touchend') &&
      ctx && ctx.state !== 'running' && attack && attack.at >= pressedAt) {
    attack.at = performance.now();
  }
  openOutput(event);
}
for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
  globalThis.document?.addEventListener(type, activate, {capture: true, passive: true});
}

// One short-lived response while a device wakes. Scheduling on a suspended
// context instead would play *all* the missed sounds together when it runs.
let attack: { at: number; play: () => void } | undefined;
let lastToy = -Infinity;
const maxAge = 120;
function defer(play: () => void, generic = false) {
  if (!activated || document.hidden || quiet()) return true;
  const at = performance.now();
  lastToy = at;
  if (ctx?.state === 'running' && out) return false;
  // A generic tap from navigation mustn't replace a freshly struck key.
  if (!generic || !attack || at - attack.at > maxAge) attack = { at, play };
  return true;
}
function ready() {
  if (ctx?.state !== 'running') return;
  const hit = attack;
  attack = undefined;
  if (hit && performance.now() - hit.at <= maxAge && !document.hidden && !quiet()) hit.play();
}

// Mac Chrome's default AudioContext constructor can block the UI for
// seconds. A silent sink can be created immediately. Switch that same
// context to the system default asynchronously, without selecting a named
// device. Keep the silent context private until actual output is ready.
type Switchable = AudioContext & {
  readonly sinkId: string | {type: 'none'};
  setSinkId(id: string): Promise<void>;
};
let triedSink = false, triedMedia = false, triedAfterPaint = false, waiting = false;
const deviceTimeout = 15000;
async function connectDefault() {
  let device: Switchable | undefined;
  // A stalled device switch must leave subsequent gestures a way to retry.
  let timer = 0;
  const timeout = new Promise<never>((_, reject) => { timer = window.setTimeout(reject, deviceTimeout); });
  try {
    const options = { latencyHint: 'interactive', sinkId: { type: 'none' } } as const;
    device = new AudioContext(options) as Switchable;
    if (typeof device.sinkId === 'object') await Promise.race([device.setSinkId(''), timeout]);
    if (!document.hidden && !quiet()) await Promise.race([device.resume(), timeout]);
    if (document.hidden || quiet()) await Promise.race([device.suspend(), timeout]);
    ctx = device;
    ctx.onstatechange = ready;
    out = null;
  } catch {
    void device?.close().catch(() => {});
    attack = undefined;
  } finally { clearTimeout(timer); waiting = false; }
  if (ctx) openOutput();
}
function warmOutput() {
  if (triedMedia) return false;
  if (!navigator.platform.startsWith('Mac') || !navigator.userAgent.includes('Chrome/')) return false;
  if (!triedSink && globalThis.isSecureContext && globalThis.AudioContext &&
      'setSinkId' in AudioContext.prototype) {
    triedSink = waiting = true;
    void connectDefault();
    return true;
  }
  // Older Chromium: let a media element warm the speaker with four silent
  // WAV samples. Don't force a cold constructor if the probe times out.
  triedMedia = true;
  const tone = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA');
  waiting = true;
  let finished = false;
  const finish = (ok: boolean) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    waiting = false;
    try {
      if (ok) openOutput();
      else attack = undefined;
    } finally { tone.pause(); }
  };
  const timer = setTimeout(() => finish(false), deviceTimeout);
  void tone.play().then(() => finish(true), () => finish(false));
  return true;
}

function openOutput(event?: Event) {
  if (waiting || !activated || quiet() || document.hidden) return;
  if (!ctx || ctx.state === 'closed') {
    if (warmOutput()) return;
    try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    ctx.onstatechange = ready;
    out = null;
  }
  if (!out) {
    out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination);
    // a little room: a soft echo makes the music box shimmer
    echo = ctx.createDelay(1); echo.delayTime.value = 0.23;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(out);
  }
  if (ctx.state === 'running') { ready(); return; }
  // Desktop WebKit can block *inside* resume() while macOS locates a
  // speaker. Keep the context creation in the gesture, let that mouse
  // click land and paint, then resume. Never defer a touch or key unlock.
  if (!triedAfterPaint && ctx.state === 'suspended' && event instanceof PointerEvent && event.pointerType === 'mouse' &&
      !navigator.maxTouchPoints && navigator.platform.startsWith('Mac') &&
      /AppleWebKit\//.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent)) {
    if (event.type === 'pointerdown') return;
    if (event.type === 'pointerup') {
      triedAfterPaint = waiting = true;
      requestAnimationFrame(() => setTimeout(() => { waiting = false; openOutput(); }, 0));
      return;
    }
  }
  void ctx.resume().then(ready, () => {}); // retry on release, including iOS 'interrupted'
}
function ac() {
  return ctx?.state === 'running' ? ctx : null;
}
// Keep synchronous storage reads out of moving hands and the idle timer.
// A full store may still return an old value after a failed write.
let mutedHere: boolean | undefined;
let localOverride = false;
function quiet() {
  if (mutedHere !== undefined) return mutedHere;
  try { return mutedHere = localStorage.getItem(MUTE) === '1'; }
  catch { return mutedHere = false; }
}
globalThis.window?.addEventListener('storage', e => {
  if (!localOverride && (e.key === MUTE || e.key === null)) mutedHere = undefined;
});
globalThis.window?.addEventListener('pageshow', e => {
  if (e.persisted && !localOverride) mutedHere = undefined;
});

/** One struck note: a wooden bar (sine + a bright overtone) that rings and fades. */
function note(freq: number, at = 0, gain = 0.25, decay = 0.9, type: OscillatorType = 'sine', wet = true) {
  const c = ac(); if (!c || !out) return;
  const t = c.currentTime + at;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(out); if (wet && echo) g.connect(echo);
  for (const [mul, lvl] of [[1, 1], [3.98, 0.18], [9.1, 0.05]] as const) {
    const o = c.createOscillator(); o.type = mul === 1 ? type : 'sine'; o.frequency.value = freq * mul;
    const og = c.createGain(); og.gain.value = lvl;
    o.connect(og); og.connect(g); o.start(t); o.stop(t + decay + 0.05);
  }
}
/** A slide: boing, whoosh, squeak. */
function slide(f0: number, f1: number, at = 0, dur = 0.3, gain = 0.2, type: OscillatorType = 'triangle') {
  const c = ac(); if (!c || !out) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
/** A puff of noise: a pop, a dig. */
function puff(at = 0, dur = 0.08, gain = 0.3, freq = 1800) {
  const c = ac(); if (!c || !out) return;
  const t = c.currentTime + at;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const envelope = 1 - i / len;
    d[i] = (Math.random() * 2 - 1) * envelope * envelope * envelope;
  }
  const s = c.createBufferSource(); s.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4;
  const g = c.createGain(); g.gain.value = gain;
  s.connect(f); f.connect(g); g.connect(out); s.start(t);
}

// C major pentatonic, two octaves up from C5
const P = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];

export type Chime = 'tap' | 'yay' | 'uh' | 'boop' | 'pop' | 'bonk' | 'boing' | 'dig' | 'whoosh' | 'make' | 'grab' | 'squeak' | 'shake' | 'open' | 'hug' | 'nap' | 'wake';

class Toys {
  /** Impact strength ranges from a grazing touch to a full strike. */
  material(kind: Material, force = .65) {
    if (!(force > 0) || defer(() => this.material(kind, force), true)) return;
    if (ctx && out) strike(ctx, out, kind, Math.min(force, 1));
  }
  // The document's first tap bubbles after the toy's own response.
  // Leave explicit tap sounds (e.g. marching) alone.
  firstTap() { if (performance.now() - lastToy >= 60) this.chime('tap'); }
  whenReady(play: () => void) { if (!defer(play)) play(); }
  output() {
    const context = ac();
    return context && out ? { context, out } : null;
  }
  percussion() {
    if (defer(() => this.percussion())) return;
    slide(265, 56, 0, .21, .27, 'sine'); puff(0, .05, .19, 750);
  }
  hum(freq: number) {
    if (defer(() => this.hum(freq))) return;
    note(freq, 0, .11, 1.3, 'triangle', false);
  }
  chime(name: Chime) {
    if (defer(() => this.chime(name), name === 'tap')) return;
    switch (name) {
      case 'tap': note(P[2 + Math.floor(Math.random() * 4)], 0, 0.16, 0.5); break;
      case 'yay': [0, 2, 4, 7].forEach((k, i) => note(P[k], i * 0.08, 0.2, 0.9)); break;
      case 'uh': note(392, 0, 0.2, 0.5, 'triangle'); note(311.1, 0.16, 0.2, 0.8, 'triangle'); break;
      case 'boop': slide(660, 330, 0, 0.18, 0.14, 'sine'); break;
      case 'pop': puff(0, 0.05, 0.4, 2400); note(P[5 + Math.floor(Math.random() * 4)], 0.01, 0.12, 0.35); break;
      case 'bonk': slide(220, 70, 0, 0.22, 0.4, 'sine'); puff(0, 0.06, 0.35, 900); slide(900, 1600, 0.05, 0.12, 0.08, 'square'); break;
      case 'boing': slide(180, 520, 0, 0.12, 0.2, 'sine'); slide(520, 240, 0.12, 0.35, 0.16, 'sine'); break;
      case 'dig': puff(0, 0.12, 0.3, 500); puff(0.14, 0.1, 0.24, 650); break;
      case 'whoosh': { const c = ac(); if (!c) break; puff(0, 0.5, 0.18, 700); slide(300, 900, 0, 0.45, 0.05, 'sine'); break; }
      case 'make': [0, 4, 7, 9].forEach((k, i) => note(P[k], i * 0.06, 0.16, 0.6)); break;
      case 'grab': [7, 5, 4, 2, 0].forEach((k, i) => note(P[k] / 2, i * 0.07, 0.2, 0.6, 'triangle')); break;
      case 'squeak': slide(1200, 1900, 0, 0.09, 0.08, 'square'); slide(1900, 1300, 0.09, 0.1, 0.06, 'square'); break;
      case 'shake': for (let i = 0; i < 5; i++) puff(i * 0.06, 0.03, 0.18, 5200); break;
      case 'open': [0, 2, 4, 5, 7, 9].forEach((k, i) => note(P[k], i * 0.09, 0.18, 1.4)); break;
      case 'hug': note(P[0], 0, 0.16, 1.1); note(P[2], 0.02, 0.12, 1.1); note(P[4], 0.04, 0.1, 1.1); break;
      case 'nap': [4, 2, 0].forEach((k, i) => note(P[k] / 2, i * 0.18, 0.12, 1.2)); break;
      case 'wake': [0, 2, 4].forEach((k, i) => note(P[k], i * 0.07, 0.14, 0.7)); break;
    }
  }
  /** Engine compatibility: a struck bell, and the old stingers. */
  bell(freq = 523.25, gain = 0.2, decay = 1.6) {
    if (defer(() => this.bell(freq,gain,decay))) return;
    note(freq, 0, Math.min(0.3, gain * 1.2), Math.min(2.4, decay));
  }
  stinger(name: string, _gain = 0.6) {
    if (name === 'alpha' || name === 'secure') this.chime('yay');
    else if (name === 'vulnerable' || name === 'youExploded') this.chime('grab');
  }
  get quiet() { return quiet(); }
  toggle() {
    const q = !quiet();
    mutedHere = q;
    try {
      localStorage.setItem(MUTE, q ? '1' : '0');
      localOverride = false;
    } catch { localOverride = true; }
    if (q) {
      attack = undefined;
      window.dispatchEvent(new Event('pippop:mute'));
      ambience.stop();
      // A suspended context freezes its queue. Disconnect the old notes and
      // echoes so that unmuting can't bring the previous toy back to life.
      out?.disconnect(); echo?.disconnect(); out = echo = null;
      if (ctx && ctx.state !== 'closed') void ctx.suspend().catch(() => {});
      try { window.speechSynthesis?.cancel(); } catch { /* no speech service */ }
    } else {
      openOutput();
      window.dispatchEvent(new Event('pippop:unmute'));
      ambience.start();
    }
    return q;
  }
}

/** The music box: a slow lullaby made of the pentatonic bars, never quite the same twice. */
class MusicBox {
  private timer = 0;
  private step = 0;
  // a gentle shape that rises and settles; the box varies a note now and then
  private tune = [0, 4, 7, 4, 5, 4, 2, -1, 0, 2, 4, 2, 0, -1, -1, -1, 4, 7, 9, 7, 5, 4, 2, -1, 2, 4, 2, 0, 0, -1, -1, -1];
  start() {
    if (this.timer || quiet()) return;
    const tick = () => {
      if (document.hidden || document.body.dataset.room === 'play' || !ac() || quiet()) return;
      const k = this.tune[this.step % this.tune.length];
      if (k >= 0) {
        const jig = Math.random() < 0.12 ? (Math.random() < 0.5 ? 1 : -1) : 0;
        note(P[Math.max(0, Math.min(P.length - 1, k + jig))], 0, 0.05, 1.8);
        if (this.step % 8 === 0) note(P[k % 5] / 2, 0, 0.035, 2.4);
      }
      this.step++;
    };
    this.timer = window.setInterval(tick, 430);
  }
  stop() { clearInterval(this.timer); this.timer = 0; }
}

export const audio = new Toys();
export const ambience = new MusicBox();
