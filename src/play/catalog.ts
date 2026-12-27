import type { PlayContext, Activity } from './types';

export const toys = [
  ['Hello again','bear','heart'], ['Peekaboo','blanket','bear'], ['Big yawn','nap','moon'], ['Tickles','feather','bear'],
  ['Follow me','eye','bear'], ['Achoo','butterfly'], ['Best friends','truck','duck'], ['Pocket','pocket'],
  ['Squish','hug','duck'], ['Wind up','key','bear'], ['Finger paint','star','flower'], ['Shake','shake','mat'],
  ['Cloud strings','cloud','duck'], ['Two hands','hug','heart'], ['Unzip','zip'], ['Bubbles','bubble'],
  ['Red button','button'], ['Little gifts','gift','gift'], ['Underneath','bear','cog'], ['Duck world','duck','duck'],
  ['Garden friends','bug'], ['Hats','hat'], ['Toy chest','wagon','star'], ['Moon cheese','moon','cheese'],
  ['Band','digger','music'], ['Up and down','rings'], ['Copy me','bear','music'], ['Piano','piano'],
  ['Animal noises','duck','sound'], ['Music box','music','cog'], ['Bath','tub'], ['Snow globe','snow'],
  ['Night night','sun','moon'], ['Jelly','jelly'], ['Train','choo'], ['Parade','club','music'],
  ['Sky mobile','sky','star'], ['Duck trip','boat','duck'], ['Bonk machine','bonk','bear'], ['Chain reaction','pinwheel','star'],
  ['Blocks','make'], ['Marbles','star','flower'], ['Gears','cog'], ['Ice cream','heart','star'],
  ['Funny faces','bear','hat'], ['Beads','rings'], ['Grow','flower'], ['Show','bear','star'],
];
const workshop = ['blocks','marbles','gears','treat','face','beads','garden','stage'];
export const sets = ['bear','bubble','gift','music','choo','make'];
type Maker = (ctx: PlayContext) => Activity;
export const factories: Record<string, () => Promise<Maker>> = {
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
  if (id <= 8 || id === 22 || id === 27) return 'bear';
  if (id >= 41) return workshop[id-41];
  if (id >= 37) return 'network';
  if (id >= 31 || [10,12,16,20].includes(id)) return 'land';
  return id >= 25 ? 'band' : 'surprise';
}
