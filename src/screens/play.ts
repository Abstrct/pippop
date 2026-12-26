import * as T from 'three';
import { h } from '../core/dom';
import { audio } from '../core/audio';
import { wallet } from '../wallet/wallet';
import { world } from '../world/world';
import { P, geo, part, plastic, felt, reducedMotion } from '../world/kit';
import { icon } from '../ui/icons';
import logo from '../ui/wordmark.svg';
import { soundBox } from '../play/sound';
import type { PlayContext, Activity, Point, Touch } from '../play/types';
import type { Ctx, Screen } from './types';
import '../play/play.css';

const toys = [
  ['Hello again','bear','heart'], ['Peekaboo','blanket','bear'], ['Big yawn','nap','moon'], ['Tickles','feather','bear'],
  ['Follow me','eye','bear'], ['Achoo','butterfly'], ['Best friends','truck','duck'], ['Pocket','pocket'],
  ['Squish','hug','duck'], ['Wind up','key','bear'], ['Finger paint','star','flower'], ['Shake','shake','mat'],
  ['Cloud strings','cloud','duck'], ['Two hands','hug','heart'], ['Unzip','zip'], ['Bubbles','bubble'],
  ['Red button','button'], ['Little gifts','gift','gift'], ['Underneath','cog'], ['Duck world','duck','duck'],
  ['Garden friends','bug'], ['Hats','hat'], ['Toy chest','wagon','star'], ['Moon cheese','moon','cheese'],
  ['Band','digger','music'], ['Up and down','rings'], ['Copy me','bear','music'], ['Piano','piano'],
  ['Animal noises','duck','sound'], ['Music box','music','cog'], ['Bath','tub'], ['Snow globe','snow'],
  ['Night night','sun','moon'], ['Jelly','jelly'], ['Train','choo'], ['Parade','club','music'],
  ['Sky mobile','sky','star'], ['Duck trip','boat','duck'], ['Bonk machine','bonk','bear'], ['Chain reaction','pinwheel','star'],
];
const sets = ['bear','bubble','gift','music','choo'];
type Maker = (ctx: PlayContext) => Activity;
const factories: Record<string, () => Promise<Maker>> = {
  bear: () => import('../play/bear').then(m => m.bear),
  land: () => import('../play/land').then(m => m.land),
  surprise: () => import('../play/surprise').then(m => m.surprise),
  band: () => import('../play/band').then(m => m.band),
  network: () => import('../play/network').then(m => m.network),
};
function family(id: number) {
  if (id <= 8 || id === 22 || id === 27) return 'bear';
  if (id >= 37) return 'network';
  if (id >= 31 || [10,12,16,20].includes(id)) return 'land';
  return id >= 25 ? 'band' : 'surprise';
}
function picture(n: number) {
  const [,main, corner] = toys[n-1];
  return h('span', { class: 'play-art' }, icon(main, 64), corner && icon(corner, 32));
}
function platform() {
  const drum = new T.Group();
  drum.add(part(geo.cyl(4.58,4.48,.7,80), plastic(0xe62956),0,-.48),
    part(geo.cyl(4.58,4.58,.18,80), felt(0x56dbb6),0,-.09),
    part(geo.ring(4.46,.17,80),plastic(P.sun),0,-.14).rotateX(Math.PI/2),
    part(geo.ring(4.35,.17,80),plastic(0x1956bc),0,-.77).rotateX(Math.PI/2));
  const studs = new T.InstancedMesh(geo.ball(10),plastic(P.cream),36+80);
  const m = new T.Matrix4();
  for (let i=0;i<36;i++) {
    const a = Math.PI*i/18;
    studs.setMatrixAt(i,m.makeScale(.103,.103,.103).setPosition(4.506*Math.cos(a),-.468,4.506*Math.sin(a)));
  }
  // Same draw as the dots on the rim. The stitched circle marks the edge of the felt.
  for (let i=0;i<80;i++) {
    const a = Math.PI*i/40;
    studs.setMatrixAt(i+36,m.makeRotationY(-a).scale(new T.Vector3(.031,.023,.106))
      .setPosition(4.12*Math.cos(a),.002,4.12*Math.sin(a)));
  }
  studs.raycast = () => {};
  drum.add(studs);
  return { drum, studs };
}

