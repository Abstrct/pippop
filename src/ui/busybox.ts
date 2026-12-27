/* A toy to play with while waiting. The door reveals the next toy to finish.
 * Every twirl briefly speeds up the work. A little star shines while it does. */
import { pow, type PowTask } from '../pow/pow';
import { empire } from '../game/empire';
import { audio } from '../core/audio';
import { icon, iconSvg } from './icons';
import { toy } from '../lore';
import './busybox.css';

const NS = 'http://www.w3.org/2000/svg';
const ink = '#1D2A5C';
const ROOMS = new Set(['mat', 'toys', 'sky', 'fridge', 'bonk']);   // the Bonk room: a grab's hashing runs there

function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...kids: SVGElement[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...kids);
  return el;
}
const svgUri = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

export function mountBusyBox() {
  // No board on a quiet visit. Even when the flower appears it doesn't
  // build the toy until the first tap.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let tab: HTMLButtonElement | undefined;
  let board: ReturnType<typeof buildBoard> | undefined;
  let last = new Set<string>();

  function paint() {
    const p = empire.commander;
    const tasks = p && ROOMS.has(document.body.dataset.room || '')
      ? pow.active.filter(t => t.playerId === p.playerId && t.account >= 0 && t.status !== 'failed') : [];
    if (!tasks.length) {
      tab?.remove();
      board?.close();
      last.clear();
      return;
    }

    if (!tab) {
      const button = tab = flowerButton();
      button.addEventListener('click', () => {
        board ??= buildBoard(button, still);
        board.open();
        paint();
        audio.chime('open');
      });
    }
    if (!tab.isConnected) document.querySelector('#hud .busy')?.prepend(tab);
    if (!still.matches && tasks.some(t => !last.has(t.id))) {
      tab.animate([
        { rotate: '0deg' }, { rotate: '-13deg', scale: '1.09' },
        { rotate: '11deg' }, { rotate: '-6deg' }, { rotate: '0deg', scale: '1' },
      ], { duration: 570, easing: 'ease-out' });
    }
    last = new Set(tasks.map(t => t.id));

    const soon = tasks.map(t => ({ t, e: pow.eta(t) })).reduce((a,b) => a.e.secs <= b.e.secs ? a : b);
    tab.classList.toggle('fast',pow.boosting);
    tab.style.setProperty('--f', String(soon.e.frac));
    const count = tasks.length > 1 ? String(tasks.length) : '';
    if (tab.dataset.n !== count) tab.dataset.n = count;
    board?.paint(soon.t, soon.e.frac);
  }
  const route = new MutationObserver(() => { board?.close(); paint(); });
  route.observe(document.body, { attributes:true, attributeFilter:['data-room'] });
  pow.onChange(paint);
  empire.onChange(paint);
}

function flowerButton() {
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.className = 'busytab';
  tab.setAttribute('aria-haspopup','dialog');
  tab.setAttribute('aria-expanded','false');
  tab.setAttribute('aria-label','Busy');
  // Turn the petals around a smiling hub that stays right-side up.
  const mini = s('svg', { viewBox:'-40 -40 80 80', width:40, height:40, class:'busy-flower', 'aria-hidden':'true' });
  const petals = s('g',{class:'petals'});
  ['#ff3153','#ffd11c','#1895ff','#13cc92','#ff8c23','#a55beb'].forEach((fill, i) =>
    petals.append(s('g',{transform:'rotate('+i*60+')'},
      s('ellipse',{cy:-21,rx:12,ry:18,fill,stroke:ink,'stroke-width':2}),
      s('path',{d:'M-7 -28 q2 -6 7 -6',stroke:'#fff9','stroke-width':4,'stroke-linecap':'round',fill:'none'}))));
  mini.append(petals,
    s('circle',{r:14,fill:'#fff8e7',stroke:ink,'stroke-width':2}),
    s('circle',{cx:-5,cy:-3,r:2.5,fill:ink}), s('circle',{cx:5,cy:-3,r:2.5,fill:ink}),
    s('path',{d:'M-5 3 q5 6 10 0',stroke:ink,'stroke-width':2.6,fill:'none','stroke-linecap':'round'}));
  tab.append(mini);
  return tab;
}

