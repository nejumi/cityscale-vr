import * as T from 'three'
import { Batch } from './graphics.js'
// One shared mesh. Material numbers also select the limb pivot and cloth dye.
export const shirts = [0xc6dde9, 0xe79b57, 0x40557f, 0xbe644f, 0x4f9896, 0x847089, 0xeedda5, 0x507bbe].map(
  (c) => new T.Color(c)
)
export function pedestrian(distant = false) {
  const b = new Batch()
  const skin = 0xe3b399,
    hair = 0x34282a,
    shirt = 0xfcfaf6,
    trousers = 0x394960
  // An elliptical ring is [height, lateral radius, depth radius, centre x, centre z].
  function loft(a, c, color, k = 0, n = 6) {
    const point = ([y, w, d, x = 0, z = 0], i) => [
      x + w * Math.sin((i * Math.PI * 2) / n),
      y,
      z + d * Math.cos((i * Math.PI * 2) / n)
    ]
    for (let i = 0; i < n; i++) b.quad(point(a, i), point(a, i + 1), point(c, i + 1), point(c, i), color, k)
  }
  if (distant) {
    loft([0.76, 0.236, 0.156], [1.42, 0.261, 0.153], shirt, 1, 5)
    loft([1.39, 0.115, 0.121], [1.66, 0.15, 0.137], skin, 0, 4)
    loft([1.62, 0.154, 0.139], [1.77, 0, 0], hair, 0, 4)
    for (const q of [-1, 1])
      loft([0.024, 0.081, 0.095, 0.105 * q], [0.82, 0.109, 0.138, 0.091 * q], trousers, 2, 4)
    return b
  }
  loft([0.75, 0.181, 0.139], [0.99, 0.172, 0.131], trousers)
  loft([0.84, 0.209, 0.156], [1.35, 0.24, 0.155], shirt, 1, 8)
  loft([1.35, 0.24, 0.155], [1.417, 0.086, 0.085], shirt, 1, 8)
  loft([1.389, 0.086, 0.085], [1.45, 0.079, 0.084], skin)
  loft([1.435, 0.082, 0.08, 0, 0.023], [1.625, 0.131, 0.141], skin, 0, 8)
  loft([1.613, 0.136, 0.15, 0, -0.006], [1.693, 0.118, 0.135, 0, -0.016], hair, 0, 8)
  loft([1.693, 0.118, 0.135, 0, -0.016], [1.745, 0, 0, 0, -0.025], hair, 0, 8)
  b.wall(0, 1.498, -0.1, 0.192, 0.15, Math.PI, hair)
  for (const q of [-1, 1]) {
    b.wall(q * 0.052, 1.559, 0.109, 0.025, 0.018, q * 0.32, 0x392d2c)
    b.wall(q * 0.114, 1.546, -0.04, 0.11, 0.104, q * Math.PI * 0.5, hair)
    loft([0.092, 0.061, 0.078, q * 0.106], [0.84, 0.103, 0.111, q * 0.097], trousers, 2, 5)
    b.box(q * 0.105, 0, 0.048, 0.142, 0.108, 0.254, 0x2a3038, 2)
    loft([0.887, 0.051, 0.052, q * 0.266, 0.021], [1.314, 0.085, 0.084, q * 0.212], shirt, 3, 5)
    loft([0.768, 0.047, 0.058, q * 0.268, 0.028], [0.916, 0.055, 0.057, q * 0.266, 0.021], skin, 4, 5)
  }
  b.floor(0, 0.012, 0, 0.51, 0.56, 0x575047, 5, 0.54)
  return b
}
export function clothing(U) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { eye: U.eye, sunset: U.sunset, night: U.night, fog: U.fog },
    vertexShader: `
      attribute vec4 tint;
      attribute vec2 motion;
      uniform vec3 eye;uniform float sunset,fog,night;
      varying vec3 shade;
      varying vec3 foot;
      void main(){
        vec3 local=position;
        float k=tint.a;
        float sway=motion.x*sign(local.x);
        float leg=k==2.?1.:0.;
        float arm=k==3.||k==4.?1.:0.;
        float reach=leg*(.83-local.y)-.73*arm*(1.3-local.y);
        local.z+=sway*reach;
        local.y+=sway*sway*.5*abs(reach);
        local.y+=.019*(1.-motion.x*motion.x)*smoothstep(.1,.82,local.y);
        vec4 p=instanceMatrix*vec4(local,1.);
        vec3 n=mat3(instanceMatrix)*normal;
        float sun=max(0.,dot(n,vec3(.48,.79,.36)));
        float lum=.72+.26*sun+.06*n.y;
        vec3 base=tint.rgb;
        if(k==1.||k==3.)base*=sqrt(instanceColor);
        shade=base*lum*mix(vec3(1.),vec3(.88,.74,.68),sunset);
        float dist=length(p.xyz-eye);
        shade*=mix(vec3(1.),vec3(.537,.64,.79),night);
        vec3 haze=mix(mix(vec3(.77,.865,.925),vec3(.96,.65,.5),sunset),vec3(.146,.156,.255),night);
        shade=mix(shade,haze,1.-exp(-dist*dist*fog*fog));
        foot=vec3(position.xz*vec2(4.,3.8),k);
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 shade,foot;
      void main(){
        if(foot.z==5.&&dot(foot.xy,foot.xy)>1.)discard;
        gl_FragColor=vec4(shade,1.);
      }`
  })
}