export function play(ctx: Ctx): Screen {
  const button = (label: string, cls: string, run: () => void, ...parts: Node[]) =>
    h('button',{ type: 'button', class: 'play-round '+cls, 'aria-label':label, onclick: run }, ...parts);
  const home = () => ctx.go(wallet.active?.playerId ? '#/' : '#/hi');
  const head = h('div',{class:'play-head'},
    button('Home','',home,icon('home',34)),
    h('img',{src:logo,alt:'Pip Pop',draggable:false}));
  const surface = h('div',{class:'play-surface live',role:'button',tabIndex:0});
  const grid = h('span',{class:'play-grid'},h('i'),h('i'),h('i'),h('i'));
  const choose = button('All toys','play-choose',() => drawer.hidden ? open() : close(),grid);
  const next = button('Next toy','play-next',() => select(id%toys.length+1), h('i',{class:'play-arrow'}));
  const prev = button('Previous toy','play-prev',() => select(id===1 ? toys.length : id-1), h('i',{class:'play-arrow'}));
  const surprise = button('Surprise','play-dice', () => select((id+Math.floor(Math.random()*(toys.length-1)))%toys.length+1),icon('dice',40));
  const nav = h('nav',{class:'play-nav','aria-label':'Playroom'},prev,choose,next,surprise);
  const pages = h('div',{class:'play-pages'}), keys = h('div',{class:'play-keys'});
  const drawer = h('div',{class:'play-drawer live',hidden:true,role:'group','aria-label':'All toys'},
    h('div',{class:'play-tray'},pages,keys));
  drawer.onclick = e => { if (e.target === drawer) close(); };
  const el = h('div',{class:'play-room'},surface,head,drawer,nav);
  const normal = world.scene.background;
  let id = 0, version = 0, active: Activity | undefined, demo: HTMLElement | undefined;
  const fingers = new Map<number,{start:Point; point:Touch; time:number; moved:boolean}>();
  let last = 0, delay = 2.5, time = 0, hints = 0, played = false;
  function wake() { last = time; delay = 5; demo?.remove(); demo = undefined; }
  const view = {
    pos: new T.Vector3(0,4.4,10), look: new T.Vector3(0,2.02,0),
    fitWidth: 10.42, fitHeight: 9.98,
  };
  function frame() {
    if (!el.isConnected) return;
    const wide = matchMedia('(orientation: landscape) and (max-height: 530px)').matches;
    // In short landscape layouts the controls move to the side. The rim comes
    // towards the lens, so allow for perspective below the front of the drum.
    view.fitHeight = wide ? 10.93 : 9.98;
    world.frameInset(wide ? 4 : head.getBoundingClientRect().bottom + 6, wide ? 4 : innerHeight-nav.getBoundingClientRect().top + 11);
    wake(); delay = 2.5;
  }
  const observer = new ResizeObserver(frame);
  for (const item of [head,nav,surface]) observer.observe(item);
  function page(n: number) {
    for (const [i,b] of [...pages.children].entries()) b.setAttribute('aria-pressed', String(i === n));
    keys.replaceChildren(...toys.slice(n*8,n*8+8).map(([label],i) => {
      const num = n*8+i+1;
      return h('button',{type:'button',class:'play-key','aria-label':label,'data-toy':num,'aria-current':String(id===num),onclick:()=>select(num)},picture(num));
    }));
  }
  function cancel() {
    for (const {point} of fingers.values()) active?.up?.(point,true);
    fingers.clear(); wake();
  }
  function open() {
    cancel(); voice?.stop();
    if (!pages.children.length) sets.forEach((key,i) => pages.append(button(['Bear','Touch','Surprises','Sounds','Worlds'][i],'',()=>{ audio.chime('tap'); page(i); },icon(key,42))));
    page(Math.floor((id-1)/8));
    drawer.hidden = false; surface.inert = true;
    choose.setAttribute('aria-expanded','true');
    keys.querySelector<HTMLElement>('[aria-current=true]')?.focus({preventScroll:true});
    audio.chime('boing');
  }
  function close() {
    if (!drawer.hidden) choose.focus({preventScroll:true});
    drawer.hidden = true; surface.inert = false;
    choose.setAttribute('aria-expanded','false'); wake();
  }
  const project = (p: Point) => world.toScreen(new T.Vector3(p.x,p.y,0));
  function guide() {
    if (fingers.size || !drawer.hidden || time-last < delay || !world.ok) return;
    wake();
    const path = active?.hint();
    const hand = document.querySelector<HTMLElement>('body > .hand');
    if (!path?.length || !hand) return;
    demo = hand.cloneNode(true) as HTMLElement;
    demo.className='hand on tap play-hand';
    // Once the child has tried a toy, occasionally show how to find a different one.
    const target = played && hints % 3 === 1 ? (hints % 2 ? next : choose) : undefined;
    hints++;
    const rect = target?.getBoundingClientRect();
    const [a,b] = rect ? [{x:rect.left+rect.width/2,y:rect.top+rect.height/2}] : path.map(project);
    const place = (p: Point) => 'translate('+(p.x-31)+'px,'+(p.y-11)+'px)';
    demo.style.transform = place(a);
    el.append(demo);
    if (reducedMotion()) {
      delay = 7;
    } else {
      const from = place(a), to = b ? place(b) : from;
      demo.animate([{transform:from,opacity:0},{transform:from,opacity:1,offset:.18},
        {transform:to,opacity:1,offset:.8},{transform:to,opacity:0}],{duration:1500,iterations:2,fill:'forwards'});
    }
  }
  async function select(num:number) {
    const ticket = ++version;
    cancel(); close();
    if (id) audio.chime('tap');
    id = num;
    history.replaceState(null,'','#/play/'+num);
    el.dataset.toy = String(num);
    surface.setAttribute('aria-label',toys[num-1][0]);
    surface.setAttribute('aria-busy','true');
    choose.replaceChildren(picture(num),grid);
    active = undefined; voice = undefined;
    world.use(null,{instant:true});
    world.scene.background = normal;
    try {
      const make = await factories[family(num)]();
      if (ticket !== version) return;
      const sounds = soundBox();
      sounds.prime(num);
      const group = new T.Group(), root = new T.Group();
      const {drum,studs} = platform();
      group.add(drum,root);
      time = last = hints = 0; played = false; delay = 2.5;
      let activity: Activity | undefined;
      world.use({
        group, view,
        tick(_,dt) {
          if (!activity || !drawer.hidden) return;
          time += dt; activity.tick(time,dt);
          if (demo && time-last > 3) { demo.remove(); demo = undefined; }
          guide();
        },
        pickables:() => activity?.targets?.() ?? [root,drum],
        dispose() { activity?.dispose?.(); studs.dispose(); sounds.dispose(); },
      },{instant:true});
      activity = active = make({
        root,drum,id:num,gone:()=>version!==ticket,
        sky: color => { if (ticket === version) world.scene.background = color == null ? normal : new T.Color(color); },
        sound: sounds.sound,
      });
      voice = sounds;
      frame();
      surface.removeAttribute('aria-busy');
    } catch (e) {
      if (ticket === version) { console.error('[pippop] play', e); open(); }
    }
  }

  let voice: ReturnType<typeof soundBox> | undefined;
  const ray = new T.Raycaster(), cursor = new T.Vector2(), plane = new T.Plane(new T.Vector3(0,0,1)), hit = new T.Vector3();
  function point(e: PointerEvent) {
    cursor.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
    ray.setFromCamera(cursor,world.camera); ray.ray.intersectPlane(plane,hit);
    return {x:hit.x,y:hit.y};
  }
  function down(p: Touch) {
    wake(); played = true; if (id === 36) voice?.sound('parade');
    active?.down?.(p);
  }
  surface.onpointerdown = e => {
    if (!active || e.button!==0 || fingers.size >= 10) return;
    surface.setPointerCapture(e.pointerId);
    if (!reducedMotion()) {
      // A touch anywhere gets an immediate response, including the sky around a toy.
      const ripple = h('span', {class:'play-pip', style:{left:e.clientX+'px', top:e.clientY+'px'}});
      ripple.onanimationend = () => ripple.remove();
      if (surface.childElementCount >= 8) surface.firstElementChild?.remove();
      surface.append(ripple);
    }
    const start = point(e);
    const p = {...start,id:e.pointerId,key:world.hit(e.clientX,e.clientY,e.pointerType==='touch'),dx:0,dy:0,age:0,count:fingers.size+1};
    fingers.set(e.pointerId,{start,point:p,time:performance.now(),moved:false});
    down(p);
  };
  function track(e:PointerEvent, end=false, cancelled=false) {
    const f = fingers.get(e.pointerId);
    if (!f) { if (!end && e.pointerType==='mouse') active?.hover?.(point(e)); return; }
    const v = cancelled ? f.point : point(e);
    const p = f.point;
    p.x=v.x; p.y=v.y; p.dx=p.x-f.start.x; p.dy=p.y-f.start.y;
    p.age=(performance.now()-f.time)/1000; p.count=fingers.size;
    if (p.dx*p.dx+p.dy*p.dy>.135) f.moved=true;
    if (!end) { active?.move?.(p); return; }
    fingers.delete(e.pointerId); wake();
    active?.up?.(p,cancelled);
    if (!cancelled && !f.moved && p.age<1.35) active?.tap?.(p);
  }
  surface.onpointermove = e=>track(e);
  surface.onpointerup = e=>track(e,true);
  surface.onpointercancel = surface.onlostpointercapture = e=>track(e,true,true);
  surface.oncontextmenu = e=>e.preventDefault();
  function pressHint() {
    if (!active || !drawer.hidden || !world.ok) return;
    const a = active.hint()?.[0] ?? {x:0,y:2.55};
    const v = project(a);
    const p = {x:a.x,y:a.y,id:-1,key:world.hit(v.x,v.y,true),count:1,dx:0,dy:0,age:0};
    down(p); active.up?.(p,false); active.tap?.(p);
  }
  surface.onclick = e => { if (e.detail === 0) pressHint(); };
  function key(e: KeyboardEvent) {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.veil')) return;
    if (e.key==='Escape') drawer.hidden ? home() : close();
    else if (e.key==='ArrowRight') next.click();
    else if (e.key==='ArrowLeft') prev.click();
    else if ((e.key==='Enter' || e.key===' ') && drawer.hidden && (e.target===surface || e.target===document.body)) {
      pressHint();
    } else return;
    e.preventDefault();
  }
  function visibility() { if (document.hidden) cancel(); }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('keydown',key);
  window.addEventListener('blur',cancel);
  const n = Number(ctx.param);
  void select(Number.isInteger(n) && n>=1 && n<=toys.length ? n : 4);
  return {el,title:'Play',leave() {
    version++; cancel(); observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('keydown',key); window.removeEventListener('blur',cancel);
    world.use(null,{instant:true}); world.scene.background=normal; world.frameInset(0,0);
  }};
}
