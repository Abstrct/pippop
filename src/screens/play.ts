import * as T from 'three';
import { h } from '../core/dom';
import { audio } from '../core/audio';
import { retryPage } from '../core/retry';
import { loadPlayer, player } from '../session';
import { loadToy } from '../launch';
import { readVault } from '../wallet/vault';
import { world } from '../world/world';
import { Daylight } from '../world/clouds';
import { reducedMotion } from '../world/kit';
import { drumStage } from '../world/drum';
import { icon } from '../ui/icons';
import { playPortraits } from '../ui/portrait';
import logo from '../ui/wordmark.svg';
import { primeSound, soundBox } from '../play/sound';
import { travellingFriends } from '../play/travellers';
import { showGesture, touchFeedback } from '../play/gesture';
import { remember } from '../play/memory';
import { visitBook, backFromBook } from '../play/book-trip';
import { tray, invitation, picture, stepToy, trayFor } from '../play/tray';
import { toys, family, choice, mobilePets } from '../play/catalog';
import type { Activity, Hint, Point, Touch } from '../play/types';
import type { Ctx, Screen } from './types';
import '../play/play.css';
// Rail decorations belong to the shared controls. Loading this sheet
// mid-switch can make WebKit report zero-size controls for a frame.
import '../play/land.css';

const skies = [
  null,
  new Daylight(0x20a9df, 0x71efd7),
  new Daylight(0xfe719d, 0xffc490),
  new Daylight(0x7861ed, 0xc7aaff),
  new Daylight(0x2997fe, 0x77e2ff),
  new Daylight(0xf9a337, 0xffe28b),
];

