import type { Group } from 'three';
import { P } from '../world/kit';
import { at, bead, disc, orb, star } from './network-kit';
import { detail, turned } from './network-finish';

// One casting at two scales, from the captain to the bath duck.
export function sailorCap(parent: Group) {
  const hat = at(parent);
  hat.name = 'sailor-cap';
  detail(hat, 'duck-cap', p => {
    p.add(turned(P.white, [[0, .05], [.447, .05], [.548, .16], [.569, .249], [.54, .314], [.447, .356], [.27, .378], [0, .393]]));
    disc(p, P.ink, 0, .039, 0, .478, .174, .452);
    disc(p, P.sun, 0, .086, 0, .489, .027);
    orb(p, P.ink, 0, -.002, .381, .412, .048, .297).rotation.x = .116;
    orb(p, P.red, 0, .396, 0, .084, .045, .084);
    orb(p, P.ink, 0, .202, .529, .153, .153, .063);
    star(p, 0, .205, .589, .226);
    for (const s of [-1, 1]) bead(p, P.sun, .393 * s, .053, .274, .041);
  }).castShadow = true;
  return hat;
}
