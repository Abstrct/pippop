import { audio } from '../core/audio';

const samples = {
  giggle: [0, 1.05, 1], duck: [2.17, .68, 1], sneeze: [4.10, .62, 1],
  train: [7.99, .65, 1], roar: [12.18, .87, .69], cat: [14.10, .79, 1.1], moo: [16.16, .95, 1],
} as const;
type Voice = keyof typeof samples;
const banks: Record<'friends' | 'parade', {
  rate: number; buffer?: AudioBuffer; loading?: Promise<AudioBuffer | undefined>; retryAt?: number;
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
  if (bank.retryAt && performance.now()<bank.retryAt) return;
  return bank.loading ??= fetch(import.meta.env.BASE_URL + 'play/' + file + '.mp3', { priority: 'low' })
    .then(r => {
      if (!r.ok) throw new Error('Recording unavailable');
      return r.arrayBuffer();
    }).then(bytes => {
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
    }).catch(() => {
      bank.loading = undefined;
      // A busy hand on an offline toy shouldn't keep retrying the same
      // file. Allow an immediate retry once a real decoder is available.
      if (audio.output()) bank.retryAt = performance.now()+2600;
      return undefined;
    });
}

/** Start the selected toy's recording alongside its code. No speaker is
 * opened here, and purely synthesised toys never need the voice bank. */
export function primeSound(id: number) {
  if ([12,19,21,22,23,26,27,28,30,33,37,39].includes(id)) return;
  const voices = load('friends');
  if (id === 36) void load('parade');
  return voices;
}

// Even before the recording arrives each picture has a distinct voice.
// A single curved pitch gesture imitates the shape of the sound.
const calls: Record<Voice, [seconds: number, contour: number[]]> = {
  giggle: [.208, [532,1018,711,493,982,1091,702,541]],
  duck:   [.122, [631,782,699,517,429,364]],
  cat:    [.304, [448,626,926,914,832,567,417,319]],
  sneeze: [.165, [728,1512,879,430,284]],
  train:  [.348, [389,736,749,723,738,719,650,528]],
  roar:   [.293, [202,282,215,259,189,223,138,183,106]],
  moo:    [.406, [184,245,309,320,302,321,297,218,166]],
};
function imitate(key: Voice, bus: NonNullable<ReturnType<typeof audio.output>>, pitch: number) {
  const [duration,contour] = calls[key];
  if (key==='sneeze') audio.material('brush',.94);
  if (key==='train') audio.material('breath',.78);
  if (key==='roar') audio.material('plush',.81);
  const c = bus.context, t = c.currentTime;
  const voice = c.createOscillator(), g = c.createGain();
  voice.type = key==='giggle' || key==='train' ? 'sine' : 'triangle';
  voice.frequency.setValueCurveAtTime(Float32Array.from(contour, hz=>hz*pitch),t,duration);
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(.14,t+.006);
  if (key==='giggle') {
    g.gain.linearRampToValueAtTime(.002,t+.078);
    g.gain.linearRampToValueAtTime(.114,t+.108);
  }
  g.gain.linearRampToValueAtTime(.084,t+duration*.63);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  voice.connect(g); g.connect(bus.out);
  voice.start(); voice.stop(t+duration);
  return voice;
}

// One active room owns all voices. A slow download cannot follow a child to another toy.
export function soundBox() {
  let generation = 0, marching = false;
  const voices = new Set<AudioScheduledSourceNode>();
  const last = new Map<string, number>();
  function release(v: AudioScheduledSourceNode) {
    // WebKit and Chromium can hold a stopped audio node for a while.
    // Its callback mustn't keep the old room and other voices alive.
    v.onended = null;
    v.disconnect();
    voices.delete(v);
  }
  function stop() {
    generation++; marching = false;
    for (const v of voices) { release(v); v.stop(); }
  }
  const hide = () => { if (document.hidden) stop(); };
  window.addEventListener('pippop:mute', stop);
  document.addEventListener('visibilitychange', hide);
  async function play(key: Voice | 'parade', pitch: number) {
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
      const voice = imitate(key,bus,pitch);
      voices.add(voice);
      voice.onended = () => release(voice);
      void load('friends');
      return;
    }
    const buffer = parade ? banks.parade.buffer ?? await load('parade') : banks.friends.buffer;
    if (start !== generation || audio.quiet || document.hidden) return;
    if (!buffer || bus.context.state !== 'running') {
      if (parade) marching = false;
      return;
    }
    const v = bus.context.createBufferSource();
    const gain = bus.context.createGain();
    const [at, length, normal] = parade ? [0, buffer.duration, 1] : samples[key];
    const rate = parade ? normal : normal*pitch;
    const skip = parade ? 0 : skips.get(key) ?? 0, duration = length - skip;
    v.buffer = buffer; v.playbackRate.value = rate;
    v.connect(gain); gain.connect(bus.out);
    const end = bus.context.currentTime + duration / rate;
    gain.gain.value = parade ? .68 : .84;
    gain.gain.setValueAtTime(gain.gain.value, end - .055);
    gain.gain.linearRampToValueAtTime(0, end);
    voices.add(v);
    v.onended = () => { release(v); if (parade && start === generation) marching = false; };
    v.start(0, at + skip, duration);
  }
  return {
    stop,
    sound: (key: Voice | 'boing' | 'pop' | 'parade', pitch = 1) => {
      if (key === 'pop' || key === 'boing') audio.chime(key);
      else {
        const start = generation;
        audio.whenReady(() => { if (generation === start) void play(key, Math.max(.64, Math.min(1.58, pitch))); });
      }
    },
    dispose() {
      stop();
      window.removeEventListener('pippop:mute', stop);
      document.removeEventListener('visibilitychange', hide);
    },
  };
}
