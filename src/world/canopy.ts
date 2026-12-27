/* A blanket fort is clearest at its silhouette. Sew two gores once, then
 * wrap them round the hemisphere. Fade towards the viewer so the child can
 * always see the toys. Only the outside surface needs to be drawn. */
import * as T from 'three';

function gores() {
  const c=document.createElement('canvas');
  c.width=384; c.height=768;
  const x=c.getContext('2d')!;
  const paints=['#e73266','#129fff'];
  const piping=['#ff9ca1','#83f3ff'];
  for(let i=0;i<2;i++){
    x.save(); x.translate(i*192,0);
    const g=x.createLinearGradient(0,0,192,0);
    g.addColorStop(0,paints[i]);g.addColorStop(.453,piping[i]);g.addColorStop(1,paints[i]);
    x.fillStyle=g;
    x.fillRect(0,0,192,768);
    x.fillStyle='#fff8db';
    x.fillRect(0,0,7,768);
    x.fillRect(185,0,7,768);
    x.fillStyle=paints[i];
    for(let j=0;j<64;j++) {
      x.fillRect(0,12*j,2,6);x.fillRect(190,12*j,2,6);
    }
    const curve=()=>{
      x.beginPath();x.moveTo(0,0);x.lineTo(0,275);
      x.bezierCurveTo(38,388,152,388,192,275);
      x.lineTo(192,0);x.closePath();
    };
    curve();
    x.fillStyle=i?'#d8ffff':'#fff4e5';x.fill();
    x.lineWidth=12; x.strokeStyle='#ffb718'; x.stroke();
    x.save();
    x.setLineDash([8,6]);x.translate(0,-15);curve();
    x.strokeStyle=paints[i]; x.lineWidth=3; x.stroke();x.restore();
    for(const [y,r] of [[244,42],[539,19]]){
      x.beginPath();
      for(let j=0;j<=10;j++){
        const a=j*Math.PI/5, d=j%2?r*.492:r;
        x.lineTo(96+Math.sin(a)*d,y-Math.cos(a)*d);
      }
      x.fillStyle=y<300?paints[i]:'#fffce8'; x.fill();
      x.lineWidth=4;x.strokeStyle='#ffc021';x.stroke();
    }
    x.fillStyle='#ffc021';x.fillRect(0,733,192,24);
    x.fillStyle='#fffaee';x.fillRect(0,728,192,6);x.fillRect(0,757,192,10);
    x.restore();
  }
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=T.RepeatWrapping;
  return texture;
}

export function canopy() {
  const cloth=gores();
  const mat=new T.ShaderMaterial({
    uniforms:{cloth:{value:cloth},coverage:{value:0}},
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 viewNormal;
      varying vec3 toEye;
      varying vec2 seam;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        viewNormal = normalMatrix * normal;
        toEye = -p.xyz;
        seam=vec2(uv.x*8.0,uv.y);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader:`
      uniform sampler2D cloth;
      uniform float coverage;
      varying vec3 viewNormal;
      varying vec3 toEye;
      varying vec2 seam;
      void main() {
        float d=max(dot(normalize(toEye), normalize(viewNormal)),0.0);
        float edge=1.0-smoothstep(0.0,0.685,d);
        vec3 weave=texture2D(cloth,seam).rgb;
        // The top gathers into a plain soft cap, avoiding moire at the pole.
        weave=mix(weave,vec3(1.0,.85,.42),smoothstep(.84,.99,seam.y));
        float a=.015+edge*.62+(1.0-smoothstep(.04,.176,d))*.33;
        gl_FragColor=vec4(weave,coverage*a);
        #include <colorspace_fragment>
      }`,
  });
  const dome=new T.Mesh(new T.SphereGeometry(7.03,96,34,0,Math.PI*2,0,Math.PI/2),mat);
  dome.position.y=-.4;
  dome.scale.y=1.117;
  dome.visible=false;
  return {
    dome,
    set amount(v:number){mat.uniforms.coverage.value=v;dome.visible=v>.001;},
    dispose() { cloth.dispose(); },
  };
}
