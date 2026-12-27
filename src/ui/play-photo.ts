import { h } from '../core/dom';

/** Show where a room's shortcut leads, even before a child can read Play. */
export function playPhoto(id: number) {
  const photo = h('span', { class: 'play-photo', 'aria-hidden':'true' },
    h('i', { class:'play-mark' }));
  const img = h('img', { alt:'', draggable:false, onerror: () => photo.classList.add('missing') });
  img.src = import.meta.env.BASE_URL+'play/'+id+'.webp';
  photo.prepend(img);
  return photo;
}
