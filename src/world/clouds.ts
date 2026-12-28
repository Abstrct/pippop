/* A painted cyclorama behind the toys. Bake the cloud banks once per aspect ratio so zooming or
 * fitting a room can't bring a cloud in front of a toy. All the moving glints share one draw. */
import * as THREE from 'three';

let rays:HTMLCanvasElement | undefined;
function sunbeams(){
  if(rays)return rays;
  const c=document.createElement('canvas'),r=192;
  c.width=2*r; c.height=r;
  const g=c.getContext('2d')!;
  // Soft-edged shafts between clouds with a single warm pool of light.
  // A low resolution keeps the edge slightly diffused even on large displays.
  const mist=g.createRadialGradient(r,0,0,r,0,r);
  mist.addColorStop(0,'#ffefd8');mist.addColorStop(.46,'#fff5d78c');mist.addColorStop(1,'#fffce300');
  g.fillStyle=mist;g.fillRect(0,0,2*r,r);
  g.globalCompositeOperation='destination-in';
  if(g.createConicGradient){
    const fan=g.createConicGradient(0,r,0);
    const edge=(slope:number,opacity:number)=>fan.addColorStop(
      Math.atan2(1,slope)/(2*Math.PI),'rgba(255,255,255,'+opacity+')');
    for(const [slope,width,strength] of [[.18,.09,.49],[.37,.035,.55],[.55,.138,.68],[.763,.058,.51],[1.026,.188,.48]]){
      edge(slope-width,.28);edge(slope-width*.31,strength);
      edge(slope+width*.4,strength);edge(slope+width,.28);
    }
    g.fillStyle=fan;
  }else g.fillStyle='#ffffff48';
  g.fillRect(0,0,2*r,r);
  rays=c;
  return rays;
}

export function paintSky(x: CanvasRenderingContext2D, w: number, h: number) {
  x.canvas.width = w; x.canvas.height = h;
  const u = Math.min(w, h);
  const sky = x.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#408ffc');
  sky.addColorStop(.48, '#76e0ff');
  sky.addColorStop(.83, '#aff8f3');
  sky.addColorStop(1, '#ffeccb');
  x.fillStyle = sky; x.fillRect(0, 0, w, h);
  const sun = x.createRadialGradient(.5*w,.55*h,0,.5*w,.55*h,.68*h);
  sun.addColorStop(0, '#fffce99c'); sun.addColorStop(1, '#fffde400');
  x.fillStyle = sun; x.fillRect(0, 0, w, h);

  // Paint a soft underside, a lit edge and a few overlapping tufts into one background.
  function puff(cx: number, cy: number, r: number, alpha: number, flip = false) {
    x.save(); x.translate(cx*w,cy*h); x.scale((flip ? -1 : 1)*u*r, u*r);
    x.globalAlpha = alpha;
    const g = x.createLinearGradient(0,-.68,0,.08);
    g.addColorStop(0,'#fffef6'); g.addColorStop(.58,'#fbffff');
    g.addColorStop(.85,'#dcf7ff'); g.addColorStop(1,'#b9e4ff');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(-.76,.017);
    x.bezierCurveTo(-1.1,-.005,-.99,-.274,-.73,-.226);
    x.bezierCurveTo(-.72,-.429,-.537,-.516,-.382,-.439);
    x.bezierCurveTo(-.264,-.815,.271,-.768,.336,-.367);
    x.bezierCurveTo(.486,-.49,.715,-.381,.74,-.217);
    x.bezierCurveTo(.974,-.236,1.026,-.004,.761,.014);
    x.quadraticCurveTo(.645,.102,.441,.034);
    x.quadraticCurveTo(.163,.152,-.043,.062);
    x.quadraticCurveTo(-.278,.135,-.415,.055);
    x.quadraticCurveTo(-.635,.102,-.76,.017);
    x.fill();
    x.clip();
    const light = (dx:number,dy:number,size:number) => {
      const halo = x.createRadialGradient(dx,dy,0,dx,dy,size);
      halo.addColorStop(0,'#ffffffc4'); halo.addColorStop(.69,'#ffffff83'); halo.addColorStop(1,'#efffff00');
      x.fillStyle = halo; x.fillRect(dx-size,dy-size,size*2,size*2);
    };
    light(-.38,-.075,.32); light(.18,.033,.328); light(.72,-.005,.22);
    x.restore();
  }
  // Keep the far bank out of focus. Blur only two little silhouettes at
  // bake time. A browser without canvas filters just gets the pale shapes.
  x.save();
  x.filter = 'blur('+Math.min(7,u*.005)+'px)';
  puff(.129,.386,.092,.47,true);
  puff(.86,.327,.078,.52);
  x.restore();

  // Resize stretches a single painted light mask. There is no extra
  // 3D pass, or transparent layer to draw again while a toy is moving.
  const reach=.78*h;
  x.drawImage(sunbeams(),.12*w-reach,-.14*h,2*reach,reach);
  puff(.985,.516,.225,.74,true);
  puff(.024,.56,.143,.66);
  puff(.033,.292,.203,.95);
  puff(.987,.204,.203,.94,true);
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
  bank(.858,.098,2,'#ceffffb0','#9ee3ff7a');
  bank(.932,.143,2,'#e2faff','#b6e7ff');
  bank(1.014,.16,1,'#fffcff','#c5e5ff');
  bank(1.098,.14,3,'#fff','#ebf9ff');
}