export function play(ctx: Ctx): Screen {
  const button = (label: string, cls: string, run: () => void, ...parts: Node[]) =>
    h('button',{ type: 'button', class: 'play-round '+cls, 'aria-label':label, onclick: run }, ...parts);
  async function home() {
    if (!player && readVault()) {
      const ticket = version;
      try { await loadPlayer(); }
      catch { return retryPage(link, () => el.isConnected && ticket === version); }
      if (!el.isConnected || ticket !== version || link !== location.hash) return;
    }
    ctx.go(player?.wallet.active?.playerId ? '#/' : '#/hi');
  }
  const exits = h('div',{class:'play-exits'},button('Home','',home,icon('home',34)));
  // A known room can be reopened directly. A deep link must never
  // send the child back to another website or a setup screen.
  const back=backFromBook(ctx.from);
  const origin = (back ? back.origin : ctx.from) ?? '';
  const rooms = ['Mat','Toys','Sky','Bonk','Fridge','Book'];
  const room = rooms.findIndex(name=>name.toLowerCase()===origin.split('/')[1]);
  if (room>=0 && origin.startsWith('#/')) {
    exits.append(button(rooms[room],'play-return',()=>ctx.go(origin),
      h('i',{class:'room-art',style:{'--room':room*100/6+'%'}})));
  }
  const head = h('div',{class:'play-head'},exits,
    h('img',{src:logo,alt:'Pip Pop',draggable:false}));
  const surface = h('div',{class:'play-surface live',role:'button',tabIndex:0});
  const grid = h('span',{class:'play-grid'},h('i'),h('i'),h('i'),h('i'));
  // Drawings are ready instantly. On a slow connection let the first
  // tap's recording finish before fetching the optional photo sheet.
  const recording = world.renderer ? primeSound(choice(ctx.param).num) : undefined;
  const bunch = h('span',{class:'play-bunch'}, ...playPortraits(recording));
  const choose = button('All toys','play-choose',() => drawer.hidden ? open() : close(),bunch,grid);
  let showedTray = false, showedStep = false;
  function turn(step: 1 | -1) {
    if (!drawer.hidden) return picker.turn(step);
    showedStep = true;
    void select(stepToy(id,step));
  }
  const next = button('Next toy','play-next turn-next',() => turn(1));
  const prev = button('Previous toy','play-prev turn-prev',() => turn(-1));
  const surprise = button('Surprise','play-dice',roll,icon('dice',40));
  const nav = h('nav',{class:'play-nav','aria-label':'Playroom'},prev,choose,next,surprise);
  const picker = tray((n,source) => { void select(n,undefined,source); surface.focus({preventScroll:true}); },close,shelf=>{
    const shortcut=drawer.querySelector<HTMLElement>('.play-visit');
    visitBook({link,num:id,shelf,origin,visit:shortcut ? Number(shortcut.dataset.visit) : undefined});
    ctx.go('#/book');
  });
  const {drawer} = picker;
  choose.setAttribute('aria-expanded','false');
  const el = h('div',{class:'play-room'},surface,head,drawer,nav);
  const normal = world.scene.background, tint = new T.Color();
  let id = 0, version = 0, link = '', failed = '', active: Activity | undefined, demo: HTMLElement | undefined;
  let mounted: { num:number; lead?:number; activity:Activity } | undefined;
  let retry: HTMLButtonElement | undefined;
  const visitors = travellingFriends();
  let visitor: ReturnType<typeof visitors>;
  type Antics = ReturnType<typeof import('../play/antics').antics>;
  let extras: Antics | undefined;
  let tuckShown = false, takeShown = false, duckShown = false, pointingAtDuck = false;
  // Some touch browsers send a click to whatever has moved under the
  // finger. Only accept the button that was there when the press began.
  const control = (e: MouseEvent) => e.target instanceof Element ? e.target.closest('button') : null;
  let press: { button: Element | null; cancelled: boolean } | undefined;
  el.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button===0) press = {button:control(e),cancelled:false};
  }, true);
  el.addEventListener('click', e => {
    if (!e.detail || !press) return; // keyboard or assistive activation
    if (press.cancelled || press.button !== control(e)) {
      e.preventDefault(); e.stopPropagation();
    }
    press = undefined;
  }, true);
  const feedback = touchFeedback(surface);
  // Pointer ids are non-negative. Several toys reserve -1 for "no finger".
  const keyId = 0x7fffffff;
  let keyboard: { point:Touch; path:Point[] } | undefined;
  const fingers = new Map<number,{start:Point; point:Touch; time:number; moved:boolean; guest:boolean}>();
  let last = 0, delay = 2.5, time = 0, hints = 0, played = false;
  let released = 0, showedStretch = false;
  function wake() { pointingAtDuck = false; last = time; delay = 5; demo?.remove(); demo = undefined; }
  const view = {
    pos: new T.Vector3(0,4.4,10), look: new T.Vector3(0,2.02,0),
    fitWidth: 10.42, fitHeight: 9.98,
  };
  function compose(id: number) {
    // One row per eight consecutive links. On phones the drum can run off the sides, but
    // leave enough room for moving characters and the outermost handles.
    view.fitWidth = [
       8.9, 8.9, 9.1, 8.1, 8.12, 7.9, 9.6, 7.9,
       9.1,10.4,10.4,10.4,10.4, 8.9,10.4, 9.3,
       7.8, 7.9, 8.3, 9.5,10.4, 9.1, 8.3, 8.5,
       9.3, 7.9, 8.1,10.4, 9.3,10.4, 9.8, 7.9,
       8.9,10.4,10.4,10.4,10.4, 9.1,10.4,10.4,
       9.8, 9.8, 9.8, 9.8, 9.8, 9.8, 9.8, 9.8,
       9.8, 10.4, 9.6, 10.2, 9.8, 9.4, 10.4,
    ][id-1] ?? 10.42;
    // Lift shorter scenes away from the controls, keeping the lens angle.
    const lift = [1,4,5,6,7,8,9,12,16,17,18,19,20,23,27,29,31,33,35,36,38,39,41,47].includes(id) ? .77 : .27;
    // Leave air between the mobile's rainbow and the wordmark.
    // Duck sits on the awning. Leave space for the order when the
    // phone turns sideways and the arrows move off the bottom edge.
    const offset = id===44 ? -.65 : id===37 ? -.03 : lift;
    view.look.y = 2.02-offset;
    view.pos.y = 4.4-offset;
  }
  function frame() {
    if (!el.isConnected) return;
    const top = head.getBoundingClientRect(), rail = nav.getBoundingClientRect();
    if (getComputedStyle(nav).flexDirection==='column') {
      // On a nearly square window the handles would tuck under the arrows.
      // Fit the drum in the gap, allowing for the rim coming towards the lens.
      const edge = Math.max(top.right,innerWidth-rail.left) + 4;
      const gap = Math.max(innerWidth/2,innerWidth-2*edge,1);
      view.fitHeight = Math.max(id===44?11.56:10.93,10.25*(innerHeight-8)/gap);
      world.frameInset(4,4);
    } else {
      view.fitHeight = id===37 ? 10.29 : 9.98;
      world.frameInset(top.bottom+6,innerHeight-rail.top+11);
    }
    // After rotation, the controls are live at their new locations immediately.
    // Fit their toys in the same frame, even under a paused drawer.
    if (world.current?.view===view) {
      world.aim(view.pos,view.look,true);
      if (extras?.patch) world.current.onFit = extras.patch.fit;
    }
    wake(); delay = 2.5;
  }
  const observer = new ResizeObserver(frame);
  for (const item of [head,nav,surface]) observer.observe(item);
  function stopKey() {
    if (!keyboard) return;
    active?.up?.(keyboard.point,true);
    keyboard = undefined;
    feedback.end(keyId);
  }
  function cancelPress() {
    if (press) press.cancelled = true;
    picker.cancelSwipe();
  }
  function cancel() {
    cancelPress();
    stopKey();
    feedback.clear();
    for (const {point,guest} of fingers.values()) if (!guest) active?.up?.(point,true);
    visitor?.cancel(); extras?.cancel();
    fingers.clear(); wake();
  }
  function trayMode(visible: boolean) {
    el.classList.toggle('choosing',visible);
    exits.inert = visible;
    if (extras?.patch) {
      extras.patch.button.disabled=visible;
      extras.patch.fit();
    }
    surface.inert = visible || !!retry;
    choose.setAttribute('aria-expanded',String(visible));
    choose.setAttribute('aria-label',visible ? 'Close tray' : 'All toys');
    prev.setAttribute('aria-label',visible ? 'Previous tray' : 'Previous toy');
    next.setAttribute('aria-label',visible ? 'Next tray' : 'Next toy');
  }
  function open(at = id, shelf?:number, visit?:number) {
    cancel(); voice?.stop();
    if (retry) retry.hidden = true;
    showedTray = true;
    picker.open(at,extras?.patch?.button.dataset,shelf,visit ?? suggested);
    trayMode(true);
    audio.chime('boing');
  }
  function close() {
    cancelPress();
    if (retry) retry.hidden = false;
    if (!drawer.hidden) (retry ?? choose).focus({preventScroll:true});
    drawer.hidden = true;
    trayMode(false); wake();
  }
  const project = (p: Hint) => world.toScreen(new T.Vector3(p.x,p.y,p.z ?? 0));
  function guide() {
    if (fingers.size || keyboard || !drawer.hidden || time-last < delay || !world.ok || visitor?.arriving() || extras?.patch?.busy || extras?.duck?.active) return;
    wake();
    // A pause can mean "what else can I do?". Introduce each control
    // once, even after a single pat that didn't finish the toy's big trick.
    // Space the later invitations out so the child can watch in peace.
    delay = reducedMotion() ? 9 : hints < 1 ? 5 : hints < 3 ? 7 : 12;
    const rest = time-released;
    const ready = rest >= 10 || active?.canExplore?.();
    const control = played && ready && (!showedTray ? choose : !showedStep && rest>=18 ? next : undefined);
    if (control) {
      if (control===choose) showedTray = true; else showedStep = true;
      const r = control.getBoundingClientRect();
      demo = showGesture(el,{x:r.left+r.width/2,y:r.top+r.height/2});
      demo?.classList.add('play-control-hint');
      hints++;
      return;
    }
    const cheeks = !showedStretch && (time > 7 || played) && active?.cheekHint?.();
    if (cheeks) {
      const [a,b] = cheeks.map(project);
      const pull = Math.min(62, a.x-26, innerWidth-b.x-26);
      if (b.x > a.x + 24 && pull > 30) {
        showedStretch=true; hints++;
        demo=h('div',{class:'play-stretch','aria-hidden':'true'});
        el.append(demo);
        showGesture(demo,a,{x:a.x-pull,y:a.y-7});
        showGesture(demo,b,{x:b.x+pull,y:b.y-7});
        return;
      }
    }
    // Model a real tuck. The next room can then show how to take it out.
    const patch = extras?.patch;
    if (patch && (patch.full ? !takeShown : !tuckShown && played && hints>0 && rest>4)) {
      const lip = patch.hint();
      const toy = lip && active?.hint()?.[0];
      if (lip && toy) {
        hints++;
        if (patch.full) {
          takeShown = true;
          demo = showGesture(el,lip,project(toy));
        } else {
          tuckShown = true;
          demo = showGesture(el,project(toy),lip);
        }
        return;
      }
    }
    const path = active?.hint();
    if (!path?.length) { delay = 1; return; }
    const points = path.map(project);
    hints++;
    demo = showGesture(el,points[0],points[1],points.length>2 ? points : undefined);
  }
  // The die explores the whole box. Count toys opened with the arrows
  // and trays too. Nothing is stored when the child leaves the playroom.
  const visited = new Set<number>();
  function roll() {
    if (visited.size===toys.length) {
      visited.clear();
      visited.add(id);
    }
    const choices=toys.map((_,i)=>i+1).filter(n=>!visited.has(n));
    const die=surprise.firstElementChild;
    if (die && !reducedMotion()) {
      die.getAnimations().forEach(a=>a.cancel());
      die.animate([
        {transform:'rotate(16deg)'},
        {transform:'translateY(-28%) rotate(168deg) scale(1.08)',offset:.45},
        {transform:'translateY(6%) rotate(363deg) scale(1.04,.91)',offset:.8},
        {transform:'rotate(376deg)'},
      ],{duration:390,easing:'ease-out'});
    }
    void select(choices[Math.floor(Math.random()*choices.length)]);
  }
  let postcard:HTMLElement|undefined, suggested:number|undefined;
  function invite(toy?:number) {
    suggested=toy;
    const pocket=extras?.patch?.button.dataset;
    const dest=toy ?? invitation(id,pocket?.contains,pocket?.aboard);
    if(!dest || dest===id || postcard?.dataset.card===String(dest))return;
    postcard?.remove();
    postcard=picture(dest);
    postcard.dataset.card=String(dest);
    choose.prepend(postcard);
    showedTray=false;
    played=true;
    released=time;
  }
  function showChoice(num:number,lead?:number) {
    postcard?.remove();postcard=undefined;suggested=undefined;
    id = num;
    visited.add(num);
    link = '#/play/'+(!lead ? num : num===37 ? 'mobile-'+mobilePets[lead-1] : 'show-'+lead);
    history.replaceState(null,'',link);
    el.dataset.toy = String(num);
    el.dataset.toyIcon = toys[num-1][1];
    surface.setAttribute('aria-label',toys[num-1][0]);
  }
  function clearStage() {
    extras = undefined; visitor = undefined;
    active = undefined; mounted = undefined; voice = undefined;
    world.use(null,{instant:true});
    world.scene.background = normal;
  }
  async function select(num:number,lead?:number,invitedBy?:number) {
    // Home or browser Back can have happened before the next room mounts.
    if (link && link !== location.hash) return;
    const fromTrain = mounted?.num===35 || mounted?.num===50;
    const ticket = ++version;
    retry?.remove(); retry = undefined;
    cancel(); close();
    if (id) audio.material('wood',.5);
    showChoice(num,lead);
    // Keep the current toy paused until the module arrives. A failed
    // download should still leave a child with their drawing or tower.
    active = undefined; voice?.stop();
    if (extras?.patch) extras.patch.button.disabled=true;
    if (!mounted) clearStage();
    surface.setAttribute('aria-busy','true');
    // A browser without WebGL can play with the picture box immediately.
    // During a temporary outage the renderer still exists and will recover.
    if (!world.renderer) { surface.removeAttribute('aria-busy'); frame(); return; }
    try {
      const toy = loadToy(family(num));
      if (ticket > 1) primeSound(num);
      const make = await toy;
      if (ticket !== version || link !== location.hash) return;
      if (mounted) clearStage();
      compose(num);
      const sounds = soundBox();
      const day = skies[trayFor(num)] ?? normal;
      world.scene.background = day;
      const group = new T.Group(), root = new T.Group();
      const drum = drumStage();
      group.add(drum,root);
      const friend = visitor = visitors(num,group,world.camera);
      time = last = released = hints = 0; played = false; delay = 2.5;
      let activity: Activity | undefined, playmates: Antics | undefined;
      world.use({
        group, view,
        paused: () => !active || !drawer.hidden,
        tick(_,dt) {
          if (!activity) return;
          time += dt; stepKey(dt); activity.tick(time,dt);
          const soon = delay>=2 && time-last>delay-1.9;
          friend?.tick(dt,!!demo || !!playmates?.patch?.busy || !!playmates?.duck?.active,soon || (num===4 && !showedStretch && time<10));
          // Give the toy time to answer. After a first pat in the box,
          // leave the child a chance to find the drawer before Duck visits.
          const quiet=!demo && !keyboard && !fingers.size && !friend?.position();
          playmates?.tick(dt,quiet && (!played || showedTray) && time-released>3.25,fingers);
          if (pointingAtDuck && !playmates?.duck?.invitation()) wake();
          if (demo && time-last > 3) { demo.remove(); demo = undefined; }
          if (!duckShown && !demo && !keyboard && !fingers.size && time-released>1) {
            const aim = playmates?.duck?.invitation();
            if (aim) {
              wake();
              demo = showGesture(el,project(aim));
              pointingAtDuck = duckShown = true;
            }
          }
          guide();
        },
        pickables:() => activity?.targets?.() ?? [root,drum],
        dispose() { activity?.dispose?.(); playmates?.dispose(); friend?.dispose(); sounds.dispose(); },
      }, {
        instant: true,
        // Hats, Train and Show bring several different toys on together.
        // Queue their shaders in parallel before drawing the first frame.
        preparePrograms: [22, 35, 48].includes(num),
      });
      activity = active = make({
        root,drum,id:num,lead,invitedBy,
        invite:toy=>{ if (world.current?.group===group && id===num) invite(toy); },
        gone:()=>world.current?.group!==group,
        paused:()=>!active || !world.ok || document.hidden || !drawer.hidden,
        visitor:() => playmates?.duck?.point() ?? friend?.position(),
        guiding:()=>!!demo,
        sky: color => { if (world.current?.group===group) world.scene.background = color == null ? day : tint.setHex(color); },
        sound: sounds.sound,
      });
      voice = sounds;
      mounted = { num,lead,activity };
      // Never hold the first toy or a room switch for optional play.
      requestAnimationFrame(() => {
        if (world.current?.group!==group || num>=48 || [3,11,14,33].includes(num)) return;
        void import('../play/antics').then(({antics})=>{
          if (world.current?.group!==group || !activity) return;
          extras=playmates=antics(num,root,group,head,world.camera,activity,wake,invite,fromTrain);
          if (extras.patch) extras.patch.button.disabled=!drawer.hidden || !active;
        }).catch(()=>{ /* The base toy still works on a partial download. */ });
      });
      failed = '';
    } catch (e) {
      if (ticket !== version || link !== location.hash) return;
      console.error('[pippop] play', e);
      const target = link;
      if (mounted) {
        active = mounted.activity;
        showChoice(mounted.num,mounted.lead);
      } else {
        clearStage();
        retry = button('Try again','play-retry',()=>select(num,lead,invitedBy),picture(num));
        el.insertBefore(retry,head);
      }
      open(num);
      if (failed === target) void retryPage(target, () => ticket === version && !drawer.hidden);
      failed = target;
    }
    frame();
    surface.removeAttribute('aria-busy');
  }

  let voice: ReturnType<typeof soundBox> | undefined;
  const ray = new T.Raycaster(), cursor = new T.Vector2(), plane = new T.Plane(new T.Vector3(0,0,1)), hit = new T.Vector3();
  // Keep taps and keyboard projections aligned with hit tests even when
  // the canvas and viewport disagree for a frame during rotation.
  function onStage(x: number,y: number,r = world.renderer.domElement.getBoundingClientRect()) {
    cursor.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);
    ray.setFromCamera(cursor,world.camera); ray.ray.intersectPlane(plane,hit);
    return {x:hit.x,y:hit.y};
  }
  const point = (e: PointerEvent) => onStage(e.clientX,e.clientY,e.type === 'pointermove' ? world.dragBounds() : undefined);
  function projectHint(h: Hint) {
    const {x,y} = project(h);
    return onStage(x,y);
  }
  // Merely passing a toy with the arrows, or loading Tickles on the
  // way to the drawer, must not replace the child's last choice.
  let remembered='';
  function keepPlace() {
    if (!active || !link || remembered===link || !drawer.hidden) return;
    remembered=link;
    remember('lastToy',link.slice('#/play/'.length));
  }
  el.addEventListener('pointerdown',e=>{
    if (e.target===surface || extras?.patch?.button.contains(e.target as Node)) keepPlace();
  },true);
  function down(p: Touch) {
    keepPlace();
    wake(); played = true; hints = 0; released = time; if (id === 36) voice?.sound('parade');
    active?.down?.(p);
  }
  surface.onpointerdown = e => {
    if (!active || !world.ok || e.button!==0 || fingers.size >= 10) return;
    surface.setPointerCapture(e.pointerId);
    stopKey();
    feedback.begin(e.pointerId,e.clientX,e.clientY);
    const start = point(e);
    const p = {...start,id:e.pointerId,key:world.hit(e.clientX,e.clientY,e.pointerType==='touch'),dx:0,dy:0,age:0,count:fingers.size+1};
    if (fingers.size) extras?.patch?.clearTracking();
    const guest = !!(extras?.down(p) || visitor?.down(p));
    fingers.set(e.pointerId,{start,point:p,time:performance.now(),moved:false,guest});
    if (guest) wake();
    else down(p);
  };
  function track(e:PointerEvent, end=false, cancelled=false) {
    const f = fingers.get(e.pointerId);
    if (!f) { if (!end && e.pointerType==='mouse') active?.hover?.(point(e)); return; }
    const v = cancelled ? f.point : point(e);
    const p = f.point;
    p.x=v.x; p.y=v.y; p.dx=p.x-f.start.x; p.dy=p.y-f.start.y;
    p.age=(performance.now()-f.time)/1000; p.count=fingers.size;
    if (p.dx*p.dx+p.dy*p.dy>.135) f.moved=true;
    if (!end) {
      // The painter already leaves a bright mark at the fingertip.
      if (id!==11) feedback.drag(e.pointerId,e.clientX,e.clientY);
      if (!f.guest && p.count===1 && f.moved) extras?.patch?.tracking(p.id,e.clientX,e.clientY);
      visitor?.move(p);
      if (!f.guest) active?.move?.(p);
      return;
    }
    feedback.end(e.pointerId);
    fingers.delete(e.pointerId); released = time; wake();
    if (cancelled || fingers.size) extras?.patch?.clearTracking();
    if (!cancelled && !f.guest && !fingers.size && f.moved && extras?.patch) {
      const src=project(f.start);
      if (extras.patch.tuck(p,e.clientX,e.clientY,src.x,src.y)) cancelled=true;
    }
    visitor?.up(p,cancelled);
    if (f.guest) { extras?.patch?.release(p,cancelled);return; }
    active?.up?.(p,cancelled);
    if (!cancelled && !f.moved && p.age<1.35) active?.tap?.(p);
  }
  surface.onpointermove = e=>track(e);
  surface.onpointerup = e=>track(e,true);
  surface.onpointercancel = surface.onlostpointercapture = e=>track(e,true,true);
  surface.oncontextmenu = e=>e.preventDefault();
  // Keyboard and assistive activation follow the same demonstration, including
  // drags. Snapshot moving hints so a lever can't chase itself as it moves.
  function pressHint() {
    if (!active || !drawer.hidden || !world.ok || fingers.size || keyboard) return;
    const aim = pointingAtDuck && extras?.duck?.invitation();
    if (aim && extras?.duck?.catch({x:aim.x,y:aim.y,id:keyId,key:'',count:1,dx:0,dy:0,age:0})) {
      wake();
      return;
    }
    const path = active.hint()?.map(projectHint) ?? [];
    const start = path[0] ?? {x:0,y:2.55};
    const v = project(start);
    const p = {...start,id:keyId,key:world.hit(v.x,v.y,true),count:1,dx:0,dy:0,age:0};
    feedback.begin(keyId,v.x,v.y);
    down(p);
    if (path.length>1 && active.move) {
      keyboard = {point:p,path};
    } else {
      feedback.end(keyId);
      active.up?.(p,false); active.tap?.(p);
    }
  }
  function stepKey(dt: number) {
    if (!keyboard || !active) return;
    const {point:p,path} = keyboard;
    p.age+=dt;
    const t=Math.min(1,p.age/.65);
    const k=t*t*(3-2*t)*(path.length-1);
    const i=Math.min(path.length-2,Math.floor(k)), a=path[i], b=path[i+1];
    p.x=a.x+(b.x-a.x)*(k-i); p.y=a.y+(b.y-a.y)*(k-i);
    p.dx=p.x-path[0].x; p.dy=p.y-path[0].y;
    if (id!==11) {
      const v=project(p);
      feedback.drag(keyId,v.x,v.y);
    }
    active.move?.(p);
    if (t===1) {
      keyboard=undefined;
      active.up?.(p,false);
      feedback.end(keyId);
      wake();
    }
  }
  surface.onclick = e => { if (e.detail === 0) pressHint(); };
  function key(e: KeyboardEvent) {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.veil')) return;
    if (e.key==='Escape') drawer.hidden ? home() : close();
    else if (e.key==='ArrowRight') next.click();
    else if (e.key==='ArrowLeft') prev.click();
    else if ((e.key==='Enter' || e.key===' ') && drawer.hidden && (e.target===surface || e.target===document.body)) {
      if (world.ok) pressHint();
      else surface.click();
    } else return;
    e.preventDefault();
  }
  function visibility() { if (document.hidden) cancel(); }
  function unmute() { if (world.renderer) primeSound(id); }
  function start(param?:string) {
    const { num, lead } = choice(param);
    void select(num,lead);
  }
  // If Home also failed to download, finish any interrupted toy switch.
  function resume() {
    if (location.hash===link && surface.hasAttribute('aria-busy')) start(link.slice('#/play/'.length));
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('hashchange',resume);
  window.addEventListener('pippop:unmute',unmute);
  window.addEventListener('keydown',key);
  window.addEventListener('blur',cancel);
  window.addEventListener('resize',cancel);
  window.addEventListener('webglcontextlost',cancel,true);
  start(ctx.param);
  if(back) open(back.num,back.shelf,back.visit);
  return {el,title:'Play',leave() {
    version++; cancel(); observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('hashchange',resume);
    window.removeEventListener('pippop:unmute',unmute);
    window.removeEventListener('keydown',key); window.removeEventListener('blur',cancel);
    window.removeEventListener('resize',cancel);
    window.removeEventListener('webglcontextlost',cancel,true);
    clearStage(); world.frameInset(0,0);
  }};
}
