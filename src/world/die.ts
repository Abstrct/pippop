/* The same five-dot die as the button. A squash, a tumble and two
 * progressively smaller bounces. The actual match comes from the Sky. */
import * as T from 'three';
import { block, cast, joint, oval, pi, sides, tau } from './craft';
import { blob, geo, P, part, plastic, reducedMotion } from './kit';

export function jumboDie() {
  const root = new T.Group();
  root.userData.pick = 'die';
  const cushion = cast('die-bed',g=>{
    g.add(part(geo.cyl(2.718,2.684,.257,52),plastic(0xc41040),0,.24),
      part(geo.cyl(2.663,2.794,.226,52),plastic(0xffbc23),0,.129),
      part(geo.ring(2.628,.102,48),plastic(0xff416a),0,.355).rotateX(pi/2),
      part(geo.cyl(2.625,2.652,.073,52),plastic(0xff7f87),0,.351));
  });
  root.add(cushion);
  const shadow = blob(2.365);
  shadow.position.y=.391;
  const foot=shadow.scale.x;
  root.add(shadow);
  const rubber = joint(root);
  const die = cast('jumbo-die', g => {
    g.add(block(0xfffcdf,0,0,0,3.402,3.402,3.402,.537));
    // Adjacent faces 5, 3 and 1. Opposite faces add to seven.
    for(const [n,x,y] of [[5,0,0],[2,0,pi],[3,0,pi/2],[4,0,-pi/2],[1,-pi/2,0],[6,pi/2,0]]) {
      const f = joint(g);
      f.rotation.set(x,y,0);
      const pip = (a:number,b:number) => {
        const color = n===1 ? P.red : P.ink;
        const r = n===1 ? .5 : .314;
        f.add(oval(0xcad4ec,a,b,1.699,r+.047,r+.047,.04,14),
          oval(color,a,b,1.711,r,r,.079,16),
          oval(n===1 ? 0xffbbc8 : 0x5875bf,a-.073,b+.114,1.783,.081,.048,.019,8));
      };
      if(n%2) pip(0,0);
      if(n>=2) for(const side of sides) pip(.859*side,.859*side);
      if(n>=4) for(const side of sides) pip(-.859*side,.859*side);
      if(n===6) for(const side of sides) pip(.859*side,0);
    }
  }, 'plush');
  rubber.add(die);
  root.position.set(4.091,0,.9);
  let time = 1.2;
  function tick(t:number,dt:number) {
    if (!root.visible) return;
    time = reducedMotion() ? 1.2 : Math.min(1.2,time+dt);
    const k = T.MathUtils.clamp((time-.124)/.545,0,1);
    const first = Math.max(0,1-((time-.102)/.105)**2);
    const flight = Math.sin(pi*k);
    const landing = Math.max(0,1-((time-.693)/.073)**2);
    const rebound = time>.72&&time<1.07 ? Math.abs(Math.sin((time-.72)*tau/.35))*(1.07-time) : 0;
    const squash = first*.214 + landing*.151 - flight*.052;
    rubber.scale.set(1+squash*.441,1-squash,1+squash*.441);
    const jump = 2.794*flight+rebound*2;
    rubber.position.y=.39+1.701*(1-squash)+jump+.083*Math.abs(Math.sin(t*1.768));
    shadow.scale.setScalar(foot*(1-.156*jump));
    die.rotation.set(-tau*k,.432*Math.sin(t*.83)-.451+tau*k,.052*Math.sin(t*1.768));
  }
  return {root, tick, roll() { time = 0; }};
}
