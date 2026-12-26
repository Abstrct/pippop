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
