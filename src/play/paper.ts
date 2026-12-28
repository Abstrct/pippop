// One reversible sheet in this tab. The easel holds it while it's open.
// A washed painting belongs to Duck alone until the child brings it back.
export interface Drawing { sheet:HTMLCanvasElement; colour?:number; pinned?:boolean }
interface Page extends Drawing { washed:boolean; draft?:Drawing }
let page: Page | undefined;

export function putAway(drawing: Page) {
  page = drawing;
}

export function unroll() {
  const drawing = page;
  page = undefined;
  return drawing;
}

export function scenery() {
  return page?.washed ? undefined : page?.sheet;
}

// The heart makes one small print, separate from the full-resolution roll.
// Only print on a deliberate press. No trail of pages or finger data.
const key='pippop.picture', limit=65536, width=480, height=276;
let temporary:HTMLCanvasElement|null|undefined;
function copy(source:CanvasImageSource) {
  const card=document.createElement('canvas');
  card.width=width; card.height=height;
  card.getContext('2d')!.drawImage(source,0,0,width,height);
  return card;
}

export function pinPicture(sheet?:HTMLCanvasElement) {
  const card=sheet && copy(sheet);
  try {
    if(card) {
      let jpeg=card.toDataURL('image/jpeg',.91);
      if(jpeg.length>limit)jpeg=card.toDataURL('image/jpeg',.65);
      if(jpeg.length>limit || !jpeg.startsWith('data:image/jpeg;base64,')) {
        temporary=card;
        return card;
      }
      localStorage.setItem(key,jpeg);
    } else localStorage.removeItem(key);
    temporary=undefined;
  } catch {
    // Private or full storage still allows a print in this tab.
    temporary=card ?? null;
  }
  return card;
}

type Show=(sheet:HTMLCanvasElement, colour?:number)=>void;
const noop=()=>{};

// The bedroom prefers the framed picture. The easel reads the frame
// separately so clearing the roll and unpinning stay independent.
export function pinned(show:Show, empty=noop):()=>void {
  let data:string|null=null;
  if(temporary!==undefined) {
    if(temporary)show(temporary); else empty();
    return noop;
  }
  try { data=localStorage.getItem(key); } catch { /* no print */ }
  if(!data || data.length>limit || !data.startsWith('data:image/jpeg;base64,')) {
    empty();
    return noop;
  }
  const image=new Image();
  image.decoding='async';
  image.onload=()=>{
    if(image.naturalWidth===width && image.naturalHeight===height)show(copy(image));
    else empty();
  };
  image.onerror=empty;
  image.src=data;
  return ()=>{image.onload=image.onerror=null;};
}

export function wallPicture(show:Show) {
  return pinned(show,()=>{const sheet=scenery(); if(sheet)show(sheet);});
}

// Show follows today's painting. A freshly washed stage stays clear.
export function stagePicture(show:Show) {
  if(!page)return pinned(show);
  if(!page.washed)show(page.sheet,page.colour);
  return noop;
}
