/* One hashing thread. Searches nonces for one challenge at a time and reports each new lowest score
 * as soon as it is found, plus a hash count a few times a second. */
import { digestHex, hiOf, loOf, makeJob, randomNonce, tryNonce, under, type HashJob } from './sha.ts';
import { makeWasmHasher, type WasmHasher } from './wasm.ts';

// the WebAssembly kernel when the browser allows it (faster everywhere, much faster in Firefox);
// the JavaScript one otherwise. The first job waits for the choice; it takes a millisecond.
const wasm: Promise<WasmHasher | null> = makeWasmHasher();

/** `floor` is the best score the engine already holds, as 16 hex characters ('' for none yet). */
type In = { type: 'start'; taskId: string; challenge: string; floor: string } | { type: 'stop' };

let token = 0;
const CHUNK = 40000;
const post = (m: unknown) => (self as unknown as Worker).postMessage(m);
const yieldNow = () => new Promise<void>((r) => setTimeout(r, 0));

/** The plain JavaScript search, shaped like the WebAssembly one. */
function plain(job: HashJob): Pick<WasmHasher, 'run' | 'digest'> {
  const digest = new Int32Array(8);
  return {
    digest,
    run(nonce, count, floorHi, floorLo) {
      for (let i = 0; i < count; i++) {
        tryNonce(job, hiOf(nonce + i), loOf(nonce + i), digest);
        if (under(digest, floorHi, floorLo)) return i;
      }
      return count;
    },
  };
}

self.onmessage = (e: MessageEvent<In>) => {
  const m = e.data;
  token++;
  if (m.type === 'start') void run(token, m.taskId, makeJob(m.challenge), m.floor);
};

async function run(my: number, taskId: string, job: HashJob, floor: string) {
  const w = await wasm;
  if (my !== token) return;
  w?.load(job);
  const h = w ?? plain(job);
  let hi = floor ? parseInt(floor.slice(0, 8), 16) : 0xffffffff, lo = floor ? parseInt(floor.slice(8, 16), 16) : 0xffffffff;
  let nonce = randomNonce(), count = 0, lastReport = performance.now();
  while (my === token) {
    const n = h.run(nonce, CHUNK, hi, lo);
    if (n < CHUNK) {
      hi = h.digest[0] >>> 0; lo = h.digest[1] >>> 0;
      post({ type: 'found', taskId, nonce: String(nonce + n), hash: digestHex(h.digest) });
      nonce += n + 1; count += n + 1;
    } else { nonce += n; count += n; }
    const now = performance.now();
    if (now - lastReport > 250) {
      post({ type: 'progress', taskId, hashes: count, ms: now - lastReport });
      count = 0;
      lastReport = now;
      await yieldNow();
    }
  }
}
