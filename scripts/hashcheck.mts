/* The proof-of-work kernels and rules against the chain's own numbers (structsd v0.24):
 *  - the chain's published challenge, proof and nonce vectors verify with our kernels;
 *  - the WebAssembly kernel, the plain JavaScript one and @noble/hashes agree hash for hash, also
 *    across the 32-bit roll-over of the nonce, and the stop-on-a-find path finds the true best;
 *  - how hard a job is (timedWork, firstLegalHeight, raidRange) matches a direct reading of the rule.
 * node scripts/hashcheck.mts   (Node 23.6+ runs TypeScript) */
import { digestHex, hiOf, loOf, makeJob, tryNonce, under, TWO32 } from '../src/pow/sha.ts';
import { makeWasmHasher } from '../src/pow/wasm.ts';
import { firstLegalHeight, raidRange, scoreLimit, scoreOf, timedSteps, timedWork } from '../src/pow/target.ts';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import types from '../src/data/structTypes.json' with { type: 'json' };

const fail = (m: string): never => { console.error('hashcheck: ' + m); process.exit(1); };
const w = await makeWasmHasher() ?? fail('WebAssembly unavailable');
const noble = (challenge: string, nonce: bigint) => {
  const m = new Uint8Array(40); m.set(hexToBytes(challenge)); new DataView(m.buffer).setBigUint64(32, nonce);
  return bytesToHex(sha256(m));
};

/* the chain's vectors: raid, mine step 1, refine step 6 (timed_work_test.go, v0.24.0.md) */
const VECTORS: [string, bigint, string, number][] = [
  ['de356aaeba5a939d6c166370a32bd22d8fe14e87ad821f71e896947eb0f7e2c4', 18446744073709551615n, '00036ceb6027a97bc2faa166675044372caa5634c0ce5b4df7664af84ae03e70', 16],
  ['879ca5f58008ccc782e6622f45e9209601d09c65c20319b021a678460c77f005', 24258n, '0000b42cf43edec03a788ba0f7dab46f73d3a14b4107846174d05e8f12eff837', 65536],
  ['9524bace7104fc9bf3f80c50b81f41e014837d98c958b8696fd8f353222614ad', 7933n, '0000d7da858bf518f33db1a8b2d464db65618514685baa1a44d806790aafd5f4', 65536],
];
for (const [ch, nonce, proof, work] of VECTORS) {
  const out = new Int32Array(8);
  tryNonce(makeJob(ch), Number(nonce >> 32n), Number(nonce & 0xffffffffn), out);
  if (digestHex(out) !== proof || noble(ch, nonce) !== proof) fail(`vector ${ch.slice(0, 8)}: got ${digestHex(out)}`);
  if (scoreOf(proof) > scoreLimit(work)) fail(`vector ${ch.slice(0, 8)} is over its limit`);
}
if (scoreLimit(600_000_000) !== 30744573456n || scoreLimit(2 ** 31) !== 8589934591n || scoreLimit(0) !== 0n) fail('score limits');

/* the kernels, one nonce at a time */
let checked = 0;
for (const [ch] of VECTORS) for (const from of [0, 4 * TWO32 - 200, 2 ** 52 + 12345]) {
  const job = makeJob(ch), out = new Int32Array(8);
  w.load(job);
  for (let i = 0; i < 400; i++) {
    const n = from + i;
    tryNonce(job, hiOf(n), loOf(n), out);
    if (w.run(n, 1, 0xffffffff, 0xffffffff) !== 0 || digestHex(w.digest) !== digestHex(out)) fail(`nonce ${n}: wasm ${digestHex(w.digest)} js ${digestHex(out)}`);
    if (i % 25 === 0 && noble(ch, BigInt(n)) !== digestHex(out)) fail(`js kernel disagrees with @noble/hashes at ${n}`);
    checked++;
  }
}
/* the search: the lowest score of a run across the roll-over, found the same way by both */
{
  const job = makeJob(VECTORS[1][0]), from = TWO32 - 150_000, N = 300_000;
  w.load(job);
  let hi = 0xffffffff, lo = 0xffffffff, at = -1, done = 0;
  for (;;) { const n = w.run(from + done, N - done, hi, lo); if (n === N - done) break; at = from + done + n; hi = w.digest[0] >>> 0; lo = w.digest[1] >>> 0; done += n + 1; if (done >= N) break; }
  let jhi = 0xffffffff, jlo = 0xffffffff, jat = -1; const out = new Int32Array(8);
  for (let i = 0; i < N; i++) { tryNonce(job, hiOf(from + i), loOf(from + i), out); if (under(out, jhi, jlo)) { jhi = out[0] >>> 0; jlo = out[1] >>> 0; jat = from + i; } }
  if (at !== jat || hi !== jhi || lo !== jlo) fail(`search: wasm best at ${at}, js at ${jat}`);
}

/* the rules, read straight from the chain's definition */
const bitsAt = (age: number, range: number) => {
  if (age < 2 || range < 2) return 256;
  if (age >= range) return 4;
  let k = 0; const a = BigInt(age) ** 252n, r = BigInt(range); let p = r;
  while (k < 251 && p <= a) { k++; p *= r; }
  return 256 - k;
};
const ranges = new Set<number>([25, 26, 160, 165, 175, 225, ...(types as { types: { buildDifficulty: number }[] }).types.map((t) => t.buildDifficulty)]);
let ages = 0;
for (const r of ranges) {
  const first = firstLegalHeight(1000, r), steps = timedSteps(1000, r);
  for (const age of new Set([0, 1, 2, 3, first - 1001, first - 1000, ...steps.flatMap((s) => [s.height - 1001, s.height - 1000]), r - 1, r, r + 1, r * 3])) {
    const b = bitsAt(age, r), want = b > 31 ? 0 : 2 ** b;
    if (timedWork(1000, 1000 + age, r) !== want) fail(`work at age ${age} of ${r}: ${timedWork(1000, 1000 + age, r)}, the chain says ${want}`);
    if ((want > 0) !== (1000 + age >= first)) fail(`first legal height of ${r}`);
    ages++;
  }
}
for (const [s, r] of [[0, 0], [24, 0], [25, 25], [26, 25], [29, 28], [212, 165], [224, 174], [225, 175], [226, 176], [275, 225]]) if (raidRange(s) !== r) fail(`raidRange(${s}) = ${raidRange(s)}, not ${r}`);
for (const [s, r, h] of [[6, 160, 99], [1, 165, 97], [1, 175, 102]]) if (firstLegalHeight(s, r) !== h) fail(`firstLegalHeight(${s}, ${r}) = ${firstLegalHeight(s, r)}, not ${h}`);

const t0 = performance.now(); w.load(makeJob(VECTORS[0][0])); w.run(0, 3_000_000, 0, 0);
console.log(`hashcheck: ${VECTORS.length} chain vectors, ${checked} hashes (wasm = js = @noble/hashes) and ${ages} difficulty points agree; wasm runs ${(3 / ((performance.now() - t0) / 1000)).toFixed(1)} MH/s a thread`);
