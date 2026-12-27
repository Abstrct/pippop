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

type Strip = { file:string; ids:readonly number[] };

/** One shared image, cropped in the button. Keep the familiar symbol if
 * pictures are unavailable, including for a toy newer than this client. */
function tile(id:number, size:number, strip?:Strip, after?:Promise<unknown>) {
  const fallback=()=>icon(toy(id).icon,size);
  if(!Number.isInteger(id)||id<1||id>22)return fallback();
  const frame=h('span',{class:'ic toy-portrait','aria-hidden':'true'});
  const photo=h('img',{
    alt:'',
    style:!strip
      ? {left:-((id-1)%6)*100+'%',top:-Math.floor((id-1)/6)*100+'%'}
      : {left:-strip.ids.indexOf(id)*100+'%',top:'0',width:strip.ids.length*100+'%',height:'100%'},
  });
  photo.draggable=false;
  const src=import.meta.env.BASE_URL+(strip?.file ?? 'toys.webp');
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

export function portrait(id:number, size:number) {
  return tile(id,size);
}

/** Keep the order shared with the studio. Each small picture strip can
 * load independently, without requesting the full shelf of 22 toys. */
export const trayFriends = [2,11,1] as const;
export const storyFriends = [14,15,1] as const;
const trayStrip = { file:'play/bunch.webp', ids:trayFriends };
const storyStrip = { file:'play/tales.webp', ids:storyFriends };

export function playPortraits(after?:Promise<unknown>) {
  return trayFriends.map(id=>tile(id,36,trayStrip,after));
}
export function storyPortrait(id:typeof storyFriends[number],size:number) {
  return tile(id,size,storyStrip);
}
