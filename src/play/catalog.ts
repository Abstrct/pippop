import type { PlayContext, Activity } from './types';

export const toys = [
  ['Hello again','bear','heart'], ['Peekaboo','blanket','bear'], ['Big yawn','nap','moon'], ['Tickles','feather','bear'],
  ['Follow me','eye','bear'], ['Achoo','butterfly'], ['Best friends','truck','duck'], ['Pocket','pocket'],
  ['Squish','hug','duck'], ['Wind up','windup','bear'], ['Finger paint','paint'], ['Shake','shake','mat'],
  ['Cloud strings','cloud','duck'], ['Two hands','stretch'], ['Unzip','zip'], ['Bubbles','bubble'],
  ['Red button','button'], ['Little gifts','gift','gift'], ['Underneath','bear','cog'], ['Duck world','duck','duck'],
  ['Garden friends','bug'], ['Hats','hat'], ['Toy chest','chest'], ['Moon cheese','moon','cheese'],
  ['Band','digger','music'], ['Up and down','rings'], ['Copy me','bear','music'], ['Piano','piano'],
  ['Animal noises','duck','sound'], ['Music box','music','cog'], ['Bath','tub'], ['Snow globe','snow'],
  ['Night night','sun','moon'], ['Jelly','jelly'], ['Train','choo'], ['Parade','club','music'],
  ['Sky mobile','sky','star'], ['Duck trip','boat','duck'], ['Bonk machine','bonk','bear'], ['Chain reaction','pinwheel','star'],
  ['Blocks','make'], ['Marbles','marbles'], ['Gears','cog'], ['Ice cream','icecream'],
  ['Funny faces','funny'], ['Beads','beads'], ['Grow','watering','flower'], ['Show','theatre'],
  ['Glorious mess','tub','paint'],
  ['Pippop Express','choo','paint'], ['Animal factory','funny','duck'], ['Flood','cloud','tub'],
  ['Everything machine','cog','marbles'], ['Giant behind the glass','bear','cloud'],
  ['Bear’s bedroom','moon','bear'],
];
// Clockwise around the hoop. The cub is the hanging charm, distinct from Bear.
export const mobilePets = ['fox','mouse','frog','bunny','kitten','chick','panda','cub'] as const;
const individual = ['blocks','marbles','gears','treat','face','beads','garden','stage',
  'mess','express','factory','flood','machine','giant'];
export const sets = ['bear','bubble','gift','music','choo','make'];
type Maker = (ctx: PlayContext) => Activity;
export const factories: Record<string, () => Promise<Maker>> = {
  bedroom: () => import('./bedroom').then(m => m.make),
  yawn: () => import('./big-yawn').then(m => m.make),
  red: () => import('./red-button').then(m => m.make),
  gifts: () => import('./little-gifts').then(m => m.make),
  voices: () => import('./animal-voices').then(m => m.make),
  jelly: () => import('./land-jelly').then(m => m.make),
  express: () => import('./express').then(m => m.make),
  factory: () => import('./factory').then(m => m.make),
  flood: () => import('./flood').then(m => m.make),
  machine: () => import('./machine').then(m => m.make),
  giant: () => import('./giant').then(m => m.make),
  mess: () => import('./mess').then(m => m.make),
  magic: () => import('./magic').then(m => m.make),
  bear: () => import('./bear').then(m => m.bear),
  land: () => import('./land').then(m => m.land),
  surprise: () => import('./surprise').then(m => m.surprise),
  band: () => import('./band').then(m => m.band),
  blocks: () => import('./build-blocks').then(m => m.make),
  marbles: () => import('./build-marbles').then(m => m.make),
  gears: () => import('./build-gears').then(m => m.make),
  treat: () => import('./build-treat').then(m => m.make),
  face: () => import('./build-face').then(m => m.make),
  beads: () => import('./build-beads').then(m => m.make),
  garden: () => import('./build-garden').then(m => m.make),
  stage: () => import('./build-stage').then(m => m.make),
  network: () => import('./network').then(m => m.network),
};
export function family(id: number) {
  if (id === 55) return 'bedroom';
  if (id === 3) return 'yawn';
  if (id === 17) return 'red';
  if (id === 18) return 'gifts';
  if (id === 29) return 'voices';
  if (id === 34) return 'jelly';
  if (id <= 8 || id === 22 || id === 27) return 'bear';
  if (id === 14) return 'magic';
  if (id >= 41) return individual[id-41];
  if (id >= 37) return 'network';
  if (id >= 31 || [10,12,16,20].includes(id)) return 'land';
  return id >= 25 ? 'band' : 'surprise';
}

/** Shared by the first download and the playroom, including a shelf guest. */
export function choice(param?: string) {
  const show = /^show-([1-9]|1[0-9]|2[0-2])$/.exec(param ?? '');
  if (show) return { num: 48, lead: +show[1] };
  const guest=mobilePets.findIndex(kind=>param==='mobile-'+kind);
  if (guest>=0) return { num: 37, lead: guest+1 };
  const n = Number(param);
  return { num: Number.isInteger(n) && n >= 1 && n <= toys.length ? n : 4 };
}
