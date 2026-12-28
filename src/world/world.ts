/* One sky for the whole toy box. A single renderer lives behind every screen: the clouds, the
 * floating sparkles and the sun never go away; each screen brings its own stage (a play mat, the
 * crib mobile, the fridge…) which pops in while the last one floats off. Drag spins the stage like a
 * lazy susan; a tap picks a toy. */
import * as THREE from 'three';
import { studio } from './studio';
import { backdrop } from './clouds';
import { setTweenFrames, stepTweens, tween, ease, disposeTree, reducedMotion, releaseGraphics, trimGeometry, preparePickBounds } from './kit';

/** A packed crowd can still be touched on its exact, moving moulds. */
export const PICK_ONLY = 1;

export interface Stage {
  group: THREE.Group;
  /** Where the camera likes to sit for this stage, and what it looks at. */
  view: { pos: THREE.Vector3; look: THREE.Vector3; fov?: number; /** world units that must fit across the screen */ fitWidth?: number; /** …and up and down, in the space the page leaves open */ fitHeight?: number };
  /** Drag turns the stage (true), or nothing. */
  spin?: boolean;
  /** Angle turned by the finger, excluding inertia. */
  onTurn?(radians: number): void;
  /** A grabbed prop may use the drag instead of turning the stage. */
  grab?(id:string, x:number, y:number): { move(dx:number,dy:number):void; release(cancelled:boolean):void } | undefined;
  /** One-shot alignment with screen artwork after fitting the first camera. */
  onFit?(camera: THREE.PerspectiveCamera): void;
  /** Keep a still frame behind a covering panel until play resumes. */
  paused?(): boolean;
  /** In quiet guest rooms we can draw less often between visits to the controls. */
  idlePacing?: boolean;
  tick(t: number, dt: number): void;
  /** Objects that can be tapped; each carries userData.pick (an id) on itself or a parent. */
  pickables(): THREE.Object3D[];
  /** A crowded stage can resolve a fingertip near a toy's centre
   * before the ray meets foreground scenery. */
  touchTarget?(x:number, y:number, rect:DOMRect, camera:THREE.Camera): { id:string; point:THREE.Vector3 } | null;
  /** Instanced picking: an InstancedMesh and its ids. */
  instancedPick?(mesh: THREE.InstancedMesh, index: number): string | null;
  onPick?(id: string | null, point?: THREE.Vector3): void;
  /** An entirely local play surface can respond to each finger as it
   * passes over a button. A sweep never becomes a selection on release. */
  sweep?(id: string): void;
  onSwipe?(direction: -1 | 1): void;
  onHover?(id: string | null): void;
  /** A safe, local toy for the helping hand to point at. */
  guide?(): THREE.Vector3 | null;
  dispose(): void;
}

class World {
  renderer!: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  private stage: Stage | null = null;
  private frozen = false;
  private preparePrograms = true;
  private idleAt = 0;
  private drawnAt = 0;
  private wake = () => { this.idleAt = performance.now() + 10_000; };
  private timer = new THREE.Timer();
  private t = 0;
  private canvas!: HTMLCanvasElement;
  private dragRect?: DOMRect;
  private width = 0;
  private height = 0;
  private goal = new THREE.Vector3();
  private snapCamera = false;
  private camLook = new THREE.Vector3();
  private camGoal = { pos: new THREE.Vector3(0, 6, 14), look: new THREE.Vector3(0, 1, 0) };
  private zoom = 1;
  private shake = 0;
  private sky!: ReturnType<typeof backdrop>;

  ok = false;
  /** Keep the stage centred in the open space between panels (pixels left of centre). */
  private frameX = 0;

