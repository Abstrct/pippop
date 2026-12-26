import { audio } from '../core/audio';
import { live } from '../chain/live';
import { readBlow } from '../game/war';
import { P, confetti, glass, reducedMotion } from '../world/kit';
import { makeToy } from '../world/toys';
import { arc, at, box, button, clamp, disc, orb, pi, ring, star, V } from './network-kit';
import { ricochet } from './network-track';
import { dial, detail, maple, screw } from './network-finish';
import type { Activity, PlayContext } from './types';

type Landing = 'bear' | 'miss' | 'bubble';
export function bonkDemo(ctx: PlayContext): Activity {
  const { root } = ctx;
  const bear = makeToy(1);
  const home = new V(2.73, .52, -.13);
  bear.root.position.copy(home);
  bear.root.scale.setScalar(2.63);
  bear.root.rotation.y = -.43;
  bear.root.userData.pick = 'bear';
  root.add(bear.root);
  disc(root, P.plum, home.x, .216, home.z, 1.36, .43, 1.46);
  disc(root, P.sun, home.x, .469, home.z, 1.31, .1);
  for (const s of [-1, 0, 1]) star(root, home.x + .67 * s, .226, home.z + 1.4 - .17 * s * s, .282);
  const shield = orb(root, P.plum, 2.51, 2.49, 0, 1.77, 2.2, 1.66);
  shield.material = glass(0xa971ff, .49);
  shield.visible = false;

  const track = ricochet(root);
  const wood = maple();
  track.root.position.set(-.81, 1.86, .46);
  track.root.scale.setScalar(1.06);
  for (const x of [-2.5, -.95, .47]) {
    disc(root, 0x00b9ba, x, .88, .46, .115, 1.76);
    disc(root, P.ink, x, .108, .46, .324, .23, .412);
    disc(root, P.cream, x, 1.49, .46, .18, .13);
  }
  box(root, P.ink, -1.07, 1.56, .46, 3.38, .206, .52).material = wood;
  detail(root, 'bonk', p => {
    for (const x of [-2.5, -.95, .47]) {
      screw(p, x,1.561,.721,.083);
      for (const y of [.275,1.19]) disc(p,P.sun,x,y,.46,.162,.115);
    }
    for (let i=0;i<6;i++) disc(p, P.cream,-3.39,.396+i*.25,-.65,.249-i*.013,.121);
  });
  const pressure = dial(root, -3.39, 1.348, -.38, .453);
  const launcher = at(root, -3.39, 2.33, -.65, 'launch');
  disc(root, P.blue, -3.39, 1.115, -.65, .16, 2.23, .26);
  disc(root, P.sky, -3.39, .11, -.65, .543, .23, .633);
  launcher.rotation.z = -.28;
  disc(launcher, P.blue, 0, .316, 0, .48, 1.26, .6);
  orb(launcher, P.blue, 0, -.27, 0, .586);
  ring(launcher, P.sun, 0, .948, 0, .486, .111).rotation.x = pi / 2;
  disc(launcher, P.ink, 0, .952, 0, .441, .034);
  star(launcher, 0, .418, .54, .543);
  detail(launcher, 'launcher', p => {
    disc(p,P.sky,0,-.124,0,.606,.133,.614);
    disc(p,P.red,0,.756,0,.521,.102,.528);
    for (let i=-2;i<=2;i++) {
      const a=i*.5;
      orb(p,P.sun,.603*Math.sin(a),-.124,.603*Math.cos(a),.046);
    }
  });
  const cap = button(root, -1, 0, 2.55, 'launch');
  cap.parent!.scale.setScalar(1.41);
  const ball = orb(root, 0xfe4266, 0, 0, 0, .336);
  ring(ball,P.cream,0,0,0,.971,.063).rotation.x = 1.14;
  const from = new V(-3.07, 3.49, -.65), end = new V();
  const still = reducedMotion();
  let progress = 1.4, demo = 0, press = 0, outcome: Landing = 'bear', queued: Landing | undefined;
  ball.position.copy(from);
  function launch(aim: Landing) {
    press = 1;
    if (progress < 1) { queued = aim; audio.chime('tap'); return; }
    progress = 0; outcome = aim;
    end.set(aim === 'bubble' ? .97 : 2.51, aim === 'miss' ? 4.93 : 3.02, .91);
    audio.chime('pop');
  }
  const off = live.onTx(tx => {
    if (document.hidden || still) return;
    const attack = tx.events.find(e => e.type === 'EventAttack');
    if (!attack) return;
    const shot = readBlow(attack.data, tx.hash, () => undefined)?.shots[0];
    if (shot) launch(shot.evaded ? 'miss' : shot.blockerId ? 'bubble' : 'bear');
  });
  return {
    hint: () => [{ x: -1, y: .12 }],
    tap(p) { launch(p.key === 'bear' ? 'bear' : (['bear', 'miss', 'bubble'] as const)[demo++ % 3]); },
    tick(t, dt) {
      const last = progress;
      progress = Math.min(1.4, progress + dt * (still ? 3.4 : .47));
      press = Math.max(0, press - dt * 3);
      pressure.rotation.z = 1.068 - 2.49 * arc(clamp(progress * 2.16));
      cap.position.y = .18 - .16 * arc(press);
      if (still) t = 0;
      bear.tick(t, dt);
      shield.visible = outcome === 'bubble' && progress > .64 && progress < 1.18;
      if (!still) {
        const miss = outcome === 'miss' ? arc(clamp((progress - .72) * 2)) : 0;
        bear.root.rotation.z = -.22 * miss;
        launcher.position.y = 2.33 - .34 * arc(clamp(progress * 8));
        bear.root.position.y = home.y + .64 * arc(clamp((progress - 1) * 3.7));
      }
      if (last < 1 && progress >= 1) {
        if (outcome === 'bear') bear.squash(1.3);
        audio.chime(outcome === 'bear' ? 'bonk' : outcome === 'miss' ? 'whoosh' : 'hug');
        confetti(root, end, { stars: true, n: 32, power: 2.5 });
      }
      if (progress <= 1) {
        track.run(ball, from, end, still ? 1 : progress);
      } else if (progress < 1.367 && !still) {
        const k = clamp((progress - 1) * 2.73);
        // Reset the catch as the ball flies home, without replaying its sounds.
        if (last <= 1.2 && progress > 1.2) track.run(ball, from, end, 0);
        ball.position.lerpVectors(end, from, k);
        ball.position.y += 1.65 * arc(k);
      } else {
        if (last < 1.367) track.run(ball, from, end, 0);
        ball.position.copy(from);
        ball.position.y += .067 * Math.sin(t * 4);
        if (queued) { const next = queued; queued = undefined; launch(next); }
      }
    },
    dispose() { off(); wood.map?.dispose(); bear.dispose(); },
  };
}