function buildBoard(tab: HTMLButtonElement, still: MediaQueryList) {
  const box = document.createElement('dialog');
  box.className = 'busybox'; box.id = 'busy-board';
  box.setAttribute('aria-label','Busy');
  tab.setAttribute('aria-controls',box.id);
  const shut = document.createElement('button');
  shut.type = 'button'; shut.className = 'round busy-x'; shut.setAttribute('aria-label', 'Close'); shut.append(icon('close', 26));
  const spark = document.createElement('span'); spark.className = 'busy-spark'; spark.append(icon('sparkle', 30));
  document.body.append(box);

  // The same controls move to a wider case when a phone is turned,
  // without disturbing any springs or beads.
  const svg = s('svg', { class: 'busy-board' });
  const defs = s('defs');
  defs.append(s('clipPath', { id: 'bb-win' }, s('rect', { x: 22, y: 22, width: 116, height: 116, rx: 22 })));
  function gloss(name: string, top: string, mid: string, base: string, round = false) {
    const stops = [top,mid,base].map((c,i) => s('stop', {offset:[0,.55,1][i], 'stop-color':c}));
    defs.append(round
      ? s('radialGradient', {id:name, cx:'.37', cy:'.23', r:'.8'}, ...stops)
      : s('linearGradient', {id:name, x1:0, y1:0, x2:0, y2:1}, ...stops));
    return 'url(#'+name+')';
  }
  const shell = gloss('bb-shell','#ff8586','#ff3052','#bd0948');
  const paper = gloss('bb-paper','#fff7d7','#fffdf4','#ffedac');
  const sky = gloss('bb-sky','#78d3ff','#d5f6ff','#fff');
  const flipTop = gloss('bb-lever','#fff','#fffaf2','#e3ebff');
  const gold = gloss('bb-sun','#fff078','#ffcc20','#ff9816');
  const colors = [
    gloss('bb-berry','#ff9685','#ff3952','#cd013d',true),
    gloss('bb-gold','#fff599','#ffd71b','#ff9c02',true),
    gloss('bb-sea','#86ecff','#169ef9','#1255cc',true),
    gloss('bb-leaf','#acf979','#19d790','#009c71',true),
    gloss('bb-mango','#ffd287','#ff971b','#ed501a',true),
    gloss('bb-plum','#ecb2ff','#a860f9','#7232c6',true),
  ];
  const lip = s('rect', { x:3, y:9, rx:36, fill:'#b01643' });
  const rim = s('rect', { x:3, y:2, rx:36, fill:shell, stroke:'#fff', 'stroke-width':3 });
  const face = s('rect', { x:12, y:12, rx:27, fill:paper, stroke:'#d91548', 'stroke-width':2 });
  svg.append(defs, lip, rim, face);
  const line = (d:string, color:string, size:number) => s('path',{ d, fill:'none', stroke:color, 'stroke-width':size, 'stroke-linecap':'round' });
  const grip = (name:string) => s('g',{ class:'bb-grab', role:'button', tabindex:0, 'aria-label':name });
  const hit = (x:number,y:number,width:number,height:number) => s('rect',{ x,y,width,height, fill:'transparent' });

  // Peekaboo door. The whole window opens or closes with a tap.
  const windowAt = s('g');
  const win = grip('Peekaboo');
  const ringBg = s('circle', { cx:80, cy:73, r:41, fill:'#fff', stroke:'#8ec9f2', 'stroke-width':8 });
  const ringSize = 2*Math.PI*41;
  const ring = s('circle', { cx:80, cy:73, r:41, fill:'none', stroke:'#00c884', 'stroke-width':8,
    'stroke-linecap':'round', transform:'rotate(-90 80 73)', 'stroke-dasharray':ringSize });
  const toyImg = s('image', { x:49, y:42, width:62, height:62 });
  const wait = s('text', { x:80, y:132, 'text-anchor':'middle', 'font-size':15, 'font-weight':700, fill:ink });
  const door = s('g', {},
    s('rect',{ x:22,y:22,width:116,height:116,rx:22,fill:'#fc8220' }),
    s('rect',{ x:22,y:22,width:116,height:109,rx:22,fill:gold }),
    line('M30 50 Q30 31 49 31 H76','#fff8b2',5),
    line('M46 70 q7 -12 15 0 M90 70 q8 -12 15 0',ink,5),
    line('M60 91 q15 18 31 0',ink,4),
    ...[50,100].map(cx=>s('ellipse',{cx, cy:83,rx:8,ry:5,fill:'#ff8b68'})),
    s('circle',{cx:123,cy:82,r:11,fill:'#f2910a'}),
    s('circle',{cx:122,cy:79,r:10,fill:colors[0]}),
    s('ellipse',{cx:119,cy:75,rx:3.3,ry:1.9,fill:'#fff8ed'}));
  // Keep focus and touch bounds independent of the sliding panel.
  win.append(hit(16,16,128,127));
  windowAt.append(s('rect',{x:22,y:22,width:116,height:116,rx:22,fill:sky}),ringBg,ring,toyImg,wait,
    s('g',{'clip-path':'url(#bb-win)'},door),
    s('rect',{x:22,y:22,width:116,height:116,rx:22,fill:'none',stroke:'#1464c4','stroke-width':6}),
    win);
  svg.append(windowAt);

  // A pinwheel with one brass pin through the centre.
  const flowerAt = s('g');
  const spinner = grip('Spin flower');
  const flower = s('g');
  colors.forEach((c,i) => flower.append(s('g',{transform:'rotate('+i*60+')'},
    s('ellipse',{cx:0,cy:-27,rx:17,ry:27,fill:'#b04b48'}),
    s('ellipse',{cx:0,cy:-31,rx:17,ry:27,fill:c}),
    line('M-10 -44 Q-7 -52 1 -52','#ffffffb3',4))));
  flower.append(s('circle',{cy:3,r:20,fill:'#ae532d'}),
    s('circle',{r:20,fill:flipTop,stroke:'#ffbf09','stroke-width':3}),
    s('circle',{cx:-6,cy:-4,r:2.7,fill:ink}),s('circle',{cx:6,cy:-4,r:2.7,fill:ink}),
    line('M-6 4 q6 7 12 0',ink,3));
  spinner.append(s('circle',{r:64,fill:'transparent'}));
  flowerAt.append(s('circle',{r:62,fill:'#f9de99'}),s('circle',{r:59,fill:'#fff8cf'}),flower,spinner);
  svg.append(flowerAt);

  // The beads glide on a wire. Its samples also let a child push a
  // whole row of beads by touching any empty stretch of the track.
  const rail = s('g');
  const path='M34 190 C 75 138, 108 236, 150 192 C 185 158, 218 160, 266 190';
  const wire = line(path,ink,8);
  rail.append(line(path,'#f4cf8b',12),wire,line(path,'#91bde5',2),
    ...[34,266].map(cx=>s('circle',{cx,cy:190,r:10,fill:colors[2]})),hit(15,146,270,80));
  const beads = [0,1,3,5].map((c,i)=>{
    const bead=s('g',{class:'bb-grab',role:'slider',tabindex:0,'aria-label':'Bead '+(i+1)},
      s('circle',{r:17,cy:3,fill:'#bf8b5b'}),
      s('circle',{r:17,fill:colors[c]}),
      s('ellipse',{cx:-5,cy:-8,rx:5.2,ry:3.3,fill:'#ffffffe0', transform:'rotate(-22)'}),
      s('circle',{r:25,fill:'transparent'}));
    rail.append(bead); return bead;
  });
  svg.append(rail);

  // Three switches in one moulded bank and a six-position colour dial.
  const switchBank = s('g');
  const lamps: SVGCircleElement[] = [], levers: SVGGElement[] = [];
  const on = [false,false,false];
  const crossing = new Map<number,number>();
  ['Red','Yellow','Blue'].forEach((name,i)=>{
    const x=49+i*53;
    const lamp = s('circle',{ cx:x,cy:248,r:13,fill:'#d6e0f4',stroke:'#fff','stroke-width':3 });
    const lever = s('g',{},
      s('rect',{x:x-14,y:270,width:28,height:24,rx:9,fill:'#8ba5cd'}),
      s('rect',{x:x-14,y:268,width:28,height:21,rx:9,fill:flipTop}),
      s('rect',{x:x-8,y:275,width:16,height:6,rx:3,fill:colors[i]}));
    const sw = s('g',{class:'bb-grab',tabindex:0,role:'switch','aria-checked':'false','aria-label':name+' light'},
      s('circle',{cx:x,cy:249,r:16,fill:'#d29c61'}),lamp,
      s('ellipse',{cx:x-4,cy:242,rx:5,ry:2.6,fill:'#ffffffbf'}),
      s('rect',{x:x-20,y:265,width:40,height:50,rx:14,fill:'#d2925b'}),
      s('rect',{x:x-19,y:263,width:38,height:49,rx:14,fill:ink}),lever,
      hit(x-26,226,52,90));
    sw.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();
      sw.setPointerCapture(e.pointerId);
      crossing.set(e.pointerId,i);
      flip(i);
    });
    sw.addEventListener('pointermove',e=>{
      if(!crossing.has(e.pointerId))return;
      const p=pt(e,switchBank), next=Math.round((p.x-49)/53);
      const last=crossing.get(e.pointerId)!;
      if(p.y<226 || p.y>316 || next<0 || next>2 || next===last)return;
      crossing.set(e.pointerId,next);
      // Even a fast sweep over both end switches catches the middle one.
      if(Math.abs(next-last)===2)flip(1);
      flip(next);
    });
    sw.addEventListener('lostpointercapture',e=>crossing.delete(e.pointerId));
    activate(sw,()=>flip(i));
    lamps.push(lamp); levers.push(lever);
    switchBank.append(sw);
  });
  const knob = s('g',{class:'bb-grab',tabindex:0, role:'slider','aria-label':'Knob','aria-valuemin':0,'aria-valuemax':5,'aria-valuenow':0});
  knob.append(s('circle',{r:45,fill:'#ffd485'}),s('circle',{r:41,fill:'#fff8dc'}));
  colors.forEach((c,i)=>knob.append(s('circle',{cx:0,cy:-39,r:5,fill:c,transform:'rotate('+i*60+')'})));
  const dial = s('g',{},s('rect',{ x:-5,y:-29,width:10,height:25,rx:5,fill:'#fff' }));
  knob.append(s('circle',{r:29,cy:3,fill:'#d45814'}),s('circle',{r:29,fill:colors[4]}),dial,
    s('circle',{r:47,fill:'transparent'}));
  const knobAt = s('g',{ transform:'translate(240 270)' },knob);
  switchBank.append(knobAt);
  svg.append(switchBank);
  box.append(svg,shut,spark);

  const wide=matchMedia('(min-width: 460px) and (max-height: 480px) and (orientation: landscape)');
  function layout() {
    const [w,h]=wide.matches?[452,294]:[300,330];
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    for (const panel of [lip,rim,face]) {
      const edge=panel===face?24:6;
      panel.setAttribute('width', String(w-edge));
      panel.setAttribute('height', String(h-edge-6));
    }
    windowAt.setAttribute('transform',wide.matches?'translate(8 -2)':'translate(0 0)');
    flowerAt.setAttribute('transform',wide.matches?'translate(88 216)':'translate(220 80)');
    rail.setAttribute('transform',wide.matches?'translate(148 -99)':'translate(0 0)');
    switchBank.setAttribute('transform',wide.matches?'translate(148 -67)':'translate(0 0)');
  }

  // Convert to the mount's coordinates. Only the moving part turns.
  const pt = (e: PointerEvent, mount: SVGGraphicsElement) => {
    const m = mount.getScreenCTM();
    return m ? new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()) : new DOMPoint();
  };
  let lastHelp = -1000;
  const stars = new Set<HTMLElement>();
  function help(e?: { clientX: number; clientY: number }) {
    pow.boost();
    paintSpark();
    const now = performance.now();
    if (!e || still.matches || now-lastHelp < 180) return;
    lastHelp = now;
    const r = win.getBoundingClientRect(), dx = r.x+r.width/2-e.clientX, dy = r.y+r.height/2-e.clientY;
    const star = document.createElement('span');
    star.className = 'busy-star';
    star.append(icon('star',26));
    const origin=box.getBoundingClientRect();
    star.style.left = e.clientX-origin.left+'px';
    star.style.top = e.clientY-origin.top+'px';
    box.append(star);
    stars.add(star);
    const fly=star.animate([
      {transform:'translate(-50%,-50%)',opacity:1},
      {transform:'translate('+dx+'px,'+dy+'px) rotate(120deg) scale(.38)',opacity:.2}
    ],{duration:580,easing:'cubic-bezier(.5,0,.6,1)'});
    fly.oncancel = fly.onfinish = () => {star.remove();stars.delete(star);};
  }
  function activate(el: SVGElement, run: ()=>void) {
    el.addEventListener('keydown',e=>{
      if (e.key!=='Enter' && e.key!==' ') return;
      e.preventDefault();
      if (!e.repeat) run();
    });
    el.addEventListener('click',e=>{if(e.detail===0)run();});
  }
  const releases: (()=>void)[]=[];
  function drag(el: SVGElement, f: {
    down:(e:PointerEvent)=>void; move:(e:PointerEvent)=>void;
    up?:(e:PointerEvent,tap:boolean)=>void;
    cancel?:()=>void;
  }) {
    // Keep the first finger on each control. Another finger can work a
    // different one, including when the browser cancels the first press.
    let pointer = -1, x=0, y=0, moved=false;
    const release=()=>{
      if(pointer<0)return;
      const id=pointer; pointer=-1;
      if(el.hasPointerCapture(id))el.releasePointerCapture(id);
    };
    releases.push(release);
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0 || pointer>=0)return;
      e.preventDefault();
      pointer=e.pointerId; x=e.clientX; y=e.clientY; moved=false;
      el.setPointerCapture(pointer);
      f.down(e);
    });
    el.addEventListener('pointermove',e=>{
      if(pointer!==e.pointerId)return;
      if(!moved && Math.hypot(e.clientX-x,e.clientY-y)<6)return;
      moved=true; f.move(e);
    });
    el.addEventListener('pointerup',e=>{
      if(pointer!==e.pointerId)return;
      release();
      f.up?.(e,!moved);
    });
    for(const type of ['pointercancel','lostpointercapture'] as const) {
      el.addEventListener(type,e=>{
        if(pointer!==e.pointerId)return;
        release();
        f.cancel?.();
      });
    }
  }

  let doorX=0, doorFrom=0, grabX=0, shutTimer=0, slide=0;
  const setDoor=(x:number)=>{
    doorX=Math.max(0,Math.min(104,x));
    door.setAttribute('transform','translate('+doorX+' 0)');
    win.setAttribute('aria-pressed',String(doorX>50));
  };
  function stopSlide() { clearTimeout(shutTimer); cancelAnimationFrame(slide); }
  function peek(reveal:boolean, e?:PointerEvent, auto=false) {
    stopSlide();
    const to=reveal?104:0, from=doorX;
    const start=performance.now();
    function step(t:number) {
      const k=still.matches || from===to ? 1 : Math.min(1,Math.max(0,(t-start)/(auto?690:245)));
      setDoor(from+(to-from)*k*k*(3-2*k));
      if(k<1)slide=requestAnimationFrame(step);
      else if(reveal)shutTimer=window.setTimeout(()=>peek(false,undefined,true),6000);
    }
    step(start);
    if(!auto){audio.chime(reveal?'boing':'tap');help(e);}
  }
  activate(win,()=>peek(doorX<52));
  drag(win,{
    down:e=>{stopSlide();grabX=pt(e,windowAt).x;doorFrom=doorX;},
    move:e=>setDoor(doorFrom+pt(e,windowAt).x-grabX),
    up:(e,tap)=>peek(tap?doorFrom<52:doorX>52,e),
    cancel:()=>peek(doorFrom>52,undefined,true),
  });

  let ang=0, vel=0, lastA=0, lastT=0, spinning=0, lastTick=0;
  const angle=(e:PointerEvent,mount:SVGGraphicsElement)=>{
    const p=pt(e,mount);
    return Math.atan2(p.y,p.x)*180/Math.PI;
  };
  const turn=(n:number)=>((n+540)%360)-180;
  function setAng(a:number) {
    const before=Math.floor(ang/60);
    ang=(a%360+360)%360;
    flower.setAttribute('transform','rotate('+ang+')');
    if(Math.floor(ang/60)!==before && performance.now()-lastTick>70){
      lastTick=performance.now();audio.chime('tap');
    }
  }
  function spin(speed:number,e?:PointerEvent) {
    cancelAnimationFrame(spinning);
    help(e);
    if(still.matches){setAng(ang+60);return;}
    if(Math.abs(speed)>.05)audio.chime('whoosh');
    let prev=performance.now();
    function coast(now:number){
      const dt=Math.max(0,Math.min(50,now-prev));prev=now;
      speed*=Math.exp(-.004*dt);
      setAng(ang+speed*dt);
      if(Math.abs(speed)>.01)spinning=requestAnimationFrame(coast);
    }
    spinning=requestAnimationFrame(coast);
  }
  activate(spinner,()=>spin(1.8));
  drag(spinner,{
    down:e=>{cancelAnimationFrame(spinning);lastA=angle(e,flowerAt);lastT=performance.now();vel=0;},
    move:e=>{
      const a=angle(e,flowerAt), delta=turn(a-lastA), now=performance.now();
      vel=vel*.5+Math.max(-2,Math.min(2,delta/Math.max(1,now-lastT)))*.5;
      lastT=now;lastA=a;
      setAng(ang+delta);
      help(e);
    },
    up:(e,tap)=>spin(tap?1.8:performance.now()-lastT<100?vel:0,e),
  });

  // The curved wire is sampled once. Beads stay ordered, even at the
  // bend and while one finger pushes several beads up against an end.
  const N=180, gap=27, pos=[20,65,113,160];
  const samples:DOMPoint[]=[];
  function placeBeads() {
    if(!samples.length){
      const length=wire.getTotalLength();
      for(let i=0;i<=N;i++)samples.push(wire.getPointAtLength(length*i/N));
    }
    beads.forEach((b,i)=>{
      const p=samples[pos[i]];
      b.setAttribute('transform','translate('+p.x+' '+p.y+')');
      b.setAttribute('aria-valuemin',String(i*gap));
      b.setAttribute('aria-valuemax',String(N-(pos.length-i-1)*gap));
      b.setAttribute('aria-valuenow',String(pos[i]));
    });
  }
  function push(i:number,k:number,e?:PointerEvent){
    const oldFirst=pos[0],oldLast=pos[3];
    const goal=Math.max(i*gap,Math.min(N-(pos.length-i-1)*gap,k));
    if(pos[i]===goal)return;
    pos[i]=goal;
    for(let j=i+1;j<pos.length;j++)pos[j]=Math.max(pos[j],pos[j-1]+gap);
    for(let j=i-1;j>=0;j--)pos[j]=Math.min(pos[j],pos[j+1]-gap);
    if((pos[0]===0 && oldFirst!==0)||(pos[3]===N && oldLast!==N))audio.chime('pop');
    placeBeads();help(e);
  }
  function nearest(e:PointerEvent){
    const p=pt(e,rail);
    let best=0,distance=Infinity;
    samples.forEach((q,i)=>{
      const d=(q.x-p.x)**2+(q.y-p.y)**2;
      if(d<distance){distance=d;best=i;}
    });
    return best;
  }
  function scoot(i:number,e?:PointerEvent){
    push(i,pos[i] < i*gap + (N-(pos.length-1)*gap)/2 ? N : 0,e);
    audio.chime('boop');
  }
  function arrows(el:SVGElement,step:(n:number)=>void){
    el.addEventListener('keydown',e=>{
      if(!['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      step(e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1);
    });
  }
  beads.forEach((b,i)=>{
    activate(b,()=>scoot(i));
    arrows(b,n=>push(i,pos[i]+n*12));
  });
  let held=0;
  drag(rail,{
    down:e=>{
      const k=nearest(e);
      held=pos.reduce((best,t,i)=>Math.abs(t-k)<Math.abs(pos[best]-k)?i:best,0);
    },
    move:e=>push(held,nearest(e),e),
    up:(e,tap)=>{
      if(!tap)return;
      const k=nearest(e);
      if(Math.abs(k-pos[held])<=14)scoot(held,e);
      else push(held,k,e);
    },
  });

  function flip(i:number) {
    on[i]=!on[i];
    levers[i].setAttribute('transform',on[i]?'translate(0 16)':'translate(0 0)');
    lamps[i].setAttribute('fill',on[i]?colors[i]:'#d6e0f4');
    lamps[i].classList.toggle('lit',on[i]);
    levers[i].parentElement?.setAttribute('aria-checked',String(on[i]));
    audio.chime(on[i]?'squeak':'tap');
    const r=lamps[i].getBoundingClientRect();
    help({clientX:r.left+r.width/2, clientY:r.top});
    if(on.every(Boolean)){
      audio.chime('yay');
      if(!still.matches){box.classList.remove('party');void box.offsetWidth;box.classList.add('party');}
    }
  }

  let stop=0, kGrab=0, kAng=0;
  function setStop(n:number,e?:PointerEvent) {
    n=((n%6)+6)%6;
    if(n===stop)return;
    stop=n;
    dial.setAttribute('transform','rotate('+n*60+')');
    knob.setAttribute('aria-valuenow',String(n));
    audio.chime('squeak');help(e);
  }
  activate(knob,()=>setStop(stop+1));
  arrows(knob,n=>setStop(stop+n));
  drag(knob,{
    down:e=>{kGrab=angle(e,knobAt);kAng=stop*60;},
    move:e=>setStop(Math.round((kAng+turn(angle(e,knobAt)-kGrab))/60),e),
    up:(e,tap)=>{if(tap)setStop(stop+1,e);},
  });

  // A deliberate tap opens an isolated play space. A second tap beside
  // the board can dismiss it without ever pressing a button behind it.
  let toyShown = '';
  function settle() {
    crossing.clear();
    releases.forEach(release=>release());
    stopSlide();
    cancelAnimationFrame(spinning);
    stars.forEach(star=>star.remove()); stars.clear();
    box.classList.remove('party');
    setDoor(0);
  }
  function close() {
    if (!box.open) return;
    settle();
    box.close();
    box.classList.remove('on');
    tab.setAttribute('aria-expanded','false');
  }
  function open() {
    if (box.open) return;
    layout();
    box.classList.add('on');
    box.showModal();
    box.focus({preventScroll:true});
    placeBeads();
    tab.setAttribute('aria-expanded','true');
  }
  function dismiss() {
    close();
    tab.focus({preventScroll:true});
    audio.chime('boop');
  }
  shut.addEventListener('click',dismiss);
  box.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  box.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); dismiss(); }
  });
  box.addEventListener('click', e => { if (e.target === box) dismiss(); });
  function paintSpark() { spark.classList.toggle('on',pow.boosting); }
  function paint(task: PowTask, progress: number) {
    if (!box.open) return;
    const tId = empire.commander?.structs.get(task.objectId)?.typeId;
    const face = tId ? toy(tId).icon : task.kind === 'raid' ? 'grab' : 'gift';
    if (face !== toyShown) {
      toyShown = face;
      toyImg.setAttribute('href', svgUri(iconSvg(face,112)));
    }
    ring.setAttribute('stroke-dashoffset',String(ringSize*(1-progress)));
    const remaining = pow.say(task);
    if (wait.textContent !== remaining) wait.textContent = remaining;
    paintSpark();
  }
  wide.addEventListener('change',() => { if (box.open) { settle(); layout(); } });
  still.addEventListener('change',settle);
  document.addEventListener('visibilitychange',() => { if (document.hidden) close(); });
  window.addEventListener('blur',settle);
  return { open, close, paint };
}
