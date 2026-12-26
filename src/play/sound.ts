import { audio } from '../core/audio';

const samples = {
  giggle: [0, 1.05, 1], duck: [2.17, .68, 1], sneeze: [4.10, .62, 1],
  train: [7.99, .65, 1], roar: [12.18, .87, .69], cat: [14.10, .79, 1.1], moo: [16.16, .95, 1],
} as const;
type Voice = keyof typeof samples;
const buffers = new Map<string, Promise<AudioBuffer | undefined>>();
function load(file: string) {
  const bus = audio.output();
  if (!bus) return;
  if (!buffers.has(file)) buffers.set(file, fetch(import.meta.env.BASE_URL + 'play/' + file + '.mp3')
    .then(r => r.arrayBuffer()).then(bytes => bus.context.decodeAudioData(bytes))
    .catch(() => { buffers.delete(file); return undefined; }));
  return buffers.get(file);
}

// One active room owns all sampled voices. A slow download cannot follow a child to another toy.
export function soundBox() {
  let generation = 0, marching = false;
  const voices = new Set<AudioBufferSourceNode>();
  const last = new Map<string, number>();
  function stop() {
    generation++; marching = false;
    for (const v of voices) v.stop();
    voices.clear();
  }
  const hide = () => { if (document.hidden) stop(); };
  window.addEventListener('pippop:mute', stop);
  document.addEventListener('visibilitychange', hide);
  async function play(key: Voice | 'parade') {
    const bus = audio.output();
    if (!bus || document.hidden) return;
    const parade = key === 'parade';
    const now = performance.now(), start = generation;
    if (parade && marching || now - (last.get(key) ?? -Infinity) < 170) return;
    last.set(key, now);
    if (parade) marching = true;
    const buffer = await load(parade ? 'parade' : 'friends');
    if (start !== generation || audio.quiet || document.hidden) return;
    if (!buffer) {
      marching = false;
      audio.chime(key === 'giggle' ? 'yay' : 'squeak'); return;
    }
    if (!parade && (performance.now() - now > 900 || last.get(key) !== now || voices.size >= 4)) return;
    const v = bus.context.createBufferSource();
    const gain = bus.context.createGain();
    const [at, duration, rate] = parade ? [0, buffer.duration, 1] : samples[key];
    v.buffer = buffer; v.playbackRate.value = rate;
    v.connect(gain); gain.connect(bus.out);
    const end = bus.context.currentTime + duration / rate;
    gain.gain.value = parade ? .68 : .84;
    gain.gain.setValueAtTime(gain.gain.value, end - .055);
    gain.gain.linearRampToValueAtTime(0, end);
    voices.add(v);
    v.onended = () => { voices.delete(v); if (parade && start === generation) marching = false; };
    v.start(0, at, duration);
  }
  return {
    stop,
    prime: (id: number) => { void load(id === 36 ? 'parade' : 'friends'); },
    sound: (key: Voice | 'boing' | 'pop' | 'parade') => {
      if (key === 'pop' || key === 'boing') audio.chime(key);
      else void play(key);
    },
    dispose() {
      stop();
      window.removeEventListener('pippop:mute', stop);
      document.removeEventListener('visibilitychange', hide);
    },
  };
}
