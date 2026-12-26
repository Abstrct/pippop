/* How hard a proof is, as the ledger judges it (x/structs/types/timed_work.go and production.go, v0.24).
 *
 * A job is a 32-byte challenge the chain hands out. A proof is a nonce whose
 * sha256(challenge ‖ nonce as 8 big-endian bytes) starts with a small number: its first 8 bytes, the
 * score, must be at or under limit = ⌊(2^64 − 1) / work⌋, `work` being the hashes it takes on average.
 *
 *  - Makes and grabs are timed: closed at first, open once they need 31 bits (2^31 hashes) and then one
 *    bit easier at a time, down to 4 bits when the job is as old as its range.
 *  - Digging and popping are daily steps: the same work whenever in the day it is done.
 *
 * The challenge never changes while a job lives, so the best nonce found so far stays good and only
 * has to wait for the limit to rise to it. */

export const MAX_SCORE = (1n << 64n) - 1n;
/** Timed jobs are refused while they would need more bits than this. */
export const OPENING_BITS = 31;
const FLOOR_BITS = 4;

/** The highest score that passes for `work` expected hashes (inclusive); 0 while nothing does. */
export const scoreLimit = (work: number | bigint): bigint => (work ? MAX_SCORE / BigInt(work) : 0n);
/** The score a proof makes: its first 8 bytes. */
export const scoreOf = (hash: string): bigint => BigInt('0x' + hash.slice(0, 16));

/** ages[i]: the youngest age (blocks since the start) at which a job of this range needs at most
 * OPENING_BITS − i bits. The chain's rule is bits = 256 − max{k : range^k ≤ age^252}; kept as a table
 * so asking each block costs nothing. */
const tables = new Map<number, number[]>();
function agesFor(range: number): number[] {
  let t = tables.get(range);
  if (t) return t;
  t = [];
  const base = BigInt(range);
  let lo = 2;
  for (let bits = OPENING_BITS; bits >= FLOOR_BITS; bits--) {
    const goal = base ** BigInt(256 - bits);
    // ages only grow as the bits fall, so each search starts where the last one ended
    let a = lo, b = Math.max(lo, range);
    while (a < b) { const m = Math.floor((a + b) / 2); if (BigInt(m) ** 252n >= goal) b = m; else a = m + 1; }
    t.push(a);
    lo = a;
  }
  if (tables.size > 400) tables.clear();
  tables.set(range, t);
  return t;
}

/** Hashes a timed job needs at `height`; 0 while it is still closed. */
export function timedWork(start: number, height: number, range: number): number {
  const age = height - start;
  if (start <= 0 || range < 2 || age < 2) return 0;
  const t = agesFor(range);
  let work = 0;
  for (let i = 0; i < t.length && age >= t[i]; i++) work = 2 ** (OPENING_BITS - i);
  return work;
}

/** Every step a timed job's work falls by: the height it happens at and the work from then on. */
export function timedSteps(start: number, range: number): { height: number; work: number }[] {
  if (start <= 0 || range < 2) return [];
  return agesFor(range).map((age, i) => ({ height: start + age, work: 2 ** (OPENING_BITS - i) }));
}

/** The first height a timed job takes any proof. */
export const firstLegalHeight = (start: number, range: number): number => (start > 0 && range >= 2 ? start + agesFor(range)[0] : 0);

/** A grab's range from the shield a mat shows: the first 200 points over the base 25 count three
 * quarters, the rest in full. 0 when the shield is under the base and no grab can open. */
export function raidRange(shield: number): number {
  if (shield < 25) return 0;
  const band = Math.min(shield - 25, 200);
  return shield - band + Math.floor((band * 75) / 100);
}
