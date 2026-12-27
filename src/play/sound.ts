import { audio } from '../core/audio';

const samples = {
  giggle: [0, 1.05, 1], duck: [2.17, .68, 1], sneeze: [4.10, .62, 1],
  train: [7.99, .65, 1], roar: [12.18, .87, .69], cat: [14.10, .79, 1.1], moo: [16.16, .95, 1],
} as const;
type Voice = keyof typeof samples;
const banks: Record<'friends' | 'parade', {
  rate: number; buffer?: AudioBuffer; loading?: Promise<AudioBuffer | undefined>;
}> = { friends: {rate: 32000}, parade: {rate: 44100} };
const skips = new Map<Voice, number>();

// The MP3 has quiet padding in front of each sound, even after the decoder
// trims its own delay. Keep 10 ms before the attack so soft edges survive.
function trim(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  for (const key of Object.keys(samples) as Voice[]) {
    const [at, , rate] = samples[key];
    const head = data.subarray(at * buffer.sampleRate, (at + .2) * buffer.sampleRate);
    const onset = head.findIndex(sample => Math.abs(sample) >= .012);
    skips.set(key, Math.max(0, onset / buffer.sampleRate - .01 * rate));
  }
}

// Prepare just this toy's bank without waiting for a speaker or a user
// gesture. Decoding at the file's own rate also avoids resampling the
// entire 18-second bank to the device's rate to play one short laugh.
function load(file: keyof typeof banks) {
  if (audio.quiet) return;
  const bank = banks[file];
  return bank.loading ??= fetch(import.meta.env.BASE_URL + 'play/' + file + '.mp3', { priority: 'low' })
    .then(r => r.arrayBuffer()).then(bytes => {
      let decoder: BaseAudioContext;
      try { decoder = new OfflineAudioContext(1, 1, bank.rate); }
      catch {
        const bus = audio.output();
        if (!bus) throw new Error('No audio decoder');
        decoder = bus.context;
      }
      return decoder.decodeAudioData(bytes);
    }).then(buffer => {
      if (file === 'friends') trim(buffer);
      bank.buffer = buffer;
      return buffer;
    }).catch(() => { bank.loading = undefined; return undefined; });
}

/** Start the selected toy's recording alongside its code. No speaker is
 * opened here, and purely synthesised toys never need the voice bank. */
export function primeSound(id: number) {
  if ([3,12,19,21,22,23,26,27,28,30,33,34,37,39].includes(id)) return;
  const voices = load('friends');
  if (id === 36) void load('parade');
  return voices;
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
    const now = performance.now(), parade = key === 'parade', start = generation;
    if (parade && marching || now - (last.get(key) ?? -Infinity) < 170) return;
    last.set(key, now);
    if (parade) marching = true;
    // A tap should never have to wait on the network. Use an immediate
    // local response while the sample loads for the next tap.
    if (!parade && voices.size >= 4) return;
    if (!parade && !banks.friends.buffer) {
      void load('friends');
      audio.chime(key === 'giggle' ? 'yay' : 'squeak');
      return;
    }
    const buffer = parade ? banks.parade.buffer ?? await load('parade') : banks.friends.buffer;
    if (start !== generation || audio.quiet || document.hidden) return;
    if (!buffer || bus.context.state !== 'running') {
      if (parade) marching = false;
      audio.chime(key === 'giggle' ? 'yay' : 'squeak'); return;
    }
    const v = bus.context.createBufferSource();
    const gain = bus.context.createGain();
    const [at, length, rate] = parade ? [0, buffer.duration, 1] : samples[key];
    const skip = parade ? 0 : skips.get(key) ?? 0, duration = length - skip;
    v.buffer = buffer; v.playbackRate.value = rate;
    v.connect(gain); gain.connect(bus.out);
    const end = bus.context.currentTime + duration / rate;
    gain.gain.value = parade ? .68 : .84;
    gain.gain.setValueAtTime(gain.gain.value, end - .055);
    gain.gain.linearRampToValueAtTime(0, end);
    voices.add(v);
    v.onended = () => { voices.delete(v); if (parade && start === generation) marching = false; };
    v.start(0, at + skip, duration);
  }
  return {
    stop,
    sound: (key: Voice | 'boing' | 'pop' | 'parade') => {
      if (key === 'pop' || key === 'boing') audio.chime(key);
      else {
        const start = generation;
        audio.whenReady(() => { if (generation === start) void play(key); });
      }
    },
    dispose() {
      stop();
      window.removeEventListener('pippop:mute', stop);
      document.removeEventListener('visibilitychange', hide);
    },
  };
}
