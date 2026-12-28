/* A few choices and positions, local to this browser. The pin in the art room
 * separately keeps one picture on request. Never record gestures
 * or times. Keep the most recent change playable even when storage
 * is disabled or full, and combine a flurry of changes into one small write. */
const prefix = 'pippop.play.';
const limit = 512;
const pending = new Map<string, string>();
const temporary = new Map<string, string>();
let timer = 0;

export function recall(name: string): unknown {
  const key = prefix + name;
  try {
    const data = pending.get(key) ?? temporary.get(key) ?? localStorage.getItem(key);
    if (data && data.length <= limit) return JSON.parse(data);
  } catch { /* A malformed or unavailable entry behaves like a new toy. */ }
}

function write(key: string, data: string) {
  try {
    localStorage.setItem(key, data);
    temporary.delete(key);
  } catch { temporary.set(key, data); }
}

function flush() {
  clearTimeout(timer);
  timer = 0;
  for (const [key, data] of pending) write(key, data);
  pending.clear();
}

export function remember(name: string, value: unknown, immediate = false) {
  const key = prefix + name;
  const data = JSON.stringify(value);
  if (!data || data.length > limit) return;
  if (immediate || !globalThis.window || document.hidden) {
    pending.delete(key);
    write(key, data);
    return;
  }
  pending.set(key, data);
  if (!timer) timer = window.setTimeout(flush, 140);
}
globalThis.window?.addEventListener('pagehide', flush);
globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/** The last pot a child chose at the easel also tints little details
 * elsewhere. Automatic rainbow strokes never change the favourite. */
export const dyes = [0xff1656, 0xffa309, 0x00bc78, 0x1154ee, 0x9631e2];
export function favouriteColour(fallback: number) {
  const paint = recall('colour');
  return typeof paint === 'number' && dyes.includes(paint) ? paint : fallback;
}

/** The same three wheels are used on stage and in the animal press. */
export function factoryChoice(): number[] | undefined {
  const saved = recall('factory');
  if (Array.isArray(saved) && saved.length===3 &&
    saved.every(k=>Number.isInteger(k) && k>=0 && k<4)) return saved;
}

export const marbleColours = [0xf12a4b,0x14c480,0x9f3fe7,0xff8c12,0x195dff,0xff4397];
export const blockColours = [0x00ae96,0x248afe,0xf2234a,0xb96633,0xffb70e,0xff6fa0,0x7942d9,0xff7e98,0x5ec33d];
export const beadColours = [0xff2156,0xff8911,0xffce00,0x00b994,0x168cfe,0x9742f1];
export function finishedWings(): [number, number] | undefined {
  const ends = recall('wings');
  if (Array.isArray(ends) && ends.length === 2 && ends.every(i => beadColours.includes(i))) {
    return [ends[0], ends[1]];
  }
}
