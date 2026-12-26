/* A painted cyclorama behind the toys. Bake the cloud banks once per aspect ratio so zooming or
 * fitting a room can't bring a cloud in front of a toy. All the moving glints share one draw. */
import * as THREE from 'three';

function paint(c: HTMLCanvasElement, w: number, h: number) {
  c.width = w; c.height = h;
  const x = c.getContext('2d', { alpha: false })!;
  const u = Math.min(w, h);
  const sky = x.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#40b8fb');
  sky.addColorStop(.48, '#78dcff');
  sky.addColorStop(.83, '#c3f5ff');
  sky.addColorStop(1, '#ffeccb');
  x.fillStyle = sky; x.fillRect(0, 0, w, h);
  const sun = x.createRadialGradient(.5*w,.55*h,0,.5*w,.55*h,.68*h);
  sun.addColorStop(0, '#fffce99c'); sun.addColorStop(1, '#fffde400');
  x.fillStyle = sun; x.fillRect(0, 0, w, h);

  // Soft flat-bottomed clouds. A translucent lip of light along the top of each one.
  function puff(cx: number, cy: number, r: number, alpha: number, flip = false) {
    x.save(); x.translate(cx*w, cy*h); x.scale((flip ? -1 : 1)*u*r, u*r);
    x.globalAlpha = alpha;
    const g = x.createLinearGradient(0,-.48,0,.06);
    g.addColorStop(0,'#fff'); g.addColorStop(.66,'#f2feff'); g.addColorStop(1,'#c9edff');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(-.75,0);
    x.bezierCurveTo(-1.04,0,-1,-.24,-.73,-.23);
    x.bezierCurveTo(-.72,-.43,-.54,-.51,-.39,-.45);
    x.bezierCurveTo(-.27,-.81,.28,-.77,.33,-.34);
    x.bezierCurveTo(.48,-.46,.71,-.36,.74,-.22);
    x.bezierCurveTo(1.05,-.19,1.05,0,.76,0); x.fill();
    x.restore();
  }
  puff(.035,.31,.21,.82);
  puff(.985,.225,.19,.85,true);
  puff(.18,.415,.093,.56,true);
  puff(.84,.36,.083,.57);
  puff(.93,.57,.21,.72,true);
  puff(.045,.61,.134,.57);
  // Scalloped drifts frame the stage, in three increasingly bright planes.
  function bank(y: number, radius: number, phase: number, light: string, shade: string) {
    const r = Math.min(.21*h, Math.max(.85*u,.85*h) * radius);
    const g = x.createLinearGradient(0,h*y-r*1.65,0,h*y+.35*r);
    g.addColorStop(0,light); g.addColorStop(1,shade);
    x.fillStyle = g;
    x.beginPath();
    for (let i = 0, px = -.1*r; px < w+r; i++, px += 1.12*r) {
      const lift = Math.min(1, Math.pow(2*px/w-1,2));
      const cy = h*y + r*(.22*Math.sin(i*2.24+phase)-lift);
      const size = r*(1+.17*Math.cos(i*3.7+phase));
      x.moveTo(px-size,h);
      x.arc(px,cy,size, Math.PI,2*Math.PI);
      x.lineTo(px+size,h);
      x.closePath();
    }
    x.fill();
  }
  bank(.92,.14,2,'#e2faff','#b6e7ff');
  bank(1.02,.16,1,'#fffeff','#d2efff');
  bank(1.098,.14,3,'#fff','#ebf9ff');
}

export function backdrop(scene: THREE.Scene) {
  const c = document.createElement('canvas');
  const sky = new THREE.CanvasTexture(c);
  sky.colorSpace = THREE.SRGBColorSpace;
  sky.generateMipmaps = false; sky.minFilter = THREE.LinearFilter;
  scene.background = sky;
  const n = 84, positions = new Float32Array(3*n);
  for (let i = 0; i < n; i++) {
    positions[3*i] = ((i*.618 + .147) % 1)*2-1;
    positions[3*i+1] = ((i*.437 + .222) % 1)*2-1;
    positions[3*i+2] = i;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions,3));
  const uniforms = { time: { value: 0 }, size: { value: 1 } };
  const spark = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float time, size;
      varying float glow, star;
      void main(){
        float seed = position.z;
        star = step(3.5, mod(seed,5.0));
        float p = seed*12.5 + time*.3;
        glow = .65+.35*sin(time*1.5+seed*1.7);
        vec2 pos = position.xy + vec2(.013*sin(p), .028*cos(p));
        gl_Position = vec4(pos, .99999, 1.);
        gl_PointSize = size * mix(.24+.1*sin(seed), 1.4, star) * (.55+.6*glow);
      }`,
    fragmentShader: `
      varying float glow, star;
      void main(){
        vec2 p = abs(gl_PointCoord*2.-1.);
        float d = mix(length(p), length(p)+3.5*p.x*p.y, star);
        gl_FragColor = vec4(1.,1.,1.,glow*(1.-smoothstep(.64,1.,d))*.88);
      }`,
  }));
  spark.frustumCulled = false;
  scene.add(spark);
  return {
    tick(t: number) { uniforms.time.value = t; },
    resize(width: number, height: number, ratio: number) {
      const scale = Math.min(2, 2048/Math.max(width,height));
      const w = Math.round(width*scale), h = Math.round(height*scale);
      uniforms.size.value = Math.max(9, Math.min(17, Math.min(width,height)*.02))*ratio;
      if (c.width === w && c.height === h) return;
      // A WebGL texture's allocated dimensions cannot be changed by a sub-image upload.
      sky.dispose();
      paint(c,w,h);
      sky.needsUpdate = true;
    },
  };
}
