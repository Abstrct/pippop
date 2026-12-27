import * as T from 'three';
import { CLUB_COLORS } from '../lore';
import { small } from './small';
import { P, geo, part, plastic } from './kit';
import { cast, cord, cutout, joint, oval, sides, turned } from './craft';

const coats = {
  kitten: 0xffa565, bunny: 0x65c8ff, panda: P.white, mouse: 0xc196ff,
  bear: 0xffad29, frog: 0x85dd50, fox: 0xff6242, chick: 0xffdb32,
};
type Pet = keyof typeof coats;
const pets = Object.keys(coats) as Pet[];
const ink = 0x291b39, blush = 0xff7089, cocoa = 0x482132, gold = 0xffba13;

// Offset successive trays so turning a page never yields the same lineup.
export function petAt(index:number) {
  return pets[(index + 3 * Math.floor(index / pets.length)) % pets.length];
}

/** Cache the little figures separately from their stands, so every club can
 * share the same moulds, including the ones with closed eyes. */
export function charm(index: number, clubColor: string, sleepy: boolean, rich: boolean, me: boolean) {
  const pet = petAt(index);
  const color = clubColor.toUpperCase();
  const club = CLUB_COLORS.find(c => c === color) ?? CLUB_COLORS[0];
  const toy = new T.Group();
  const face = (closed: boolean) => cast('charm-' + pet + (closed ? '-nap' : ''), g => animal(g, pet, closed));
  const head = face(sleepy);
  const normal = head.geometry;
  let other: T.BufferGeometry | undefined;
  toy.add(head);
  toy.add(cast('charm-seat-' + club, g => {
    const seat = turned(new T.Color(club).getHex(), [
      [0, -.515], [.352, -.515], [.401, -.51], [.432, -.49], [.447, -.457],
      [.447, -.39], [.435, -.357], [.41, -.34], [.382, -.335], [0, -.335],
    ], 28);
    seat.scale.z = .78;
    const cushion = turned(P.cream, [[0, -.34], [.385, -.34], [.38, -.322], [.318, -.307], [0, -.305]], 20);
    cushion.scale.z = .79;
    g.add(seat, cushion);
  }));
  if (rich) {
    const badge = cast('charm-rock', rock);
    badge.castShadow = false;
    toy.add(badge);
  }
  if (me) toy.add(cast('charm-crown', crown));
  return Object.assign(toy, {
    // A napping pet opens its eyes for a pat. Only mould the other expression if used.
    react(active: boolean) {
      head.geometry = active ? (other ??= face(!sleepy).geometry) : normal;
    },
  });
}

function rock(g: T.Group) {
  g.add(part(geo.ring(.098, .017, 20), plastic(gold), 0, -.36, .35),
    part(new T.IcosahedronGeometry(1), plastic(0x98a4be), 0, -.36, .34, .113, .106, .07).rotateZ(.3),
    oval(P.white, -.032, -.327, .393, .023, .013, .01, 10).rotateZ(.5));
}

function crown(g: T.Group) {
  const cap = joint(g, 0, .317, .054);
  cap.rotation.z = -.08;
  cap.add(cutout(gold, [[-.13, -.026], [-.165, .14], [-.08, .08], [0, .197], [.08, .08], [.165, .14], [.13, -.026]], .163, .022),
    oval(0xffdd45, 0, -.01, 0, .165, .04, .117),
    oval(0xee1552, 0, .068, .085, .037, .044, .022));
  for (const s of [-1, 0, 1]) cap.add(oval(0xffda35, s * .166, s ? .142 : .203, 0, .031));
}

/** The playroom has the same faces as Sky, this time without a seat.
 * Keep both pupils on one hinge so a blink never needs a second head. */
export function mobileCharm(kind: Pet | 'cub') {
  const pet=kind==='cub'?'bear':kind;
  const root=new T.Group();
  const face=cast('mobile-'+pet, g=>{
    animal(g,pet,false,true);
    g.add(oval(P.cream,0,.349,0,.073),oval(P.peach,0,.472,0,.065));
  });
  face.geometry=small(face.geometry);
  root.add(face);
  const eyes=cast('mobile-eyes-'+(pet==='frog'||pet==='panda'?pet:'pair'),g=>{
    for(const s of sides) pupil(socket(g,pet,s),false,pet==='panda');
  });
  eyes.castShadow=false;
  const y=pet==='frog'?.243:.027;
  const hinge=joint(root,0,y);
  eyes.position.y=-y;
  hinge.add(eyes);
  return {root,eyes:hinge,colour:pet==='panda'?ink:coats[pet]};
}

function socket(g:T.Group, pet:Pet, s:number) {
  const eye=pet==='frog'?joint(g,s*.227,.243,.258):joint(g,s*.166,.027,pet==='panda'?.347:.3);
  eye.rotation.y=s*.27;
  return eye;
}

function pupil(eye:T.Group, sleepy:boolean, panda:boolean) {
  if (sleepy) {
    eye.add(cord(panda ? P.cream : ink, .017, [
      [-.062, .01, .002], [-.036, -.016, .009], [0, -.025, .012], [.036, -.016, .009], [.062, .01, .002],
    ], 10));
  } else {
    eye.add(oval(ink, 0, 0, 0, .06, .078, .044),
      oval(P.white, -.015, .026, .039, .019, .021, .009, 10),
      oval(P.white, .019, -.027, .039, .01, .01, .006, 8));
  }
}

