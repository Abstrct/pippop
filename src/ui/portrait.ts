import { h } from '../core/dom';
import { toy } from '../lore';
import { icon } from './icons';

/** A slow connection must never leave a child choosing between blank
 * buttons. Keep the drawing on a failed request, replace it on success.
 * Only the art changes, never the control under a finger. */
export function fillPicture(slot: HTMLElement, photo: HTMLImageElement, drawings: () => Element[]) {
  slot.replaceChildren(photo);
  if (photo.complete && photo.naturalWidth) return;
  photo.hidden = true;
  slot.append(...drawings());
  photo.addEventListener('load', () => {
    if (!photo.hidden || !photo.naturalWidth) return;
    photo.hidden = false;
    // A morph may have moved this photo into a different slot.
    photo.parentElement?.replaceChildren(photo);
  }, {once:true});
}

/** One shared image, cropped in the button. Keep the familiar symbol if
 * pictures are unavailable, including for a toy newer than this client. */
export function portrait(id:number, size:number, after?:Promise<unknown>) {
  const fallback=()=>icon(toy(id).icon,size);
  if(!Number.isInteger(id)||id<1||id>22)return fallback();
  const frame=h('span',{class:'ic toy-portrait','aria-hidden':'true'});
  const photo=h('img',{
    alt:'',
    style:{left:-((id-1)%6)*100+'%',top:-Math.floor((id-1)/6)*100+'%'},
  });
  photo.draggable=false;
  const src=import.meta.env.BASE_URL+'toys.webp';
  if (after) void after.then(() => { if (frame.isConnected) photo.src=src; });
  else photo.src=src;
  fillPicture(frame,photo,()=>{
    const symbol=fallback();
    symbol.classList.remove('ic');
    symbol.setAttribute('width','100%');
    symbol.setAttribute('height','100%');
    return [symbol];
  });
  return frame;
}
