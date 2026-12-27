import * as T from 'three';
import { band, cast, oval, sheet, sides, tau, turned } from './craft';
import { P, part, plastic, sharedGeometry, sharedMaterial, starGeo } from './kit';

// Highlights stay on the window when it spins. The toy remains legible
// through the centre, with the strongest reflections by the silhouette.
function film() {
  return sharedMaterial('window-film', () => new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 eye;
      varying vec3 n;
      varying float y;
      void main() {
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        n=normalMatrix*normal;
        y=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 eye;
      varying vec3 n;
      varying float y;
      void main() {
        vec3 N=normalize(n), V=normalize(eye);
        float x=cross(N,V).y;
        float edge=1.-max(0.,dot(N,V));
        float line=smoothstep(.445,.488,abs(y-.5));
        float gleam=1.-smoothstep(.020,.061,abs(x-.653-.11*y));
        gleam*=smoothstep(.22,.39,y)*(1.-smoothstep(.73,.83,y));
        float streak=1.-smoothstep(.008,.039,abs(x+.77-.046*y));
        float a=.042+.54*edge*edge+.31*line+.69*gleam+.31*streak;
        gl_FragColor=vec4(mix(vec3(.23,.78,.96),vec3(1.),min(1.,.63*line+gleam+streak)),a);
        #include <colorspace_fragment>
      }`,
  }));
}

/** Red hatbox, a transparent window and a satin bow. One copy of the
 * folded paper and ribbon geometry for every toy still being made. */
export function wrapping() {
  const tin = new T.Group();
  const drum = cast('gift-drum', g => {
    g.add(
      turned(0xef1545, [[0,.01],[.431,.01],[.47,.02],[.49,.043],[.49,.096],[.475,.13],[0,.13]], 40),
      band(0xffac16,.038,.48,.014,40),
      band(0xffd033,.127,.471,.016,40),
      turned(0xfff7da,[[.451,.126],[.446,.138],[0,.138]],32),
      band(0x94eaff,.681,.455,.009,32));
    for (let j=0; j<16; j++) {
      const a=j*tau/16;
      g.add(oval(P.cream,.489*Math.sin(a),.084,.489*Math.cos(a),.017,.017,.017,7));
    }
  });
  const top = cast('gift-cap',g => {
    g.add(turned(0xf4224b, [[0,.701],[.461,.701],[.5,.723],[.501,.808],[.49,.84],[.458,.854],[0,.854]], 40),
      band(0xffd033,.72,.486,.021,40),
      band(0xffbd22,.845,.469,.009,40));
    for (let j=0; j<16; j++) {
      const a=j*tau/16, x=Math.sin(a), z=Math.cos(a);
      if (j%2) g.add(oval(P.cream,.499*x,.784,.499*z,.017,.017,.017,7));
      else g.add(part(starGeo(),plastic(P.cream),.501*x,.781,.501*z,.083,.083,.039).rotateY(a));
    }
  });
  const clear = part(sharedGeometry('gift-window', () =>
    new T.CylinderGeometry(.46,.46,.58,40,1,true)),film(),0,.394);
  clear.castShadow = clear.receiveShadow = false;
  const bow = cast('gift-ribbon', g => {
    for (const side of sides) {
      // Curl each strip into a loop. Pinch at the knot and twist the
      // outer edge so the fold stays visible as the toy turns.
      g.add(sheet(0xffc400,24,4,(u,v)=>{
        const a=u*tau, d=(1-Math.cos(a))*.5;
        const x=.018+.306*d, y=.875+.117*d+.082*Math.sin(a);
        const w=(v-.5)*(.088+.109*d);
        return [x*side, y+w*(.14-.37*d), w+.051*Math.sin(a)];
      }), sheet(0xffb307,9,6,(u,v) => {
        const t=u*(1-.19*Math.min(v,1-v)*2);
        return [side*(.23*t+.125*(v-.5)), .857+.029*(1-t)**2+.008*Math.sin(v*tau),
          .36*t-.078*(v-.5)];
      }));
    }
    g.add(oval(0xffba05,0,.92,0,.091,.083,.096,16),
      oval(0xfff392,-.028,.95,.078,.031,.018,.012,8));
  },'silk');
  const lid = new T.Group();
  lid.add(top,bow);
  tin.add(drum,clear,lid);
  return {
    tin,
    tick(t:number, picked:boolean, rock:number) {
      // The lid lifts just enough to see inside on the turntable.
      const lift = picked ? .17 + .017 * Math.sin(t * 2.6) : 0;
      lid.position.y = lift + .071 * Math.abs(rock);
      lid.rotation.z = rock * .135;
      bow.rotation.y = Math.sin(t * 2.1) * .074 + rock * .28;
    }
  };
}
