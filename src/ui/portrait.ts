import { h } from '../core/dom';
import { toy } from '../lore';
import { icon } from './icons';

/** One shared image, cropped in the button. Keep the familiar symbol if
 * pictures are unavailable, including for a toy newer than this client. */
export function portrait(id:number, size:number) {
  const fallback=()=>icon(toy(id).icon,size);
  if(!Number.isInteger(id)||id<1||id>22)return fallback();
  const frame=h('span',{class:'ic toy-portrait','aria-hidden':'true'});
  const photo=h('img',{
    alt:'',onerror:()=>frame.replaceWith(fallback()),
    style:{left:-((id-1)%6)*100+'%',top:-Math.floor((id-1)/6)*100+'%'},
  });
  photo.draggable=false;
  photo.src=import.meta.env.BASE_URL+'toys.webp';
  frame.append(photo);
  return frame;
}
