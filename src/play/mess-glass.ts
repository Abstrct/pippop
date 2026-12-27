import * as T from 'three';
import { reducedMotion } from '../world/kit';

const { min, max, sin, cos, PI, random } = Math;
const tau = PI * 2;
const width=8, top=5.75, resolution=512, grid=40;
export type Mess = 'paint' | 'jam' | 'cream' | 'flour' | 'mud';
const dyes = {
  paint: ['#ae71ff','#7834fc','#4c13c3'],
  jam: ['#ffa4ea','#fe008e','#bf006b'],
  cream: ['#ffd4e4','#ff70ad','#e43071'],
  mud: ['#b16543','#85402c','#582439'],
  flour: ['#fffff6','#fff8e2','#f2d9b5'],
};
export const tint = {paint:0x824aff,jam:0xff0b82,cream:0xff7aa8,mud:0x8c492f,flour:0xfffbe2};
const sprinkles=['#ffd600','#08cac6','#ff0b4c','#fffceb','#7035ff'];

/** A thin screen in the same plane as a fingertip. The ink is a single
 * bounded sheet, updated at most once per rendered frame. Keep a coarse
 * coverage map for where to scrub without reading any pixels back. */
export function glass(root:T.Group) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = resolution;
  const g = canvas.getContext('2d')!;
  g.setTransform(resolution/width,0,0,-resolution/width,resolution*.5,top*resolution/width);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps=false;
  map.minFilter=T.LinearFilter;
  const pane = new T.Mesh(new T.PlaneGeometry(width,width),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false}));
  pane.name='mess-pane';
  pane.position.y=top-width*.5;
  pane.renderOrder=3;
  root.add(pane);

  const coverage=new Uint8Array(grid*grid);
  const px=grid/width;
  let dirty=0,last=-1;
  const cell=(x:number,y:number)=>Math.floor((x+4)*px)+grid*Math.floor((top-y)*px);
  function track(x:number,y:number,r:number,add:boolean) {
    const u=(x+4)*px, v=(top-y)*px, d=r*px;
    const right=min(grid,u+d), bottom=min(grid,v+d);
    for(let i=max(0,Math.floor(v-d));i<bottom;i++){
      for(let j=max(0,Math.floor(u-d));j<right;j++){
        if((j+.5-u)**2+(i+.5-v)**2>d*d)continue;
        const k=i*grid+j;
        if(add && !coverage[k]){coverage[k]=1; dirty++;}
        else if(!add && coverage[k]){coverage[k]=0; dirty--;}
      }
    }
    if(add)last=cell(x,y);
  }
  function spot() {
    if (!dirty) return {x:0,y:1.47};
    // Start with the newest splash. If it was wiped, return the densest
    // remaining patch, including footprints low on the drum.
    if (!coverage[last]) {
      let score=-1;
      for(let i=1;i<grid-1;i++)for(let j=1;j<grid-1;j++){
        const k=i*grid+j;
        if (!coverage[k])continue;
        const weight=coverage[k+1]+coverage[k-1]+coverage[k+grid]+coverage[k-grid]
          +coverage[k+grid-1]+coverage[k-grid-1]+coverage[k+grid+1]+coverage[k-grid+1];
        if(weight>score){score=weight;last=k;}
      }
    }
    return {x:(last%grid+.5)/px-4,y:top-(Math.floor(last/grid)+.5)/px};
  }
  const drops=Array.from({length:10},()=>({x:0,y:0,r:0,c:'',life:0,speed:0}));
  let drip=0,lag=0;
  function dot(c:string,x:number,y:number,r:number,h=r,a=0) {
    g.fillStyle=c; g.beginPath(); g.ellipse(x,y,r,h,a,0,tau); g.fill();
  }
  function paw(s:number) {
    g.rotate(s);
    for(const [x,y,r,h] of [[0,-.23,.662,.54],[-.62,.37,.231,.31],[0,.639,.256,.327],[.62,.37,.231,.31]]){
      dot('#502335',x,y-.062,r,h,-x*.49);
      dot('#8d452e',x,y,r,h,-x*.49);
      dot('#c97b4a',x-.43*r,y+.452*h,.252*r,.136*h,.63);
    }
  }
  function puff() {
    const cloud=g.createRadialGradient(0,0,0,0,0,1.29);
    cloud.addColorStop(0,'#fffff8');
    cloud.addColorStop(.42,'#fff4dcbb');
    cloud.addColorStop(1,'#fff4dc00');
    g.fillStyle=cloud;g.fillRect(-1.3,-1.3,2.6,2.6);
    for(let j=0;j<32;j++){
      const a=j*2.4,d=1.33*random();
      dot(j%2?'#fffffc':'#ffedc7cc',d*cos(a),d*sin(a),.023+random()*.056);
    }
  }
  function splat(kind:Mess,x:number,y:number,r:number,angle=0) {
    track(x,y,r*.877,true);
    g.save();
    g.translate(x,y);g.scale(r,r);
    if(kind==='mud')paw(angle);
    else if(kind==='flour')puff();
    else {
      const [light,c,shade]=dyes[kind];
      const grad=g.createRadialGradient(-.11,.271,.04,0,.079,.923);
      grad.addColorStop(0,light); grad.addColorStop(.53,c); grad.addColorStop(1,shade);
      // Rounded fingers of sticky syrup leave the centre in uneven arcs.
      g.fillStyle=grad;
      g.beginPath();
      const a0=angle+random()*1.27;
      const vertices=16;
      let firstX=0,firstY=0,prevX=0,prevY=0,startX=0,startY=0;
      for(let j=0;j<=vertices;j++){
        const a=tau*j/vertices+a0;
        const r=j%2?.457+.173*random():.821+.482*random();
        const x=j===vertices?firstX:r*cos(a),y=j===vertices?firstY:r*sin(a);
        if(!j) {firstX=x;firstY=y;}
        else {
          const u=.5*(x+prevX),v=.5*(y+prevY);
          if(j===1){startX=u;startY=v;g.moveTo(u,v);}
          else g.quadraticCurveTo(prevX,prevY,u,v);
        }
        prevX=x;prevY=y;
      }
      g.quadraticCurveTo(firstX,firstY,startX,startY);
      g.strokeStyle=shade;g.lineWidth=.047;
      g.stroke();
      g.closePath();g.fill();
      for(let i=0;i<5;i++){
        const a=i*2.36+a0, d=1.036+.27*random();
        dot(c,d*cos(a),d*sin(a),.052+random()*.062);
      }
      if(kind!=='paint'){
        for(let i=0;i<7;i++){
          const a=i*2.41+a0, d=.148+.48*random();
          dot(kind==='jam'?'#ffbd65':sprinkles[i%5],d*cos(a),d*sin(a),kind==='jam'?.039:.131,.039,1.67*i);
        }
      }
      g.lineWidth=.127;g.lineCap='round';g.strokeStyle='#ffffffce';
      g.beginPath();g.moveTo(-.472,.341);g.quadraticCurveTo(-.324,.528,-.164,.486);g.stroke();
      dot('#ffffefcc',-.541,.163,.069);
      if(!reducedMotion() && y>-1.29) {
        const b=drops[drip++%drops.length];
        b.x=x+.21*r; b.y=y-.46*r; b.r=r*(kind==='jam'?.164:.141);
        b.speed=kind==='paint'?1.34:.926;
        b.life=.68+.623*random();b.c=c;
      }
    }
    g.restore();
    map.needsUpdate=true;
  }
  function drag(kind:Mess,x:number,y:number,x1:number,y1:number) {
    g.strokeStyle=dyes[kind][1];g.lineCap='round';g.lineWidth=.413;
    g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
    track(x1,y1,.206,true);
    map.needsUpdate=true;
  }
  function clear() {
    coverage.fill(0);dirty=0;
    for (const b of drops) b.life=0;
    g.clearRect(-4,top-width,width,width);
    map.needsUpdate=true;
  }
  function wipe(x:number,y:number,x1:number,y1:number,r:number,straight=false) {
    const dx=x1-x,dy=y1-y, d=Math.hypot(dx,dy);
    const n=max(1,Math.ceil(d*3.5));
    const before=dirty;
    for(let i=0;i<=n;i++){
      const u=x+i/n*dx,v=y+i/n*dy;
      track(u,v,r*.91,false);
      for(const b of drops)if(b.life>0 && (b.x-u)**2+(b.y-v)**2<(r+b.r)**2)b.life=0;
    }
    g.globalCompositeOperation='destination-out';
    g.lineCap=straight?'square':'round';
    g.strokeStyle='#fff';g.lineWidth=2*r;
    g.beginPath();g.moveTo(x,y);g.lineTo(x1+.00001,y1);g.stroke();
    g.globalCompositeOperation='source-over';
    map.needsUpdate=true;
    return before-dirty;
  }
  return {
    splat,drag,clear,wipe,spot,
    get dirty() {return dirty;},
    hit(x:number,y:number) {return Math.abs(x)<4 && !!coverage[cell(x,y)];},
    tick(dt:number) {
      lag+=dt;
      if(lag<1/26)return;
      for(const b of drops){
        if(b.life<=0)continue;
        if(reducedMotion()){ b.life=0; continue; }
        const y=b.y;
        b.life-=lag;
        b.y-=lag*b.speed*min(1,b.life+.38);
        g.lineCap='round';g.lineWidth=b.r*1.55;
        g.strokeStyle=b.c;g.beginPath();g.moveTo(b.x,y);g.lineTo(b.x,b.y);g.stroke();
        dot(b.c,b.x,b.y,b.r,b.r*1.215);
        dot('#ffffff8a',b.x-b.r*.46,b.y,.014,b.r*.45);
        if(b.y< -1.71)b.life=0;
        map.needsUpdate=true;
      }
      lag=0;
    },
    dispose(){map.dispose();},
  };
}
