import type * as THREE from 'three';

// The shared stage looks slightly down from +Z at (0, 2.02, 0). A rounded drum with
// a flat top at y=0 and radius 4.65 is supplied. Keep the main action within
// x = -4.3 to 4.3, y = 0 to 6, z = -2.2 to 2.2 (nearer = larger).
export interface PlayContext {
  id: number; // 1..55
  /** Put a related toy's picture on the handle and in the open drawer. */
  invite?(toy:number):void;
  invitedBy?:number; // Set only for an explicit tap on the arrow photo.
  lead?: number; // One-based visiting toy in Show or pet on the mobile.
  root: THREE.Group; // attach all your content here, auto disposed on exit
  drum: THREE.Group; // optional .visible = false if replacing entirely
  // Tint the background (night, underwater, etc). Omit colour to restore sky.
  sky(color?: number): void;
  // Play a Sound sample if loaded, with existing synthesized fallback
  sound(name: 'giggle' | 'sneeze' | 'duck' | 'train' | 'boing' | 'pop' | 'cat' | 'moo' | 'roar', pitch?: number): void;
  // True after leaving this activity
  gone(): boolean;
  // Live listeners should be quiet while choosing a toy or in a hidden tab.
  paused?(): boolean;
  /** Keep an idle flourish from moving a prop under the helping hand. */
  guiding?(): boolean;
  /** Centre of a passing friend, on the same plane as a touch. */
  visitor?(): Point | undefined;
}
export interface Point { x: number; y: number }
/** Supply world depth to line up the hand with a handle in front of the stage. */
export interface Hint extends Point { z?: number }
export interface Touch extends Point {
  id: number; // pointer id
  key: string; // closest visible object with userData.pick (string). '' if none
  dx: number; dy: number; // total since down
  age: number; // seconds held
  count: number; // active touches including this one
}
// All touch positions in root coordinates projected onto z=0.
// down -> move(s) -> up -> tap (for short motion). key stays as at down.
// Cancelled gestures end via up(p,true) without tap. Hover is for a mouse.
// Tick time in seconds from arrival (dt <= .05). Implement own reduced motion
// via reducedMotion() from kit, which also shortens tweens and disables confetti.
export interface Activity {
  /** Borrow Bear's crown for Duck's brief visit. */
  lendCrown?(borrowed: boolean): THREE.Object3D | undefined;
  /** A drag can reveal a new piece after touching a chest, pot or path.
   * A tap on the pocket passes -1.
   * Leave the original hit alone so release and cancellation still work. */
  pocketKey?(finger: number): string | undefined;
  /** Colour of the piece in this hand, including loose and pooled pieces.
   * With no finger, use the first available sample from the toy. */
  pocketTint?(finger?: number): number;
  /** A visiting keepsake can hitch a ride or wake a real part of this toy.
   * The pocket asks for world coordinates on each frame of the catch. */
  receive?(kind: string): {
    to(out: THREE.Vector3, step: number): void;
    onLand?(step: number): void;
    action: 'ride' | 'bite' | 'bounce' | 'drop';
    /** A borrowed treasure goes back to its stitching even if the room closes mid-flight. */
    returnToPocket?: boolean;
    /** The cart turns a delivered crop into a miniature of the current order. */
    exchangeForCone?: boolean;
    returnDelay?: number | (()=>number);
    orient?(rotation: THREE.Euler): void;
    beats?: number;
    size?: number;
  } | undefined;
  tick(t: number, dt: number): void;
  tap?(p: Touch): void;
  down?(p: Touch): void;
  move?(p: Touch): void;
  up?(p: Touch, cancelled: boolean): void;
  hover?(p: Point): void;
  // One point for a tap, two for a drag, or a short sampled curve for tracing.
  hint(): Hint[] | null;
  /** An optional second demonstration for two hands on Bear. */
  cheekHint?(): [Hint, Hint] | undefined;
  /** A toy with a first payoff can keep the guide on the toy until then. */
  canExplore?(): boolean;
  // Optional fast picking. By default traverse ctx.root. Use string userData.pick.
  targets?(): THREE.Object3D[];
  dispose?(): void; // release timers, textures, toy controllers and instanced meshes
}
