import * as T from 'three';

// A thin film. Interference bands follow the view angle, not a painted circle.
export function film(clearDome = false) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    defines: clearDome ? { HARD_SHELL: 1 } : {},
    vertexShader: `
      varying vec3 n, toward;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        toward = -p.xyz;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 n, toward;
      void main() {
        vec3 v = normalize(n);
        float f = 1.-clamp(dot(v,normalize(toward)),0.,1.);
        #ifdef HARD_SHELL
        // Broad studio lights stay on the outside of the hard, clear lids.
        float shine = smoothstep(.982,.998,dot(v,normalize(vec3(-.42,.69,.59))));
        float pin = smoothstep(.997,.999,dot(v,normalize(vec3(-.62,.48,.62))));
        float edge = smoothstep(.29,.95,f);
        gl_FragColor = vec4(mix(vec3(.18,.79,1.),vec3(1.),min(1.,shine+pin+edge*.84)),
          min(.94,.073+edge*.61+.85*(shine+pin)));
        #else
        vec3 rainbow = .56+.44*cos(vec3(5.1,3.0,1.1)+13.*f+v.y*3.2);
        float glint = smoothstep(.96,.99,dot(v,normalize(vec3(-.53,.62,.59))));
        float rim = smoothstep(.58,.98,f);
        vec3 tint = mix(rainbow,vec3(1.),min(1.,glint+rim*.92));
        gl_FragColor = vec4(tint, min(.97,.07+f*f*.76+glint*.91+rim*.27));
        #endif
        #include <colorspace_fragment>
      }`,
  });
}

/** Stronger colour than the clear bath foam. The centre stays transparent over
 * the riders while the rim has to read against a white cloud at 20 pixels. */
export function soapFilm() {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{ clock:{value:0} },
    vertexShader:`
      varying vec3 n, eye;
      varying float phase;
      uniform float clock;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=isOrthographic?vec3(0.,0.,1.):-p.xyz;
        n=normalMatrix*normal;
        phase=clock+modelMatrix[3].x*.5+modelMatrix[3].y*.38;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n, eye;
      varying float phase;
      void main(){
        vec3 v=normalize(n), e=normalize(eye);
        float c=max(0.,dot(v,e));
        vec2 q=(v-c*e).xy;
        float r2=1.-c*c;

        // Light interfering in a film that slowly drains towards the bottom.
        float band=4.3*q.y+1.07*q.x+1.31*sin(3.71*q.x+1.8*q.y+phase)-5.75*c;
        vec3 wave=.5+.5*cos(vec3(0.,2.13,4.2)+band);
        vec3 tint=vec3(.012,.036,.096)+.98*wave*wave;
        float haze=smoothstep(.14,.76,r2);
        tint=mix(vec3(.12,.66,1.),tint,.35+.65*haze);
        float alpha=.085+.65*haze;

        // A curved window, its pin light, and a second reflection on the far wall.
        vec2 a=vec2(dot(q,vec2(-.758,.652)),dot(q,vec2(.652,.758)));
        float window=1.-smoothstep(.79,1.26,length(vec2((r2-.52)*5.9,a.y*3.3)));
        float pin=1.-smoothstep(.062,.089,length(a-vec2(.618,.447)));
        float gleam=1.-smoothstep(.52,1.08,length(vec2((r2-.65)*11.,a.y*1.97)));
        float lights=mix(.79*gleam,window+pin,step(0.,a.x));
        // On the tiny suds, fade the white line instead of letting it sparkle.
        float pixel=min(.18,fwidth(r2));
        float pearl=(1.-smoothstep(.01,.056+pixel*.52,abs(r2-.85)))/(1.+9.*pixel);
        float shine=min(1.,lights+.89*pearl);
        tint=mix(tint,vec3(1.),shine);
        alpha=mix(alpha,1.,shine);
        float rim=smoothstep(.88-pixel,.976,r2);
        tint=mix(tint,vec3(.079,.058,.47),.86*rim);
        gl_FragColor=vec4(tint,alpha+rim*.18);
        #include <colorspace_fragment>
      }`,
  });
}
