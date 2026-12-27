import * as T from 'three';
import { P, geo, part, plastic, sharedMaterial } from './kit';
import { band, cast, oval, tau, turned } from './craft';

function cloth() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  if (!x) return new T.MeshStandardMaterial({color:0x41dcb1,roughness:.98});
  const fill = x.createRadialGradient(256,231,27,256,256,256);
  fill.addColorStop(0,'#6eedc7'); fill.addColorStop(.8,'#41dcb1');
  fill.addColorStop(.96,'#11c3a1'); fill.addColorStop(1,'#0a837d');
  x.fillStyle = fill; x.fillRect(0,0,512,512);
  x.beginPath(); x.arc(256,256,238,0,tau);
  x.setLineDash([8.2,9.6]); x.lineWidth = 2.65; x.lineCap = 'round'; x.strokeStyle = '#fffbd8'; x.stroke();
  // Lay a small repeat of the cloth grain over the dye. No GPU readback
  // or permission to read pixels is needed to open the first toy.
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const grain=tile.getContext('2d');
  if (grain) {
    const noise=grain.createImageData(128,128);
    let seed=346;
    for(let i=0;i<noise.data.length;i+=4) {
      seed=(Math.imul(seed,1664525)+1013904223)|0;
      const k=(seed>>>28)-7;
      if(k>0) noise.data.fill(255,i,i+3);
      noise.data[i+3]=Math.abs(k)*2;
    }
    grain.putImageData(noise,0,0);
    const cloth=x.createPattern(tile,'repeat');
    if(cloth) { x.fillStyle=cloth; x.fillRect(0,0,512,512); }
  }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness:.98 });
}

/** Lacquered marching drum with tension cords. Both sizes share all three meshes. */
export function drumStage(small = false) {
  const drum = new T.Group();
  const top = part(geo.disc(4.39,96),sharedMaterial('drum-cloth',cloth)).rotateX(-Math.PI/2);
  top.castShadow = false;
  drum.add(top,cast('drum-hoops', g => {
    g.add(turned(0xe81849,[[0,-.88],[4.21,-.88],[4.45,-.805],[4.503,-.709],[4.571,-.164],[4.498,-.074],[4.34,0],[4.22,-.113],[0,-.112]],96),
      band(0xffb90b,-.132,4.451,.171,96),
      band(0x1850b5,-.778,4.369,.149,96),band(0x86ffee,-.018,4.282,.048,96),
      band(0xff7940,-.31,4.55,.028,96),band(0xffb422,-.658,4.511,.029,96));
  }),cast('drum-cord', g => {
    for (let i=0;i<48;i++) {
      const a = i*tau/48, y = i%2 ? -.364 : -.612;
      const at = (angle: number, height: number) => {
        const r = 4.636+height*.124;
        return new T.Vector3(Math.sin(angle)*r,height,Math.cos(angle)*r);
      };
      const start = at(a,y), end = at(a+tau/48,-.976-y);
      const braid = part(geo.cyl(.022,.022,start.distanceTo(end),7),plastic(0xffe199));
      braid.position.lerpVectors(start,end,.5);
      braid.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,end.sub(start).normalize());
      g.add(braid,oval(P.cream,start.x,y,start.z,.061,.061,.054,7));
    }
  }));
  // There is nothing under the drum for these details to shadow.
  for (const mesh of drum.children) mesh.castShadow = false;
  if (small) {
    drum.scale.setScalar(.81);
    drum.position.y = .019;
    drum.userData.pick = 'drum';
  }
  return drum;
}
