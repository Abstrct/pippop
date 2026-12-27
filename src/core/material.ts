/** A contact excites short, damped resonances in a toy. Rough surfaces
 * also scatter the impact into a band of noise. Bake only the sounds
 * we actually touch, at a rate high enough for the brightest partial. */
const rate = 24000;
const ms = rate / 1000;
const step = Math.PI * 2 / rate;
const duration = {
  plush: 160, brush: 185, wood: 145, glass: 378, metal: 206,
  water: 158, rubber: 210, paper: 172, rattle: 202, breath: 441,
};
export type Material = keyof typeof duration;

function imprint(data: Float32Array, kind: Material, hard: boolean) {
  const bright = hard ? 1 : .51;
  // A seeded grain keeps the texture consistent across speakers.
  let seed = hard ? 3719 : 774;

  function ring(hz: number, length: number, gain: number, at = 0, end = hz) {
    const start = at * ms, count = length * ms;
    const fall = Math.exp(-6.9 / count), rise = 1 / (hard ? 11 : 26);
    let phase = 0, f = hz * step;
    for (let i = 0; i < count; i++) {
      data[start + i] += Math.sin(phase) * gain * Math.min(1, i * rise);
      phase += f;
      f += (end * step - f) * (7 / count);
      gain *= fall;
    }
  }

  // A two-pole resonator with a broad, soft-edged attack for cloth
  // and a short attack for the little cracks in paper or a loose bead.
  function rub(hz: number, length: number, gain: number, at = 0, rise = 2) {
    const start = at * ms, count = length * ms;
    const r = Math.exp(-hz * step * .42);
    const a = 2 * r * Math.cos(hz * step);
    let x = 0, y = 0, prev = 0, before = 0;
    gain *= Math.sqrt(1 - r);
    for (let i = 0; i < count; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const noise = seed / 2147483648;
      const v = noise - before + a * x - r * r * y;
      before = prev; prev = noise; y = x; x = v;
      const tail = 1 - i / count;
      data[start + i] += v * gain * Math.min(1, i / (rise * ms)) * tail * tail;
    }
  }

  switch (kind) {
    case 'plush':
      ring(248, 125, .16, 0, 121); ring(423, 78, .061);
      rub(715, 151, .103, 1, 9); rub(2130, 119, .064 * bright, 12, 15);
      break;
    case 'brush':
      rub(870, 179, .087, 0, 16); rub(2420, 155, .066 * bright, 19, 38);
      for (let j = 0; j < 6; j++) rub(1480 + j * 243, 39, .027, j * 22, 5);
      break;
    case 'wood':
      ring(453, 138, .128); ring(1148, 97, .093); ring(2391, 44, .087 * bright);
      rub(1250, 38, .139); rub(2670, 23, .09 * bright);
      ring(527, 72, .061, 27); rub(1130, 36, .057, 27);
      break;
    case 'glass':
      ring(1348, 375, .091); ring(2212, 185, .043 * bright);
      ring(3690, 109, .027 * bright); ring(1355, 221, .036);
      rub(2740, 15, .066); ring(1537, 265, .031, 36);
      break;
    case 'metal':
      ring(726, 108, .102); ring(1896, 176, .051); ring(3026, 113, .061 * bright);
      rub(3121, 19, .094); ring(472, 119, .079, 23); rub(2340, 38, .062, 23);
      ring(2693, 174, .032 * bright, 23);
      break;
    case 'water':
      // The small air cavity left by a falling drop contracts rapidly.
      ring(386, 114, .195, 0, 930); rub(1982, 48, .057 * bright);
      ring(1126, 96, .053 * bright, 59, 1750);
      break;
    case 'rubber':
      ring(367, 175, .208, 0, 141); ring(726, 74, .087 * bright, 0, 315);
      ring(215, 138, .094, 68, 547); rub(1220, 29, .076);
      break;
    case 'paper':
      rub(1087, 170, .071, 0, 12);
      for (let i = 0; i < 6; i++) {
        rub(2988 - 156 * i, 28, .107 * bright, 8 + i * (8 + i * 3), 1);
      }
      break;
    case 'rattle':
      // A hard first shake, with the last few beads hitting the shell
      // a little later as they roll out of the curved bottom.
      for (const at of [0,4,13,17,29,34,41,58,73,82,126,158]) {
        const size = 1 - at / 216;
        const f = 810 + at * 113 % 807;
        ring(f, 38, .081 * size, at);
        ring(f * 2.41, 23, .039 * bright * size, at);
        rub(2550, 27, .113 * size, at, 1);
      }
      break;
    case 'breath':
      rub(449, 421, .113, 0, 68); rub(1303, 311, .033, 19, 73);
      rub(724, 251, .044, 163, 37); rub(317, 192, .041, 247, 48);
      break;
  }
}

const buffers = new Map<string, AudioBuffer>();
const next = new Map<Material, number>();
const tails: number[] = [];
let owner: GainNode | null = null;
let spacing = 0;

/** One source and one gain per touch, with four tails at most. The
 * output bus changes on mute, so old voices never block a new tap. */
export function strike(context: BaseAudioContext, bus: GainNode, kind: Material, force: number) {
  const t = context.currentTime;
  if (owner !== bus) { owner = bus; next.clear(); tails.length = spacing = 0; }
  if (t < spacing || t < (next.get(kind) ?? 0)) return;
  for (let i = tails.length - 1; i >= 0; i--) if (tails[i] <= t) tails.splice(i, 1);
  if (tails.length >= 4) return;
  const hard = force >= .64, key = kind + (hard ? '+' : '-');
  let buffer = buffers.get(key);
  if (!buffer) {
    buffer = context.createBuffer(1, ms * duration[kind], rate);
    imprint(buffer.getChannelData(0), kind, hard);
    buffers.set(key, buffer);
  }
  const source = context.createBufferSource(), level = context.createGain();
  const speed = .91 + .15 * force + (Math.random() - .5) * .1;
  source.buffer = buffer;
  source.playbackRate.value = speed;
  level.gain.value = (.23 + .77 * force) / (1 + tails.length * .18);
  source.connect(level); level.connect(bus);
  source.start();
  tails.push(t + buffer.duration / speed);
  spacing = t + .019;
  next.set(kind, t + (kind === 'breath' ? .42 : kind === 'rattle' ? .135 : .062));
}
