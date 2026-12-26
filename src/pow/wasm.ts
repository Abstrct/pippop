/* The same proof-of-work search as sha.ts, as a tiny WebAssembly module written out byte by byte
 * here (no toolchain, no binary in the repo). Every browser runs it near native speed; it matters
 * most where plain JavaScript is slowest at 32-bit integer work (Firefox) and where there is no
 * WebGPU. One call hashes up to `count` nonces in a row and stops early at the first one whose score
 * is under the floor it was given.
 *
 * Memory (one 64 KiB page):  0 working words after round 8 · 32 digest · 64 the message's 16 words */
import { IV, K, hiOf, loOf, type HashJob } from './sha.ts';

const MID = 0, OUT = 32, MSG = 64;

/* ── a very small assembler ── */
const uleb = (n: number) => { const o: number[] = []; do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; o.push(b); } while (n); return o; };
const sleb = (n: number) => { const o: number[] = []; n |= 0; for (;;) { const b = n & 0x7f; n >>= 7; if ((n === 0 && !(b & 0x40)) || (n === -1 && (b & 0x40))) { o.push(b); return o; } o.push(b | 0x80); } };
const str = (s: string) => [...uleb(s.length), ...[...s].map((c) => c.charCodeAt(0))];
const vec = (items: number[][]) => [...uleb(items.length), ...items.flat()];
const section = (id: number, body: number[]) => [id, ...uleb(body.length), ...body];
const I32 = 0x7f;

const get = (l: number) => [0x20, ...uleb(l)], set = (l: number) => [0x21, ...uleb(l)], tee = (l: number) => [0x22, ...uleb(l)];
const c = (n: number) => [0x41, ...sleb(n)];
const load = (off = 0) => [0x28, 2, ...uleb(off)], store = (off = 0) => [0x36, 2, ...uleb(off)];
const add = [0x6a], and = [0x71], or = [0x72], xor = [0x73], shru = [0x76], rotr = [0x78];
const eq = [0x46], ltu = [0x49], geu = [0x4f], eqz = [0x45];
const loop = (...body: number[][]) => [0x03, 0x40, ...body.flat(), 0x0b];
const iff = (then: number[][]) => [0x04, 0x40, ...then.flat(), 0x0b];
const br = (d: number) => [0x0c, ...uleb(d)], ret = [0x0f];
const ror = (l: number, n: number) => [...get(l), ...c(n), ...rotr];

/* run(count, hi, lo, floorHi, floorLo) → hashes done before the find (count when there was none).
 * Fully unrolled: the schedule rolls through 16 locals, and the eight working words are never
 * shuffled (each round renames them instead), so a round is just its arithmetic. */
function runFn(): number[] {
  const [count, hi, lo, floorHi, floorLo, n, t1] = [0, 1, 2, 3, 4, 5, 6];
  const w = (k: number) => 7 + (k & 15);
  const start = [23, 24, 25, 26, 27, 28, 29, 30];
  const code: number[][] = [];
  for (let k = 0; k < 16; k++) code.push(k === 8 ? get(hi) : k === 9 ? get(lo) : [...c(0), ...load(MSG + 4 * k)], set(w(k)));
  start.forEach((l, k) => code.push(c(0), load(MID + 4 * k), set(l)));
  let v = start;
  for (let r = 8; r < 64; r++) {
    if (r >= 16) code.push(
      get(w(r)),
      ror(w(r - 15), 7), ror(w(r - 15), 18), xor, get(w(r - 15)), c(3), shru, xor, add,
      get(w(r - 7)), add,
      ror(w(r - 2), 17), ror(w(r - 2), 19), xor, get(w(r - 2)), c(10), shru, xor, add,
      set(w(r)));
    const [a, b, cc, d, e, f, g, h] = v;
    code.push(
      get(h), ror(e, 6), ror(e, 11), xor, ror(e, 25), xor, add,
      get(g), get(e), get(f), get(g), xor, and, xor, add,
      c(K[r] | 0), add, get(w(r)), add, set(t1),
      get(d), get(t1), add, set(d),          // d becomes the new e
      get(t1), ror(a, 2), ror(a, 13), xor, ror(a, 22), xor, add,
      get(a), get(b), and, get(cc), get(a), get(b), or, and, or, add, set(h));   // h becomes the new a
    v = [h, a, b, cc, d, e, f, g];
  }
  // 56 renamings later the words are back in place; the first two make the score
  const [a, b] = v;
  code.push(
    get(a), c(IV[0]), add, tee(a), get(floorHi), ltu,
    get(a), get(floorHi), eq, get(b), c(IV[1]), add, tee(b), get(floorLo), ltu, and, or,
    iff([
      c(0), get(a), store(OUT), c(0), get(b), store(OUT + 4),
      ...[2, 3, 4, 5, 6, 7].map((k) => [...c(0), ...get(v[k]), ...c(IV[k]), ...add, ...store(OUT + 4 * k)]),
      get(n), ret]),
    // the next nonce: the low word rolls over into the high one
    get(lo), c(1), add, tee(lo), eqz, iff([get(hi), c(1), add, set(hi)]),
    get(n), c(1), add, set(n), br(0));
  const all = [c(0), set(n), loop(get(n), get(count), geu, iff([get(n), ret]), ...code), get(n)];
  const locals = vec([[...uleb(26), I32]]);
  const body = [...locals, ...all.flat(), 0x0b];
  return [...uleb(body.length), ...body];
}

export function wasmBytes(): Uint8Array {
  const types = vec([[0x60, ...vec([[I32], [I32], [I32], [I32], [I32]]), ...vec([[I32]])]]);
  return new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
    ...section(1, types),
    ...section(3, vec([uleb(0)])),
    ...section(5, vec([[0x00, ...uleb(1)]])),
    ...section(7, vec([[...str('mem'), 0x02, 0], [...str('run'), 0x00, 0]])),
    ...section(10, vec([runFn()])),
  ]);
}

export interface WasmHasher {
  /** Point it at a job (its midstate and message are copied in). */
  load(job: HashJob): void;
  /** Hash up to `count` nonces from `nonce`, stopping at the first score under (floorHi, floorLo).
   * Returns the nonces passed over: `count` when none was found, else the find is at nonce + that
   * many and `digest` holds its hash. */
  run(nonce: number, count: number, floorHi: number, floorLo: number): number;
  digest: Int32Array;
}

/** A ready hasher, or null where WebAssembly is not allowed. */
export async function makeWasmHasher(): Promise<WasmHasher | null> {
  try {
    const { instance } = await WebAssembly.instantiate(wasmBytes() as BufferSource);
    const words = new Int32Array((instance.exports.mem as WebAssembly.Memory).buffer);
    const run = instance.exports.run as (count: number, hi: number, lo: number, floorHi: number, floorLo: number) => number;
    return {
      digest: words.subarray(OUT / 4, OUT / 4 + 8),
      load(job) { words.set(job.mid, MID / 4); words.set(job.w.subarray(0, 16), MSG / 4); },
      run: (nonce, count, floorHi, floorLo) => run(count, hiOf(nonce), loOf(nonce), floorHi, floorLo),
    };
  } catch { return null; }
}
