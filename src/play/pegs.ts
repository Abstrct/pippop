// Twelve columns of five bells. Show and Parade borrow only a performance
// of the child's own pattern. Neither can change the Music Box.
export const bellColours=[0xff8309,0xf9274a,0x0db87a,0x8b43ff,0x1273ee];
export const notes=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,880];
const key='pippop.music.pegs';
let temporary:number[]|undefined;

export function pattern():number[]|undefined {
  if(temporary)return temporary.slice();
  try {
    const raw=localStorage.getItem(key);
    if(!raw || raw.length>96)return;
    const value=JSON.parse(raw);
    if(Array.isArray(value) && value.length===12 && value.every(n=>Number.isInteger(n) && n>=0 && n<32))return value;
  } catch { /* Empty theatre in private browsing. */ }
}

export function setPegs(score:number[]) {
  try { localStorage.setItem(key,JSON.stringify(score));temporary=undefined; }
  catch { temporary=score.slice(); }
}