  mount(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ray.layers.enable(PICK_ONLY);
    // Our sky and printed toys both need a working 2D canvas, even on
    // devices that can still create a WebGL context.
    let brush;
    try {
      brush = document.createElement('canvas').getContext('2d', { alpha: false });
      if (!brush) throw new Error('No 2D canvas');
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) { setTweenFrames(false); console.warn('[pippop] no graphics', e); return; }
    this.ok = true;
    const r = this.renderer;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.08;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;

    this.scene.fog = new THREE.Fog(0xcdeefc, 40, 150);
    this.sky = backdrop(this.scene, brush);
    // The prefiltered environment needs a renderable half-float target.
    // Leave the key, fill and room light on lower capability WebGL devices.
    const reflections = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    if (reflections) {
      this.scene.environment = studio();
      this.scene.environmentIntensity = .57;
    }
    const hemi = new THREE.HemisphereLight(0xfffbec, 0xe3e0ff, reflections ? .84 : 1.89); this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff7ed, 2.31);
    sun.position.set(-6, 11, 5); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048);
    sun.shadow.radius = 3; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 50; sc.updateProjectionMatrix();
    this.scene.add(sun); this.scene.add(sun.target);
    const fill = new THREE.DirectionalLight(0xd2efff, 1.25); fill.position.set(6, 5, -6); this.scene.add(fill);

    this.camera.position.copy(this.camGoal.pos);
    this.resize();
    this.timer.connect(document);
    window.addEventListener('resize', () => this.resize());
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('webglcontextlost', () => {
      this.ok = false;
      setTweenFrames(false);
      this.cancelGesture(); this.hover(null);
      releaseGraphics(this.scene);
    });
    // Three's own listener has rebuilt its context by the time we run.
    canvas.addEventListener('webglcontextrestored', () => {
      this.wake();
      this.ok = true;
      setTweenFrames(true);
      this.frozen = false;
      this.resize();
      this.timer.reset();
      this.qAt = this.qLast = performance.now();
      this.qFrames = this.qSlow = this.qGood = 0;
      r.shadowMap.needsUpdate = true;
    });
    this.wire();
    r.setAnimationLoop(time => this.frame(time));
  }

  private resize() {
    this.dragRect = undefined;
    if (!this.ok) return;
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    // Cap the multisampled 3D surface, leaving all DOM controls and labels at native resolution.
    const pixels = matchMedia('(pointer: coarse)').matches ? 2_100_000 : 4_200_000;
    const full = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(pixels / (w * h)));
    const ratio = this.quality >= 2 ? full * 0.8 : full;
    const resized = this.width !== w || this.height !== h;
    if (!resized && ratio === this.renderer.getPixelRatio()) return;
    if (resized) this.wake();
    this.frozen = false;
    this.width = w; this.height = h;
    this.renderer.setDrawingBufferSize(w, h, ratio);
    this.sky.resize(w, h, this.renderer.getPixelRatio());
    this.camera.aspect = w / Math.max(1, h);
    // a tall phone screen backs the camera off so the stage still fits across
    this.camera.updateProjectionMatrix();
  }

  /* ── stages ── */
  private stopEntrance?: () => void;
  private finishExit?: () => void;
  /** Bring in a new stage; the old one floats off into the sky. */
  use(next: Stage | null, o: { instant?: boolean; preparePrograms?: boolean } = {}) {
    this.wake();
    const old = this.stage, instant = o.instant || reducedMotion() || !this.ok;
    this.stopEntrance?.();
    this.stopEntrance = undefined;
    // Rapid paging can otherwise leave several retiring rooms in the same sky.
    this.finishExit?.();
    this.cancelGesture();
    this.hoverId = null;
    this.frozen = false;
    if (this.canvas) this.canvas.style.cursor = next?.spin ? 'grab' : 'default';
    this.stage = next;
    if (o.preparePrograms) this.preparePrograms = true;
    this.snapCamera = !!next && instant;
    if (this.ok) this.renderer.shadowMap.needsUpdate = true;
    if (old) {
      const g = old.group;
      const y0 = g.position.y, s0 = g.scale.x, a0 = g.rotation.y;
      const done = () => {
        this.finishExit = undefined;
        this.scene.remove(g); disposeTree(g); old.dispose();
      };
      if (instant || s0 < 0.01) done();
      else {
        const stop = tween(0.6, (k) => { g.position.y = y0 + k * 9; g.scale.setScalar(s0 * (1 - k * 0.7)); g.rotation.y = a0 + k; }, { ease: ease.inOut, done });
        this.finishExit = () => { stop(); done(); };
      }
    }
    if (next) this.scene.add(next.group);
    trimGeometry(this.scene);
    if (!next) return;
    const g = next.group;
    const f0 = this.camera.fov, f1 = next.view.fov ?? 42;
    const enter = (k: number) => {
      g.scale.setScalar(Math.max(0.001, ease.back(k)));
      if (f0 !== f1) { this.camera.fov = f0 + (f1 - f0) * ease.out(k); this.camera.updateProjectionMatrix(); }
    };
    enter(instant ? 1 : 0);
    if (!instant) this.stopEntrance = tween(0.9, enter, { ease: ease.lin, delay: old ? 0.25 : 0 });
    this.aim(next.view.pos, next.view.look);
    this.zoom = 1;
  }
  get current() { return this.stage; }
  /** A new framing, such as stepping from the gift to a card, starts at the fitted distance. */
  resetZoom() { this.zoom = 1; this.pinch = null; }
  /** Move the camera's resting spot (a stage changes what it wants to show). */
  aim(pos: THREE.Vector3, look: THREE.Vector3, snap = false) {
    this.camGoal.pos.copy(pos); this.camGoal.look.copy(look);
    if (snap) this.snapCamera = true;
  }
  rumble(power = 0.5) { if (!reducedMotion()) this.shake = Math.max(this.shake, power); }
  /** Give a spinnable stage a push, as a finger dragging across it would (the helping hand's demo). */
  nudge(v = 0.05) { if (this.stage?.spin && !reducedMotion() && !this.pointers.size) this.spinV = v * 60; }
  frame0(px: number) { this.frameX = px; this.frozen = false; this.fitPaper(); }
  /** Page furniture covering the top and bottom of the screen (px): the stage is centred, and fitted,
   * in the space between. */
  private inset = { top: 0, bottom: 0 };
  frameInset(top: number, bottom: number) {
    this.inset = { top: Math.max(0, top), bottom: Math.max(0, bottom) };
    // A panel observer may finish refitting the camera one frame after rotation.
    this.frozen = false;
    this.fitPaper();
  }
  private paper: HTMLElement | null = null;
  /** The paper toy gets the same space as a fitted 3D stage. */
  fitPaper(el = this.paper) {
    this.paper = el;
    if (!el) return;
    el.style.inset = [this.inset.top, Math.max(0, 2*this.frameX), this.inset.bottom, Math.max(0, -2*this.frameX)]
      .map(px => px + 'px').join(' ');
  }

  /* ── input: drag to spin, tap to pick, wheel to zoom ── */
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private down: { x: number; y: number; id: number; slop: number; drag: boolean; lastX: number; lastTime: number } | null = null;
  private grip?: ReturnType<NonNullable<Stage['grab']>>;
  private spinV = 0; // radians per second
  private hoverId: string | null = null;
  private pendingHover: PointerEvent | null = null;
  private pinch: { d: number; z: number } | null = null;
  private pointers = new Map<number, { x: number; y: number }>();
  private sweeps = new Map<number,{ x:number; y:number; last:string; play:(id:string)=>void }>();

  private cancelGesture() {
    this.grip?.release(true); this.grip=undefined;
    this.pointers.clear();
    this.sweeps.clear();
    this.down = this.pinch = this.pendingHover = null;
    this.spinV = 0;
  }
  private hover(id: string | null) {
    this.pendingHover = null;
    if (id === this.hoverId) return;
    this.hoverId = id;
    this.stage?.onHover?.(id);
    this.canvas.style.cursor = id ? 'pointer' : this.stage?.spin ? 'grab' : 'default';
  }
  private separation() {
    const [a, b] = this.pointers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  private wire() {
    // A story button can wake the stage just as surely as a finger on the glass.
    for (const event of ['pointerdown','pointermove','pointerup','pointercancel','wheel','keydown','keyup','click','focusin','resize','pageshow']) {
      window.addEventListener(event, this.wake, { capture: true, passive: true });
    }
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', this.wake);
    const el = this.canvas;
    const zoomTo = (z: number) => { this.zoom = THREE.MathUtils.clamp(z, 0.6, 1.5); };
    el.style.touchAction = 'none';
    // A world tap is handled in pointerup. On touch screens the subsequent
    // compatibility click can land on a brand-new control under that finger.
    // Only cancel the default click of touches that began on the canvas.
    el.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive:false });
    el.addEventListener('pointerdown', (e) => {
      if (!this.ok || e.button !== 0) return;
      const { clientX: x, clientY: y, pointerId: id } = e;
      el.setPointerCapture(id);
      const play = this.stage?.sweep;
      if (play && !this.pointers.size) {
        this.hover(null);
        const last = this.hit(x,y,e.pointerType==='touch');
        this.sweeps.set(id,{x,y,last,play});
        if (last) play(last);
        return;
      }
      this.pointers.set(id, { x, y });
      this.pendingHover = null;
      this.spinV = 0; // A finger catches a spinning mat immediately.
      // Once two fingers land, neither one can trigger a tap, even after the other lifts.
      this.pinch = this.pointers.size === 2 ? { d: this.separation(), z: this.zoom } : null;
      this.down = this.pointers.size === 1 && e.isPrimary
        ? { x, y, id, slop: e.pointerType === 'touch' ? 14 : 7, drag: false, lastX: x, lastTime: e.timeStamp }
        : null;
      this.grip?.release(true); this.grip=undefined;
      const touch = e.pointerType==='touch';
      if (this.down && this.stage?.grab) {
        // Share the first hit. A resting finger needn't raycast the
        // same scene again for hover on the following frame.
        const target=this.hit(x,y,touch);
        this.grip=this.stage.grab(target,x,y);
        if (touch) this.hover(target || null);
      }
      // While a finger rests on a toy, let moving targets slow down just as they do under a mouse.
      else if (touch) {
        if (this.down) this.pendingHover = e;
        else this.hover(null);
      }
    });
    el.addEventListener('pointermove', (e) => {
      const stroke=this.sweeps.get(e.pointerId);
      if (stroke) {
        const x=e.clientX,y=e.clientY;
        if(stroke.play!==this.stage?.sweep || Math.hypot(stroke.x-x,stroke.y-y)<6) return;
        stroke.x=x; stroke.y=y;
        const id=this.hit(x,y,false);
        if (id && id!==stroke.last) { stroke.last=id; stroke.play(id); }
        return;
      }
      const p = this.pointers.get(e.pointerId);
      if (!p) {
        // Coalesce high-frequency mouse moves into a single raycast per frame.
        if (e.pointerType === 'mouse' && !this.pointers.size && !this.sweeps.size) this.pendingHover = e;
        return;
      }
      p.x = e.clientX; p.y = e.clientY;
      if (this.pinch) { zoomTo(this.pinch.z * this.pinch.d / this.separation()); return; }
      const d = this.down;
      if (!d || d.id !== e.pointerId) return;
      if (!d.drag) {
        if (Math.hypot(p.x - d.x, p.y - d.y) <= d.slop) return;
        d.drag = true;
        this.hover(null);
      }
      if (this.grip) { this.grip.move(p.x-d.x,p.y-d.y); return; }
      if (!this.stage?.spin) return;
      const angle = (p.x - d.lastX) * 0.008;
      this.stage.group.rotation.y += angle;
      this.stage.onTurn?.(angle);
      this.spinV = THREE.MathUtils.clamp(angle * 1000 / Math.max(8, e.timeStamp - d.lastTime), -5, 5);
      d.lastX = p.x; d.lastTime = e.timeStamp;
    });
    const up = (e: PointerEvent) => {
      if (this.sweeps.delete(e.pointerId)) return;
      if (!this.pointers.delete(e.pointerId)) return;
      if (e.pointerType === 'touch') this.hover(null);
      this.pinch = null;
      const d = this.down; this.down = null;
      if (!d || d.id !== e.pointerId) return;
      this.grip?.release(e.type!=='pointerup'); this.grip=undefined;
      if (e.type !== 'pointerup' || e.timeStamp - d.lastTime > 90) this.spinV = 0;
      if (e.type !== 'pointerup') return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (d.drag || Math.hypot(dx, dy) > d.slop) {
        if (!this.stage?.spin && Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.4)) this.stage?.onSwipe?.(dx < 0 ? 1 : -1);
        return;
      }
      const hit = this.pickAt(e.clientX, e.clientY, e.pointerType === 'touch');
      this.stage?.onPick?.(hit?.id ?? null, hit?.point);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('pointerleave', () => this.hover(null));
    window.addEventListener('blur', () => { this.cancelGesture(); this.hover(null); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.cancelGesture(); this.hover(null); }
      else { this.wake(); this.frozen = false; }
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const pixels = e.deltaY * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? this.height : 1);
      zoomTo(this.zoom * Math.exp(THREE.MathUtils.clamp(pixels * (e.ctrlKey ? 0.008 : 0.001), -0.2, 0.2)));
    }, { passive: false });
  }
  hit(x: number, y: number, touch: boolean) {
    return this.ok ? this.pickAt(x, y, touch)?.id ?? '' : '';
  }
  private pickAt(cx: number, cy: number, touch = false) {
    const st = this.stage;
    if (!st || st.group.scale.x < 0.1) return null;
    const r = this.canvas.getBoundingClientRect();
    if (touch && st.touchTarget) {
      const toy = st.touchTarget(cx, cy, r, this.camera);
      if (toy) return toy;
    }
    // Ignore scenery before tracing any rays. A fingertip can need five
    // probes, and none of them should visit every triangle of the drum.
    // Keep invisible *materials*: some are deliberately generous handles.
    const list: THREE.Object3D[] = [];
    for (const root of st.pickables()) {
      let parent = root.parent;
      while (parent?.visible) parent = parent.parent;
      if (parent) continue;
      root.traverseVisible(o => {
        if (o.raycast === THREE.Object3D.prototype.raycast) return;
        if (!(o as THREE.InstancedMesh).isInstancedMesh || !st.instancedPick) {
          let owner: THREE.Object3D | null = o;
          while (owner && owner.userData.pick == null) owner = owner.parent;
          if (!owner) return;
        }
        preparePickBounds(o);
        list.push(o);
      });
    }
    if (!list.length) return null;
    const cast = (x: number, y: number) => {
      this.ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(this.ndc, this.camera);
      for (const h of this.ray.intersectObjects(list, false)) {
        const im = h.object as THREE.InstancedMesh;
        if (im.isInstancedMesh && h.instanceId != null && st.instancedPick) {
          const id = st.instancedPick(im, h.instanceId);
          if (id != null) return { id, point: h.point };
          continue;
        }
        let o: THREE.Object3D | null = h.object;
        while (o && o.userData.pick == null) o = o.parent;
        if (o) return { id: String(o.userData.pick), point: h.point };
      }
      return null;
    };
    const direct = cast(cx, cy);
    if (direct || !touch) return direct;
    // A small finger can just miss an edge. Only help when the nearby target is unambiguous.
    let nearby = null;
    for (const [dx, dy] of [[0, -11], [0, 11], [-11, 0], [11, 0]]) {
      const hit = cast(cx + dx, cy + dy);
      if (!hit) continue;
      if (nearby && nearby.id !== hit.id) return null;
      nearby = hit;
    }
    return nearby;
  }
  /** Where a world point sits on the page (for words and buttons that follow a toy). */
  toScreen(v: THREE.Vector3): { x: number; y: number; behind: boolean } {
    const p = v.clone().project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, behind: p.z > 1 };
  }

  /** Fingers moving together share one layout read, even if their
   * individual trails change the DOM between pointer events. */
  dragBounds() {
    return this.dragRect ??= this.canvas.getBoundingClientRect();
  }
  private frame(time: number) {
    this.dragRect = undefined;
    if (!this.ok || document.hidden) return;
    this.timer.update();
    // Redraw once after a resize, room change or restored WebGL context.
    // The browser can reuse that frame while the child browses pictures.
    const paused = this.stage?.paused?.() ?? false;
    if (this.frozen && paused) return;
    this.frozen = paused;
    const dt = Math.min(0.05, this.timer.getDelta());
    const reduced = reducedMotion();
    if (reduced || paused) this.spinV = this.shake = 0;
    else this.t += dt;
    const t = reduced ? 0 : this.t;
    if (this.pendingHover) this.hover(this.pickAt(this.pendingHover.clientX, this.pendingHover.clientY)?.id ?? null);
    if (!paused) stepTweens(performance.now());
    this.sky.tick(t);
    // the stage's own life, and the lazy-susan coast
    const st = this.stage;
    if (st && !paused) {
      if (st.spin && !this.pointers.size && Math.abs(this.spinV) > 0.001) {
        const coast = Math.exp(-4.3 * dt);
        st.group.rotation.y += this.spinV * (1 - coast) / 4.3;
        this.spinV *= coast;
      }
      try { st.tick(t, dt); } catch (e) { console.error(e); }
    }
    // camera eases to its goal, with a little float
    const goal = this.goal.copy(this.camGoal.pos).sub(this.camGoal.look).multiplyScalar(this.zoom * this.fitFactor()).add(this.camGoal.look);
    goal.y += Math.sin(t * 0.4) * 0.08;
    const follow = paused || reduced || this.snapCamera ? 1 : 1 - Math.exp(-3.2 * dt);
    this.snapCamera = false;
    this.camera.position.lerp(goal, follow);
    this.camLook.lerp(this.camGoal.look, follow);
    if (this.shake > 0.001) { this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.3; this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.3; this.shake *= Math.pow(0.88, dt * 60); }
    this.camera.lookAt(this.camLook);
    // shift the view so the stage sits in the open space between the panels
    const offY = Math.round((this.inset.bottom - this.inset.top) / 2);
    const v = this.camera.view;
    if (this.frameX || offY) {
      if (!v?.enabled || v.offsetX !== this.frameX || v.offsetY !== offY || v.width !== this.width || v.height !== this.height)
        this.camera.setViewOffset(this.width, this.height, this.frameX, offY, this.width, this.height);
    } else if (v?.enabled) this.camera.clearViewOffset();
    // Pace only the expensive render. Keep time, hits and the moving parts
    // above in step with every animation frame, even at rest. Leave a little
    // tolerance for the browser's rounded 16.67 ms refresh timestamps.
    const idle = !!st?.idlePacing && !paused && time >= this.idleAt && !this.pointers.size && !this.sweeps.size;
    if (idle && time - this.drawnAt < (reduced ? 200 : 1000 / 30) - 1) return;
    this.drawnAt = time;
    if (!paused) this.govern(idle);
    if (st?.onFit) {
      this.camera.updateMatrixWorld();
      st.onFit(this.camera);
      st.onFit = undefined;
    }
    // Submit programs together for first paint and complex new casts. In particular,
    // WebKit can link them in parallel before the first uniform lookup.
    if (this.preparePrograms && st) {
      this.preparePrograms = false;
      this.renderer.compile(this.scene, this.camera);
    }
    this.renderer.render(this.scene, this.camera);
  }

  /* ── keeping it smooth: when frames start to drop (a slower browser, a small phone, a busy room)
   * the shadows are redrawn every third frame instead of every frame, and if that is not enough the
   * picture is drawn a little smaller; when all is smooth again it steps back up. ── */
  private quality = 0;
  private qAt = performance.now();
  private qFrames = 0;
  private qSlow = 0;
  private qLast = performance.now();
  private qTick = 0;
  private qGood = 0;
  private govern(idle: boolean) {
    const now = performance.now(), dt = now - this.qLast; this.qLast = now;
    const r = this.renderer;
    if (this.quality > 0) { r.shadowMap.autoUpdate = false; if (++this.qTick % 3 === 0) r.shadowMap.needsUpdate = true; }
    // Deliberately spaced draws tell us nothing about the device's speed.
    if (idle || document.hidden || dt > 250) { this.qAt = now; this.qFrames = this.qSlow = this.qGood = 0; return; }
    this.qFrames++; if (dt > 22) this.qSlow++;
    if (now - this.qAt < 2500) return;
    const slow = this.qSlow / Math.max(1, this.qFrames);
    const was = this.quality;
    // down quickly, up slowly (four smooth windows in a row), so it never flickers between the two
    this.qGood = slow < 0.02 ? this.qGood + 1 : 0;
    if (slow > 0.12 && this.quality < 2) this.quality++;
    else if (this.qGood >= 4 && this.quality > 0) { this.quality--; this.qGood = 0; }
    if (this.quality !== was) {
      if (this.quality === 0) { r.shadowMap.autoUpdate = true; }
      this.resize();
    }
    this.qAt = now; this.qFrames = this.qSlow = 0;
  }
  /** How much further back the camera stands so the stage's width fits across this screen. */
  private fitFactor() {
    const a = this.camera.aspect, st = this.stage;
    const fw = st?.view.fitWidth;
    // close-ups (the camera aimed at one toy) keep their own distance; only the room's view fits the width
    if (!fw || !st || st.view.pos.distanceTo(this.camGoal.pos) > 0.01) return a >= 1.2 ? 1 : 1 + (1.2 - a) * 0.6;
    const tv = Math.tan((this.camera.fov * Math.PI) / 360);
    let need = fw / (2 * tv * a);
    // the height has to fit in what the page leaves open, not the whole screen
    const fh = st.view.fitHeight, H = this.height || 1;
    if (fh) { const open = Math.max(0.2, (H - this.inset.top - this.inset.bottom) / H); need = Math.max(need, fh / (2 * tv * open)); }
    const base = this.camGoal.pos.distanceTo(this.camGoal.look);
    return Math.max(1, need / Math.max(1, base));
  }
}

export const world = new World();