/** Two stops for a new sky without another texture or paint pass. */
export class Daylight extends THREE.Color {
  readonly horizon: THREE.Color;
  constructor(zenith: number, horizon: number) {
    super(zenith);
    this.horizon = new THREE.Color(horizon);
  }
}

export function backdrop(scene: THREE.Scene, brush: CanvasRenderingContext2D) {
  const c = brush.canvas;
  const sky = new THREE.CanvasTexture(c);
  sky.colorSpace = THREE.SRGBColorSpace;
  sky.generateMipmaps = false; sky.minFilter = THREE.LinearFilter;
  scene.background = sky;
  // Day/night and jelly colours can change every frame. Reuse the painted sky
  // as a lightness mask, so those changes never need another canvas upload.
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({
    uniforms: { painted: { value: sky }, tint: { value: new THREE.Color() },
      daylight: { value:false }, horizon: { value:new THREE.Color() } },
    depthWrite: false, depthTest: false,
    vertexShader: `
      varying vec2 screen;
      void main(){
        screen = uv;
        gl_Position = vec4(position.xy, .99999, 1.);
      }`,
    fragmentShader: `
      varying vec2 screen;
      uniform sampler2D painted;
      uniform vec3 tint;
      uniform bool daylight;
      uniform vec3 horizon;
      void main(){
        vec3 cloud = texture2D(painted,screen).rgb;
        float y = 1.-screen.y;
        float focus = 1.-smoothstep(.06,.73,length(screen-vec2(.5,.46)));
        float brightness = dot(tint, vec3(.22,.68,.1));
        float opacity = mix(.08,.58,smoothstep(.075,.5,brightness));
        float light = .06*focus+opacity*smoothstep(.23,.97,cloud.r);
        vec3 colour = mix(tint*(.61+.44*y+.22*focus),vec3(.955,.971,1.),light);
        if (daylight) {
          vec3 air = mix(tint,horizon,smoothstep(-.17,.59,y));
          // The red channel holds the sunlit crests and shaded undersides.
          float mist = clamp((cloud.r-.055)*1.07,0.,1.);
          colour = mix(air,vec3(1.),mist);
          colour = mix(colour,cloud,.26*smoothstep(.44,.98,y));
        }
        gl_FragColor = vec4(colour,1.);
        #include <colorspace_fragment>
      }`,
  }));
  wash.visible = false;
  wash.frustumCulled = false;
  wash.renderOrder = -1000;
  scene.add(wash);
  const n = 84, positions = new Float32Array(3*n);
  for (let i = 0; i < n; i++) {
    positions[3*i] = ((i*.618 + .147) % 1)*2-1;
    positions[3*i+1] = ((i*.376249 + .222) % 1)*2-1;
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
    tick(t: number) {
      uniforms.time.value = t;
      wash.visible = scene.background instanceof THREE.Color;
      wash.material.uniforms.daylight.value = scene.background instanceof Daylight;
      if (scene.background instanceof Daylight) wash.material.uniforms.horizon.value.copy(scene.background.horizon);
      if (scene.background instanceof THREE.Color) wash.material.uniforms.tint.value.copy(scene.background);
    },
    resize(width: number, height: number, ratio: number) {
      const scale = Math.min(2, 2048/Math.max(width,height));
      const w = Math.round(width*scale), h = Math.round(height*scale);
      uniforms.size.value = Math.max(9, Math.min(17, Math.min(width,height)*.02))*ratio;
      if (c.width === w && c.height === h) return;
      // A WebGL texture's allocated dimensions cannot be changed by a sub-image upload.
      sky.dispose();
      paintSky(brush,w,h);
      sky.needsUpdate = true;
    },
  };
}
