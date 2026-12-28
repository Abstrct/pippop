/* Every symbol in the toy box: chunky filled shapes with an ink outline, drawn on a 24 grid.
 * A symbol is a list of [fill, path, optional ink weight] layers; 'none' fill is an ink line. */
import { C } from '../lore';
import { toyIcons } from './toy-icons';

export type Layer = [fill: string, d: string, weight?: number];
const I: Record<string, Layer[]> = {
  /* playroom */
  windup: [
    [C.peach,'M10 10h4v10h-4z'],[C.sun,'M12 7C9-1 1 2 2 8Q3 13 12 13Q21 13 22 8C23 2 15-1 12 7Z'],
    [C.cream,'M9 9Q5 10 6 6Q8 5 9 9M15 9Q19 10 18 6Q16 5 15 9',1],
    [C.red,'M7 21v-2q0-2 2-2h6q2 0 2 2v2z'],
  ],
  paint: [
    [C.cream,'M3 5Q3 3 5 3h14q2 0 2 2v13H3z'],
    [C.sky,'M4 9q4-1 6 1t6-1l4-3v9H4z',0],
    [C.leaf,'M4 13q5-4 10-1t6-1v5H4z',0],
    [C.sun,'M8 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4',0],
    [C.blue,'M2 15h20v5H2z'],[C.red,'M6 14a3 3 0 1 0 .01 0',1.3],
    [C.sun,'M12 14a3 3 0 1 0 .01 0',1.3],[C.sky,'M18 14a3 3 0 1 0 .01 0',1.3],
  ],
  stretch: [
    ['none','M5 11q7 5 14 0',2.5],
    [C.red,'M5 6a4 4 0 1 0 .01 0M5 9a1 1 0 1 0 .01 0',1.3],
    [C.blue,'M19 6a4 4 0 1 0 .01 0M19 9a1 1 0 1 0 .01 0',1.3],
    [C.sun,'M8 10q1-1 3 0l-1 6q-3 0-3-2z',1.2],
    [C.leaf,'M13 10q3-1 3 0l1 4q0 2-3 2z',1.2],
    [C.pink,'M12 12q3-3 3 1 0 2-3 4-3-2-3-4 0-4 3-1z',1.1],
  ],
  chest: [
    [C.red,'M2 10Q2 5 7 5h10q5 0 5 5v8q0 2-2 2H4q-2 0-2-2z'],
    [C.sun,'M5 6h2v13H5zm12 0h2v13h-2z',.8],
    ['none','M2 11h20'],[C.sun,'M9 10h6v4q-3 4-6 0z',1.2],
    [C.ink,'M12 11.5a1 1 0 1 0 .01 0',0],
  ],
  marbles: [
    [C.sky,'M2 5q0-2 2-2h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2z'],
    [C.cream,'M4 6h16v12H4z',0],['none','M2 11l9 3m11-6-6 2',1.8],
    [C.red,'M9 7a2.5 2.5 0 1 0 .01 0',1.2],[C.leaf,'M16 13a2.5 2.5 0 1 0 .01 0',1.2],
    [C.sun,'M6 15a2 2 0 1 0 .01 0',1.2],
  ],
  icecream: [
    [C.peach,'M5 10h14l-6 11q-1 2-2 0z'],['none','M8 16l6-4m-4 8 6-4m-6-4 5 4',.9],
    [C.pink,'M5 9C5 0 19 0 19 9C24 12 18 15 16 12Q15 15 12 13Q9 15 8 12C4 15 0 12 5 9Z'],
    [C.red,'M13 1a2.3 2.3 0 1 0 .01 0',1.1],
    ['none','M8 7l-1 1m4 1 1 1m3-3 1 1',1.3],
  ],
  funny: [
    [C.sun,'M12 2a10 10 0 1 0 .01 0'],[C.red,'M5 6q7-7 14 0l-4 1H5z',1.1],
    [C.blue,'M3 9h8q0 6-4 6t-4-6zm10 0h8q0 6-4 6t-4-6z',1.2],
    ['none','M11 10h2m-4 7q3 4 6 0'],[C.white,'M5 13l2-3h2l-2 3zm10 0 2-3h2l-2 3z',0],
  ],
  beads: [
    ['none','M5 12C4-3 21-1 20 10M4 14q5 10 15 2'],
    [C.leaf,'M5 6a4 4 0 1 0 .01 0'],[C.ink,'M4 9a.6 .8 0 1 0 .01 0M7 9a.6 .8 0 1 0 .01 0',0],
    [C.red,'M6 12a3 3 0 1 0 .01 0',1.1],[C.peach,'M10 16a3 3 0 1 0 .01 0',1.1],
    [C.sun,'M16 15a3 3 0 1 0 .01 0',1.1],[C.sky,'M20 11a3 3 0 1 0 .01 0',1.1],
  ],
  watering: [
    ['none','M12 11V7q0-6 5-4 2 1 1 7m0-1q8-5 3 3l-2 2',1.7],
    [C.blue,'M9 8h11v10H9v-4L2 8l2-2 5 4z'],[C.sun,'M1 8l3-4 1 1-2 4z',1.2],
    [C.white,'M14 10l.9 2.1 2.3.2-1.8 1.5.6 2.2-2-1.1-2 1.1.6-2.2-1.8-1.5 2.3-.2Z',0],
    [C.sky,'M4 13C-2 22 10 22 4 13Z',1.2],
  ],
  theatre: [
    [C.plum,'M2 5h20v15H2z'],[C.red,'M2 5h6q-1 6-4 7 3 2 3 7H2zm20 0h-6q1 6 4 7-3 2-3 7h5z',1.2],
    [C.peach,'M1 3h22v3H1zm0 15h22v3H1z',1.2],
    [C.sun,'M12 7.5l1.4 3 3 .3-2.4 2 .7 3.1-2.7-1.6-2.7 1.6.7-3.1-2.4-2 3-.3Z',.8],
  ],
  hatch: [
    [C.sun, 'M5 14C2 7 7 4 10 4L9 1Q12 1 13 4Q20 4 20 13L11 20Z'],
    [C.ink,'M7 9a1 1.5 0 1 0 2 0 1 1.5 0 1 0-2 0m8 0a1 1.5 0 1 0 2 0 1 1.5 0 1 0-2 0',0],
    [C.peach,'M10 11l2-1 2 1-2 2z',1],
    [C.white,'M3 12l4 4 3-3 4 3 3-3 4-1Q21 22 12 22T3 12z'],
    [C.pink,'M7 18a1 1 0 1 0 2 0 1 1 0 1 0-2 0m8 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0',0],
  ],
  blanket: [
    [C.plum, 'M3 6h18v13q-1.6 3-4.5 1-2.3 2-4.5 0-2.2 2-4.5 0Q5 22 3 19z'],
    [C.pink, 'M4 3h16a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4z'],
    ['none', 'M7.5 20v-4m9 4v-4'], [C.sun, 'M12 17q-7-5-3-7 2-1 3 1 1-2 3-1 4 2-3 7z'],
  ],
  feather: [
    ['#07C5AA', 'M2 2C8 2 13 4 15 8L15 10L16 9C19 12 19 16 16 18Q12 20 8 16L10 15L7 15C4 12 4 10 3 8L6 9L3 6Z',1.5],
    ['none','M6 6Q11 13 21 22',2.8], [C.sun,'M4.9 4.5Q11 12 21.5 21.3L20.2 22.5Q10 14 4.9 4.5Z',0],
  ],
  butterfly: [
    ['none', 'M12 9l-2-6m2 6 2-6'],
    [C.plum, 'M12 13C2 8 2 21 7 21q5 0 5-8 0 8 5 8c5 0 5-13-5-8z'],
    [C.pink, 'M12 12C8-1-1 4 3 11q2 4 9 2 7 2 9-2c4-7-5-12-9 1z'],
    [C.sun, 'M5 9a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0m11.2 0a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0'],
    [C.ink, 'M12 8a1.5 5 0 1 0 0 10 1.5 5 0 1 0 0-10'],
  ],
  pocket: [
    [C.blue, 'M4 5h16v12q0 2-8 5-8-3-8-5z'],
    [C.sky, 'M3 4h18v4H3z'], [C.red, 'M12 18q-7-5-3-7 2-1 3 1 1-2 3-1 4 2-3 7z'],
  ],
  flower: [
    [C.pink, 'M9 7a3 3 0 1 1 6 0c5-4 9 3 3 5 6 2 2 9-3 5a3 3 0 1 1-6 0c-5 4-9-3-3-5-6-2-2-9 3-5z'],
    [C.sun, 'M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
  ],
  zip: [
    [C.blue, 'M2 4h4l6 9v8H2z'], [C.red, 'M22 4h-4l-6 9v8h10z'],
    ['none', 'M6 7l2-1m0 4 2-1m8-2-2-1m0 4-2-1'],
    [C.sun, 'M10 12h4l1 6a3 3 0 0 1-6 0z'], ['none', 'M12 17v1'],
  ],
  button: [
    [C.blue, 'M2 15a10 5 0 1 0 20 0 10 5 0 1 0-20 0'],
    [C.red, 'M5 8c0-5 14-5 14 0v5c0 5-14 5-14 0z'], ['none', 'M5 8c0 5 14 5 14 0'],
  ],
  cog: [
    [C.sun, 'M10 2h4l.5 3 2 1 3-1.5 2 3.5-2.5 2v4l2.5 2-2 3.5-3-1.5-2 1-.5 3h-4l-.5-3-2-1-3 1.5-2-3.5L5 14v-4L2.5 8l2-3.5 3 1.5 2-1z'],
    [C.cream, 'M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
  ],
  bug: [
    ['none', 'M10 5 8 2m6 3 2-3M2 10l3 1m-3 4h3m-2 5 3-2m16-8-3 1m3 4h-3m2 5-3-2'],
    [C.ink, 'M7 10a5 5 0 0 1 10 0z'],
    [C.red, 'M4 14a8 7.5 0 1 0 16 0 8 7.5 0 1 0-16 0'],
    ['none', 'M12 7v14M8 12v1m8-1v1m-8 3v1m8-1v1'],
  ],
  hat: [
    [C.blue, 'M5 16l1-9c1-5 11-5 12 0l1 9z'],
    [C.sun, 'M5.5 11h13l.5 5H5z'],
    [C.blue, 'M4 15h16a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4'],
  ],
  cheese: [
    [C.sun, 'M2 12l16-9q4 3 4 9z'], [C.peach, 'M2 12h20v8H2z'],
    [C.cream, 'M14 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M6 16a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0m9 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
  ],
  music: [
    [C.pink, 'M8 16V5l12-3v12a3.5 3 0 1 1-2-2.7V7l-8 2v8a3.5 3 0 1 1-2-2.7z'],
  ],
  rings: [
    [C.sun, 'M10 8V4a2 2 0 0 1 4 0v4z'],
    [C.red, 'M9 6h6a2.5 2.5 0 1 1 0 5H9a2.5 2.5 0 1 1 0-5z'],
    [C.leaf, 'M7 11h10a2.5 2.5 0 1 1 0 5H7a2.5 2.5 0 1 1 0-5z'],
    [C.blue, 'M5 16h14a2.5 2.5 0 1 1 0 5H5a2.5 2.5 0 1 1 0-5z'],
  ],
  piano: [
    [C.red, 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2z'],
    [C.cream, 'M2 8h20v10q0 2-2 2H4q-2 0-2-2z'],
    ['none', 'M7 8v12m5-12v12m5-12v12'],
    [C.ink, 'M6 8h2v6H6zm10 0h2v6h-2z'],
  ],
  snow: [
    [C.sky, 'M4 11a8 8 0 1 0 16 0 8 8 0 1 0-16 0'],
    [C.cream, 'M6 16q2-3 6-3t6 3l-1 2H7zM12 6l1.2 2.8L16 10l-2.8 1.2L12 14l-1.2-2.8L8 10l2.8-1.2z'],
    [C.red, 'M6 17h12l2 4H4z'],
  ],
  jelly: [
    [C.cream, 'M2 18a10 3 0 1 0 20 0 10 3 0 1 0-20 0'],
    [C.pink, 'M4 15l2-8q1-3 6-3t6 3l2 8q1 4-5 2-3 2-6 0-6 2-5-2z'],
    ['none', 'M9 9v1m6-1v1m-5 3q2 2 4 0'],
  ],
  /* stuff */
  star: [[C.sun, 'M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z']],
  rock: [['#C9B38F', 'M4 18c-2-4 1-9 5-9 2-3 7-3 9 0 3 1 5 6 2 9z'], ['none', 'M9 13l2 1M14 12l1 2']],
  juice: [[C.peach, 'M7 8h10v13H7z'], ['none', 'M12 8V3h4M9 13h6']],
  wind: [[C.sky, 'M12 11C9 3 4 5 4 8s4 3 8 3c4 0 8 0 8-3s-5-5-8 3z'], ['none', 'M12 11v10M9 18h6']],
  fort: [[C.red, 'M2 20L12 4l10 16z'], [C.cream, 'M9 20l3-6 3 6z']],
  tick: [[C.white, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M12 7v5l3 2']],
  heart: [[C.red, 'M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13z']],
  heart0: [['#F4C7CE', 'M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13z']],
  key: [[C.sun, 'M8 4a5 5 0 1 0 0 10 5 5 0 1 0 0-10z'], ['none', 'M12 11l9 9M17 16l2-2M19 18l2-2'], [C.cream, 'M8 7a2 2 0 1 0 0 4 2 2 0 1 0 0-4z']],
  /* things */
  kid: [[C.peach, 'M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8z'], [C.blue, 'M5 21c0-5 3-8 7-8s7 3 7 8z']],
  club: [[C.red, 'M5 4h12l-3 4 3 4H5z'], ['none', 'M5 21V3']],
  mat: [[C.leaf, 'M2 13c0-3 4.5-5 10-5s10 2 10 5-4.5 5-10 5S2 16 2 13z'], [C.red, 'M2 13c0 3 4.5 5 10 5s10-2 10-5v2c0 3-4.5 5-10 5S2 18 2 15z']],
  wagon: [[C.red, 'M3 9h16l-2 7H5z'], ['none', 'M19 9l3-4'], [C.sun, 'M5 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0']],
  'wagon-home': [[C.blue, 'M15 11V9q0-2-2-2h-2v3L5 5l6-4v3h2q5 0 5 5v2z'], [C.red, 'M5 11h17l-2 6H7z'], ['none', 'M5 11L2 7'], [C.white, 'M7 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0']],
  fridge: [[C.white, 'M6 2h12v20H6z'], ['none', 'M6 9h12M9 5v2M9 12v3']],
  cup: [[C.sky, 'M6 8h12l-2 13H8z'], ['none', 'M12 8V3h4']],
  moon: [[C.sun, 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z']],
  cloud: [[C.white, 'M6 18a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.5 4.5 0 0 1 1 9z']],
  grass: [[C.leaf, 'M3 20c1-5 2-8 4-10 0 4 1 6 2 8 1-5 3-10 6-13-1 6 0 10 1 13 1-3 3-5 5-6-1 3-2 6-2 8z']],
  tub: [[C.blue, 'M2 11h20l-2 8H4z'], ['none', 'M5 21l1-2M19 21l-1-2'], [C.white, 'M7 9a1.5 1.5 0 1 0 0.1 0M12 7a2 2 0 1 0 0.1 0M17 9a1.5 1.5 0 1 0 0.1 0']],
  sky: [[C.sky, 'M12 2v5M6 7h12'], ['none', 'M6 7v4M18 7v4M12 7v9'], [C.red, 'M4 14a2 2 0 1 0 4 0 2 2 0 1 0-4 0'], [C.sun, 'M16 14a2 2 0 1 0 4 0 2 2 0 1 0-4 0'], [C.leaf, 'M10 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0']],
  book: [[C.plum, 'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z'], ['none', 'M12 6v14']],
  shake: [[C.pink, 'M9 3a5 5 0 1 0 0 10 5 5 0 1 0 0-10z'], ['none', 'M12 12l8 8M4 2l-2 2M15 1l1 2M2 13l2-1']],
  words: [[C.sun, 'M3 5h18v14H3z'], ['none', 'M6 9h5M13 9h5M6 13h3M11 13h7M6 16h8']],
  dice: [[C.white, 'M4 4h16v16H4z'], [C.ink, 'M8 7a1 1 0 1 0 0.1 0M16 7a1 1 0 1 0 0.1 0M12 11a1 1 0 1 0 0.1 0M8 16a1 1 0 1 0 0.1 0M16 16a1 1 0 1 0 0.1 0']],
  gift: [[C.red, 'M3 10h18v11H3z'], [C.sun, 'M2 7h20v4H2zM11 7h2v14h-2z'], ['none', 'M12 7C10 2 5 3 7 6M12 7c2-5 7-4 5-1']],
  lock: [[C.sun, 'M5 11h14v10H5z'], ['none', 'M8 11V7a4 4 0 0 1 8 0v4M12 15v2']],
  eye: [[C.white, 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z'], [C.blue, 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z']],
  sound: [[C.sun, 'M4 9h4l5-4v14l-5-4H4z'], ['none', 'M16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14']],
  mute: [[C.white, 'M4 9h4l5-4v14l-5-4H4z'], ['none', 'M16 9l5 6M21 9l-5 6']],
  close: [[C.white, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M8.5 8.5l7 7M15.5 8.5l-7 7']],
  back: [[C.white, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M14 7l-5 5 5 5']],
  go: [[C.leaf, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M10 7l5 5-5 5']],
  plus: [[C.leaf, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M12 7v10M7 12h10']],
  minus: [[C.peach, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M7 12h10']],
  check: [[C.leaf, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M7.5 12.5l3 3 6-7']],
  no: [[C.red, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M8.5 8.5l7 7M15.5 8.5l-7 7']],
  oops: [[C.sun, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], ['none', 'M8 15c2-2 6-2 8 0M9 9.5v.5M15 9.5v.5']],
  slow: [[C.leaf, 'M3 17c0-5 4-8 8-8s8 3 8 6v2z'], ['none', 'M19 15c1 0 2-1 2-3M7 17v2M15 17v2'], [C.sun, 'M8 12a3 3 0 0 1 6 0z']],
  far: [[C.sky, 'M3 12h12'], ['none', 'M3 12h4M10 12h3M16 8l5 4-5 4']],
  gone: [[C.white, 'M5 8a3 3 0 0 1 5-2 4 4 0 0 1 7 1 3 3 0 0 1 1 6H6a3 3 0 0 1-1-5z'], ['none', 'M8 17l-1 3M12 17v4M16 17l1 3']],
  empty: [[C.cream, 'M4 8h16l-2 12H6z'], ['none', 'M3 8h18']],
  full: [[C.peach, 'M4 8h16l-2 12H6z'], [C.red, 'M7 8a5 5 0 0 1 10 0z']],
  away: [[C.sky, 'M3 12h12'], ['none', 'M3 12h4M10 12h3M16 8l5 4-5 4']],
  sparkle: [[C.sun, 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z']],
  /* do */
  make: [[C.red, 'M4 14h7v7H4z'], [C.blue, 'M13 14h7v7h-7z'], [C.sun, 'M8.5 6h7v7h-7z']],
  dig: [[C.sun, 'M14 3l7 7-3 3-7-7z'], ['none', 'M12 9l-8 8 3 3 8-8']],
  pop: [[C.sun, 'M12 2l2 6 6-2-3 5 5 3-6 1 1 6-5-4-5 4 1-6-6-1 5-3-3-5 6 2z']],
  bonk: [[C.red, 'M11 5l8 8 2-2-8-8z'], ['none', 'M4 20l9-9M9 7l8 8']],
  roll: [[C.blue, 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z'], [C.sun, 'M12 3v18M3 12h18']],
  home: [[C.sun, 'M3 11l9-8 9 8v10H3z'], [C.red, 'M9 21v-6h6v6z']],
  grab: [[C.peach, 'M6 12V6a1.5 1.5 0 0 1 3 0v5V4a1.5 1.5 0 0 1 3 0v7V5a1.5 1.5 0 0 1 3 0v7V8a1.5 1.5 0 0 1 3 0v6c0 4-3 7-7 7s-6-2-8-5l-2-3a1.5 1.5 0 0 1 3-1z']],
  hide: [[C.plum, 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z'], ['none', 'M4 4l16 16']],
  peek: [[C.white, 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z'], [C.plum, 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z']],
  nap: [[C.blue, 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z'], ['none', 'M15 3h4l-4 4h4']],
  wake: [[C.sun, 'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10z'], ['none', 'M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2']],
  hug: [[C.pink, 'M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13z'], ['none', 'M6 11c2 3 4 4 6 4s4-1 6-4']],
  free: [[C.white, 'M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13z'], ['none', 'M12 6l-2 5 3 2-2 5']],
  hop: [[C.leaf, 'M12 3l6 7h-4v6h-4v-6H6z'], ['none', 'M5 21h14']],
  feed: [[C.peach, 'M4 12h16a8 8 0 0 1-16 0z'], [C.sun, 'M9 9l1.2-2.5L13 6l-2 2 .5 2.8L9 9.6 6.5 11 7 8.2 5 6l2.8.5z']],
  toss: [[C.leaf, 'M5 7h14l-1.5 14h-11z'], ['none', 'M3 7h18M9 4h6M10 11v6M14 11v6']],
  find: [[C.sky, 'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14z'], ['none', 'M15 15l6 6'], [C.leaf, 'M6 11c0-2 2-3 4-3s4 1 4 3-2 2-4 2-4 0-4-2z']],
  take: [[C.sun, 'M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z'], ['none', 'M12 22v-6M9 19l3 3 3-3']],
  fill: [[C.white, 'M6 2h12v20H6z'], [C.sun, 'M12 10l1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.4-2.5 1.4.5-2.8-2-2 2.8-.4z']],
  ...toyIcons,
};

const NS = 'http://www.w3.org/2000/svg';
export function icon(name: string, size = 24, label?: string): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', String(size)); svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.classList.add('ic');
  if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); } else svg.setAttribute('aria-hidden', 'true');
  for (const [fill, d, weight = 1.5] of I[name] || I.oops) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', fill === 'none' ? 'none' : fill);
    p.setAttribute('stroke', C.ink); p.setAttribute('stroke-width', String(weight));
    p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('stroke-linecap', 'round');
    svg.append(p);
  }
  return svg;
}
export const hasIcon = (n: string) => n in I;
/** An icon as an SVG string (for canvas textures in the 3D world). */
export function iconSvg(name: string, size = 128): string {
  const paths = (I[name] || I.oops).map(([fill, d, weight = 1.5]) => `<path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${weight}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  return `<svg xmlns="${NS}" width="${size}" height="${size}" viewBox="0 0 24 24">${paths}</svg>`;
}