function animal(g: T.Group, pet: Pet, sleepy: boolean, blinking=false) {
  const fur = coats[pet];
  g.add(oval(fur, 0, -.019, 0, .452, .359, .322, 32));
  for (const s of sides) {
    const paw = pet === 'panda' ? ink : pet === 'chick' ? P.peach : pet === 'fox' ? cocoa : fur;
    g.add(oval(paw, s * .19, -.298, .198, .091, .084, .111));
    ears(g, pet, s);

    const frog = pet === 'frog', panda = pet === 'panda';
    const eye = socket(g,pet,s);
    if (panda) {
      eye.add(oval(0x483e63, s * .012, -.001, -.062, .108, .133, .067, 20).rotateZ(s * .56));
    }
    if (!blinking) pupil(eye,sleepy,panda);
    const cheek = joint(g, s * (panda ? .295 : .265), frog ? -.01 : -.078, pet === 'fox' ? .28 : panda ? .231 : .25);
    cheek.rotation.set(.21, s * .53, 0);
    cheek.add(oval(blush, 0, 0, 0, .074, .042, .019));
    if (pet === 'kitten' || pet === 'mouse') {
      for (const k of [-1, 1]) {
        g.add(oval(cocoa, s * .412, -.066 + .036*k, .172, .084, .011, .014, 12).rotateZ(s * k * .27));
      }
    }
  }
  muzzle(g, pet);
}

function ears(g: T.Group, pet: Pet, s: number) {
  const fur = coats[pet];
  if (pet === 'chick') {
    g.add(oval(fur, s * .045, .34, 0, .054, s > 0 ? .081 : .121, .06).rotateZ(-s * .6));
  } else if (pet === 'frog') {
    g.add(oval(fur, s * .222, .225, .013, .187, .185, .182, 20),
      oval(P.cream, s * .222, .241, .17, .115, .126, .09, 20));
  } else if (pet === 'bunny') {
    const ear = joint(g, s * .213, .352, -.053);
    ear.rotation.z = -s * .32;
    ear.add(oval(fur, 0, 0, 0, .12, .264, .094, 24),
      oval(P.pink, 0, .023, .065, .07, .194, .042, 20));
  } else if (pet === 'kitten' || pet === 'fox') {
    const fox = pet === 'fox';
    const ear = joint(g, s * .286, .239, -.024);
    ear.rotation.set(-.14, s * .24, -s * (fox ? .47 : .2));
    ear.add(cutout(fur, [[-.113, -.06], [-.113, -.011], [-.025, .14], [0, .147], [.025, .14], [.113, -.011], [.113, -.06]], .195, .043),
      cutout(fox ? cocoa : blush, [[-.096, -.064], [0, .101], [.096, -.064]], .035, .014).translateZ(.102));
    if (fox) g.add(oval(P.cream, s * .217, -.126, .217, .206, .102, .071, 20).rotateZ(s * .39).rotateY(s * .52));
  } else {
    const mouse = pet === 'mouse', panda = pet === 'panda';
    const ear = joint(g, s * .327, .239, -.048);
    ear.rotation.y = s * .26;
    ear.scale.setScalar(mouse ? 1.25 : 1);
    ear.add(oval(panda ? ink : fur, 0, 0, 0, .16, .163, .107, 20),
      oval(panda ? 0x59476a : mouse ? P.pink : 0xff8241, 0, 0, .074, .109, .108, .042));
  }
}

function muzzle(g: T.Group, pet: Pet) {
  if (pet === 'frog') {
    for (const s of sides) g.add(oval(0x356132, s * .043, .074, .313, .011, .02, .01, 10));
    g.add(cord(ink, .016, [[-.152, -.03, .301], [-.1, -.079, .308], [0, -.098, .315], [.1, -.079, .308], [.152, -.03, .301]]));
  } else if (pet === 'chick') {
    g.add(oval(0xff7415, 0, -.055, .335, .118, .051, .076),
      oval(0x9a3618, 0, -.079, .333, .099, .035, .065),
      oval(P.peach, 0, -.106, .334, .088, .034, .049));
  } else {
    const pink = pet === 'mouse' || pet === 'bunny';
    g.add(oval(P.cream, 0, -.087, .297, .152, .112, .075, 22),
      oval(pink ? 0xf95185 : cocoa, 0, -.049, .37, pink ? .04 : .049, .033, .035));
    if (pet === 'kitten' || pet === 'bunny' || pet === 'fox') {
      for (const s of sides) g.add(cord(cocoa, .011, [
        [0, -.076, .374], [s * .019, -.106, .373], [s * .042, -.116, .369],
        [s * .067, -.109, .364], [s * .085, -.089, .361],
      ], 10));
    } else {
      g.add(cord(cocoa, .012, [
        [-.068, -.105, .365], [-.039, -.13, .365], [0, -.14, .365], [.039, -.13, .365], [.068, -.105, .365],
      ], 10));
    }
  }
}
