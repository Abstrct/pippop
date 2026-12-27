import * as T from 'three';
import type { Point } from './types';

/** Only the condensation lives on the glass. An eraser stroke connects
 * the actual samples even on phones which deliver very few move events. */
export function mist(root:T.Group) {
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=288;
  const g=canvas.getContext('2d')!;
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const film=new T.Mesh(new T.PlaneGeometry(8,6),
    new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false}));
  film.position.y=2.93;
  film.renderOrder=5;film.visible=false;film.name='breath';
  root.add(film);
  const {sin,cos,PI,hypot}=Math;
  g.setTransform(48,0,0,-48,192,5.93*48);
  const marks:number[][]=[];
  for(let row=0;row<6;row++)for(let i=0;i<8;i++){
    const x=(i-3.5)*.72,y=1.59+row*.527;
    if(hypot(x,(y-2.93)*1.23)<2.54)marks.push([x,y]);
  }
  const rubbed=new Uint8Array(marks.length);
  let life=0, left=0;
  function blow() {
    rubbed.fill(0);
    left=marks.length;
    life=9; film.visible=true;
    g.clearRect(-4,-.07,8,6);
    g.save();g.translate(0,2.93);g.scale(1,.791);
    // Soft edges and a ring of tiny beads like breath on a cool window.
    const tint=g.createRadialGradient(0,0,.391,0,0,3.42);
    tint.addColorStop(0,'#f9fffffa');
    tint.addColorStop(.52,'#e2f7fff0');
    tint.addColorStop(.72,'#d4f7ffe2');
    tint.addColorStop(1,'#ddffff00');
    g.fillStyle=tint;g.fillRect(-3.5,-3.5,7,7);
    for(let i=0;i<106;i++){
      const a=i*2.397, r=1.56+1.47*((i*29%106)/106), x=r*cos(a), y=r*sin(a);
      g.fillStyle='#82bed64a';g.beginPath();
      g.ellipse(x,y,.023+.043*(i%3),.088,0,0,2*PI);g.fill();
      g.fillStyle='#ffffffed';g.beginPath();g.arc(x-.016,y+.031,.028,0,2*PI);g.fill();
    }
    g.restore();
    tex.needsUpdate=true;
  }
  function wipe(a:Point,b:Point) {
    if(!film.visible)return;
    g.globalCompositeOperation='destination-out';g.lineCap='round';
    g.lineWidth=1.49;g.strokeStyle='#fff';
    g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x+.0001,b.y);g.stroke();
    g.globalCompositeOperation='source-over';
    tex.needsUpdate=true;
    const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
    for(let i=0;i<marks.length;i++){
      if(rubbed[i])continue;
      const x=marks[i][0]-a.x,y=marks[i][1]-a.y;
      const k=len?T.MathUtils.clamp((x*dx+y*dy)/len,0,1):0;
      if(hypot(x-k*dx,y-k*dy)<.85){rubbed[i]=1;left--}
    }
    if(left<=marks.length*.34)life=Math.min(life,.42);
  }
  function tick(dt:number) {
    if(!film.visible)return;
    life-=dt;
    film.material.opacity=T.MathUtils.clamp(life*1.6,0,1);
    if(life<=0)film.visible=false;
  }
  return {
    blow,wipe,tick,clear(){film.visible=false;life=0},
    get visible(){return film.visible},
    hint(){
      const [x,y]=marks[rubbed.indexOf(0)]??[0,3];
      return [{x:Math.max(-3.03,x-1),y},{x:Math.min(3.03,x+2.7),y}];
    },
    dispose(){tex.dispose()},
  };
}
