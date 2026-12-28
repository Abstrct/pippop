import { toys } from '../play/catalog';
import { h } from '../core/dom';
import { icon } from './icons';
import { fillPicture } from './portrait';

/** Show where a room's shortcut leads, even before a child can read Play. */
export function playPhoto(id: number) {
  const art = h('span', { class:'play-subject' });
  const img = h('img', { alt:'' });
  img.draggable = false;
  img.src = import.meta.env.BASE_URL+'play/'+id+'.webp';
  fillPicture(art,img,()=>[icon(toys[id-1][1],40)]);
  return h('span', { class:'play-photo', 'aria-hidden':'true' },art,h('i',{ class:'play-mark' }));
}
