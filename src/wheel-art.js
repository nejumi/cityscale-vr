import * as T from 'three'
import { Batch } from './graphics.js'
import { lang } from './i18n.js'
export const palette = [0xed702c, 0xd43943, 0x138998, 0xffbd31]
const ivory = 0xfff2dc,
  metal = 0xabc0c6,
  gasket = 0x1b2b34
// Axle runs east-west. The cabin hangs from a fork that clears the domed roof.
export function shell(near) {
  const b = new Batch()
  const corners = (y, x, z, r) => [
    [x, y, z - r],
    [x - r, y, z],
    [-x + r, y, z],
    [-x, y, z - r],
    [-x, y, -z + r],
    [-x + r, y, -z],
    [x - r, y, -z],
    [x, y, -z + r]
  ]
  let previous
  const ring = (y, x, z, r, color = 0xffffff, k = 1) => {
    const p = corners(y, x, z, r)
    if (previous)
      for (let j = 0; j < 8; j++) {
        const l = (j + 1) % 8
        b.quad(previous[j], p[j], p[l], previous[l], color, k)
      }
    previous = p
  }
  const cap = (col, k) => {
    for (let j = 1; j < 7; j++) b.quad(previous[0], previous[j], previous[j + 1], previous[j + 1], col, k)
  }
  ring(-0.088, 1.26, 0.83, 0.26)
  cap(0x33404a, 0)
  if (near) {
    ring(-0.012, 1.41, 0.946, 0.25, metal, 0)
    ring(0.116, 1.516, 1.03, 0.25)
  }
  ring(0.52, 1.589, 1.094, 0.248)
  ring(0.616, 1.61, 1.111, 0.252, ivory, 0)
  if (near) ring(0.674, 1.586, 1.095, 0.23, gasket, 0)
  ring(1.838, 1.55, 1.058, 0.23, 0x54758e, 2)
  if (near) ring(1.891, 1.603, 1.109, 0.242, gasket, 0)
  ring(1.974, 1.63, 1.123, 0.249, ivory, 0)
  if (near) ring(2.112, 1.514, 1.021, 0.24)
  ring(2.236, 1.243, 0.79, 0.262)
  cap(0xffffff, 1)
  if (!near) {
    b.box(0, 2.21, 0, 0.31, 0.59, 0.49, metal)
  } else {
    b.box(0, 2.226, 0, 0.83, 0.095, 0.62, 0x687984)
    b.box(0, 2.316, 0, 0.86, 0.033, 0.64, ivory)
    for (const q of [-1, 1]) {
      // Roof sling, pivot plates and the door glazing mullions.
      b.beam([0, 2.1, q * 0.86], [0, 2.725, q * 0.085], 0.075, metal, 5)
      b.beam([q * 0.83, 2.182, 0], [q * 0.11, 2.709, 0], 0.049, metal, 5)
      b.box(0, 2.09, q * 0.835, 0.362, 0.119, 0.215, 0x4d5e6b)
      for (const i of [-1, 1]) {
        const x = i * 1.565
        b.beam([x, 0.617, q * 0.854], [x * 0.985, 1.91, q * 0.818], 0.052, ivory, 4)
        b.beam([i * 0.488, 0.607, q * 1.109], [i * 0.488, 1.897, q * 1.077], 0.042, metal, 4)
        b.beam([i * 1.34, 0.638, q * 1.1], [i * 1.31, 1.9, q * 1.069], 0.047, ivory, 4)
        // Amber corner marker, stainless jamb and locking shoe.
        b.wall(i * 1.236, 0.297, q * 1.078, 0.122, 0.053, q < 0 ? Math.PI : 0, 0xffdba1, 3)
        b.beam([i * 0.49, 0.08, q * 1.034], [i * 0.49, 0.61, q * 1.119], 0.015, gasket, 3)
      }
      b.box(0, 0.067, q * 1.021, 1.096, 0.058, 0.172, metal)
      b.box(0.36, 0.383, q * 1.102, 0.046, 0.18, 0.038, gasket)
      b.box(0.36, 0.409, q * 1.126, 0.024, 0.13, 0.019, ivory)
      b.box(q * 1.591, 0.347, 0, 0.03, 0.039, 0.53, ivory)
      b.box(q * 1.593, 0.262, 0, 0.03, 0.044, 0.246, ivory)
      b.beam([q * 1.595, 0.824, -0.85], [q * 1.595, 0.824, 0.85], 0.017, metal, 4)
    }
    b.beam([-0.282, 2.72, 0], [0.282, 2.72, 0], 0.158, 0x596873, 8)
  }
  return b
}
export function lacquer(U) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { sunset: U.sunset, night: U.night, eye: U.eye },
    vertexShader: `
  uniform vec3 eye;
  attribute vec4 tint;
  varying vec3 ink;
  varying vec3 view;
  varying vec3 face;
  varying vec3 local;
  varying float kind;
  void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    view=eye-(modelMatrix*p).xyz;
    face=normal;
    local=position;
    kind=tint.a;
    ink=kind==1.?instanceColor:tint.rgb;
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }`,
    fragmentShader: `
  uniform float sunset,night;
  varying vec3 ink,face,local,view;
  varying float kind;
  void main(){
    vec3 v=normalize(view),n=normalize(face);
    vec3 r=reflect(-v,n);
    float sun=max(dot(n,vec3(.47,.81,.34)),0.);
    vec3 light=mix(vec3(1.),vec3(1.,.76,.61),sunset);
    vec3 c=ink*(.71+.35*sun+.17*n.y)*light;
    c+=.19*smoothstep(.91,.99,dot(r,vec3(.47,.81,.34)));
    c*=mix(vec3(1.),vec3(.55,.65,.79),night);
    if(kind==2.){
      float sky=smoothstep(-.09,.048,r.y);
      vec3 horizon=mix(vec3(.125,.212,.235),vec3(.67,.804,.863),sky);
      vec3 glass=mix(horizon,vec3(.125,.301,.48),smoothstep(.005,.76,r.y));
      float f=abs(dot(v,n));
      float stripe=smoothstep(.33,.42,r.x+r.z+.41*r.y)*(1.-smoothstep(.42,.64,r.x+r.z+.41*r.y));
      c=mix(vec3(.089,.16,.205),glass*light,.31+.57*(1.-f))+.087*stripe;
      float shade=smoothstep(.67,.91,local.y)*(1.-smoothstep(1.55,1.88,local.y));
      c=mix(c,vec3(1.,.74,.443)*(.54+.46*shade),night*.93);
      c*=.76+.24*shade;
    }
    if(kind==3.)c+=night*vec3(.56,.53,.32);
    gl_FragColor=vec4(c,1.);
  }`
  })
}
export function platform(b) {
  const blue = 0x155868
  for (let j = 0; j < 5; j++) {
    const x = -12.87 - j * 0.34
    b.floor(x - 0.135, 0.176 + (5 - j) * 0.17, 0, 0.058, 3.354, 0xe4aa38)
  }
  for (const q of [-1, 1]) {
    b.beam([-14.53, 1.09, q * 1.598], [-12.66, 2.01, q * 1.598], 0.038, blue, 7)
    for (let i = 0; i < 3; i++)
      b.beam(
        [-14.216 + i * 0.68, 0.284 + i * 0.34, q * 1.598],
        [-14.216 + i * 0.68, 1.246 + i * 0.34, q * 1.598],
        0.028,
        metal
      )
    b.beam([-12.68, 2.01, q * 1.598], [-10.2, 2.01, q * 1.598], 0.039, blue)
    for (const x of [-12.63, -11.4, -10.2]) b.box(x, 1.06, 1.598 * q, 0.056, 0.93, 0.056, metal)
    for (const z of [1.13, 2.93]) {
      b.box(-8.5, 1.05, z * q, 0.154, 2.62, 0.154, blue)
      b.box(-8.5, 1.062, z * q, 0.284, 0.173, 0.284, metal)
      b.beam([-8.5, 3.08, z * q], [-7.922, 3.58, z * q], 0.046, metal)
      b.beam([-8.5, 3.08, z * q], [-9.14, 3.58, z * q], 0.046, metal)
    }
    b.box(-8.68, 1.05, 0.79 * q, 1.056, 0.796, 0.246, blue)
    b.box(-8.68, 1.844, 0.79 * q, 1.079, 0.064, 0.268, metal)
    b.box(-9.042, 1.91, q * 0.79, 0.226, 0.033, 0.18, gasket)
    b.box(-9.042, 1.945, q * 0.79, 0.121, 0.009, 0.123, 0xa4fddc, 5)
    b.box(-8.502, 1.653, q * 0.424, 0.06, 0.111, 0.573, 0xeb9952)
    for (const h of [1.32, 1.59, 1.8]) b.box(-9.54, h, q * 3.15, 6.084, 0.027, 0.029, metal)
    for (const z of [1, 2, 3]) b.box(-6.66, 1.059, q * (z - 0.5), 0.166, 0.011, 0.964, 0xf6c34d, 19, 1, 6)
    for (const r of [-1, 1]) {
      const x = q * 9,
        z = r * 15
      b.box(x, 0.178, z, 3.08, 0.49, 3.21, 0x8b9297, 2)
      b.box(x, 0.668, z, 2.7, 0.148, 2.77, blue)
      for (const a of [-1, 1])
        for (const c of [-1, 1]) b.box(x + 1.2 * a, 0.81, z + 1.214 * c, 0.127, 0.105, 0.126, metal)
    }
  }
  // Barrel canopy over the turnstiles.
  for (let j = -5; j < 5; j++) {
    const p = (n, z) => [-8.55 + n * 0.34, 3.942 - 0.02 * n * n, z]
    b.quad(p(j, -3.286), p(j, 3.286), p(j + 1, 3.286), p(j + 1, -3.286), j % 2 ? 0xf9eee0 : 0x237889)
    for (let z of [-3.27, 3.27, -1.13, 1.13]) b.beam(p(j, z), p(j + 1, z), 0.046, metal)
  }
  b.box(-10.232, 3.21, 0, 0.12, 0.256, 6.58, blue)
  b.box(-10.3, 3.226, 0, 0.022, 0.029, 6.58, 0xffc552, 5)
  for (let z of [-2, 0, 2]) b.box(-8.5, 3.578, z, 1.17, 0.06, 0.115, 0xffefce, 5)
}
// A single draw for the interior, including brushed rails and the altitude indicator.
export function cabinMesh(b, U) {
  const sign = document.createElement('canvas')
  sign.width = 768
  sign.height = 96
  const screen = new T.CanvasTexture(sign)
  screen.anisotropy = 4
  const enamel = new T.Color()
  const mesh = b.mesh(
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        screen: { value: screen },
        enamel: { value: enamel },
        sunset: U.sunset,
        night: U.night,
        cloth: U.denim,
        wood: U.oak
      },
      vertexShader: `
     attribute vec4 tint;
     varying vec4 color;
     varying vec2 st;
     varying vec3 pt,n,v;
     void main(){
       color=tint;st=uv;pt=position;n=normal;
       v=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `
     uniform sampler2D cloth,wood,screen;
     uniform vec3 enamel;
     uniform float sunset,night;
     varying vec4 color;
     varying vec2 st;
     varying vec3 pt,n,v;
     void main(){
       float k=color.w;
       vec3 c=k==9.?enamel:color.rgb;
       if(k==6.){
         float thread=texture2D(cloth,st*vec2(1.15,.75)).r;
         float edge=smoothstep(.0,.083,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
         c*=(.74+.67*thread)*(.81+.19*edge);
       }
       if(k==8.)c*=texture2D(wood,st).rgb*1.42;
       vec3 normal=normalize(n);
       vec3 view=normalize(v);
       float floor=.76+.24*smoothstep(.025,.42,pt.y);
       float corner=1.-.19*smoothstep(1.07,1.48,abs(pt.z))-.16*smoothstep(.65,1.,abs(pt.x));
       float lamp=1.-.24*min(1.,abs(pt.z))-.12*abs(pt.x);
       vec3 light=vec3(.88+.087*normal.y-.082*normal.z)*mix(vec3(1.),vec3(1.,.77,.59),sunset);
       light=mix(light,vec3(1.07,.886,.706)*lamp*(.89+.1*normal.y),night);
       c*=light*corner*floor;
       if(k==7.||k==9.){
         vec3 R=reflect(-view,normal);
         float glint=pow(abs(R.y),10.);
         c+=vec3(.95,.97,1.)*(k==7.?.39:.145)*(glint+.37*pow(1.-abs(dot(normal,view)),2.));
       }
       if(k==5.)c=color.rgb;
       if(k==10.)c=texture2D(screen,st).rgb;
       gl_FragColor=vec4(c,1.);
     }`
    })
  )
  let last
  mesh.userData.readout = (v, c) => {
    const level = Math.round(v.y + v.eye.y)
    const key = [level, c.name, lang, v.seat].join('|')
    if (key === last) return
    last = key
    enamel.setHex(palette[v.seat % 4]).convertLinearToSRGB()
    const g = sign.getContext('2d')
    g.fillStyle = '#0e2732'
    g.fillRect(0, 0, 768, 96)
    g.strokeStyle = '#59d5ba'
    g.lineWidth = 4
    g.beginPath()
    g.arc(53, 44, 28, 0, Math.PI * 2)
    g.stroke()
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5
      g.fillStyle = '#f6c473'
      g.beginPath()
      g.arc(53 + 28 * Math.sin(a), 44 + 28 * Math.cos(a), 4, 0, Math.PI * 2)
      g.fill()
    }
    g.beginPath()
    g.moveTo(35, 82)
    g.lineTo(53, 43)
    g.lineTo(71, 82)
    g.stroke()
    g.fillStyle = '#f5f6ee'
    g.font = 'bold 36px JP, sans-serif'
    g.fillText(c.name, 111, 46, 336)
    g.fillStyle = '#93dace'
    g.font = '23px JP, sans-serif'
    g.fillText(
      (lang === 'ja' ? '海辺の観覧車　' : 'HARBOR WHEEL   ') + String(v.seat + 1).padStart(2, '0'),
      111,
      78,
      323
    )
    g.fillStyle = '#f2bc68'
    g.fillRect(466, 18, 3, 61)
    g.font = 'bold 26px JP, sans-serif'
    g.fillText(lang === 'ja' ? '高さ' : 'HEIGHT', 494, 60, 94)
    g.textAlign = 'right'
    g.font = 'bold 58px sans-serif'
    g.fillText(level + ' m', 744, 68)
    g.textAlign = 'left'
    screen.needsUpdate = true
  }
  return mesh
}
export function fittings(b) {
  const rail = (a, c, r = 0.018) => {
    const start = b.colors.length
    b.beam(a, c, r, metal, 8)
    for (let i = start + 3; i < b.colors.length; i += 4) b.colors[i] = 7
  }
  // Overhead recirculation unit and inset light diffusers.
  b.box(0, 1.946, 0, 0.651, 0.047, 1.14, 0xece5d8)
  b.box(0, 1.938, 0, 0.558, 0.016, 0.986, 0x58636b)
  for (let j = -9; j <= 9; j++) b.box(0, 1.928, 0.05 * j, 0.534, 0.016, 0.032, ivory)
  for (let q of [-1, 1]) {
    b.box(0.565 * q, 1.956, 0, 0.139, 0.034, 1.97, 0x606573)
    b.box(0.565 * q, 1.945, 0, 0.108, 0.022, 1.925, 0xffedce, 5, 1, 1, ivory, 5)
    b.box(0, 1.8, 1.373 * q, 1.155, 0.18, 0.058, 0x303b46)
    b.wall(0, 1.824, 1.341 * q, 1.098, 0.137, q > 0 ? Math.PI : 0, 0xffffff, 10)
    b.box(0, 0.041, 1.423 * q, 2.1, 0.043, 0.034, 0x636f75)
    b.box(0, 0.099, 1.425 * q, 1.263, 0.051, 0.024, 0xd9bc86)
    for (let s of [-1, 1]) {
      // Tubular grab loops alongside the bench, skirt and corner rub strips.
      const z = s * 1.08
      rail([q * 0.523, 0.19, z], [q * 0.523, 0.577, z])
      rail([q * 0.523, 0.577, z], [q * 0.605, 0.659, z])
      rail([q * 0.605, 0.659, z], [q * 0.929, 0.659, z])
      b.box(q * 0.525, 0.164, z, 0.068, 0.071, 0.069, gasket)
      b.box(q * 0.933, 0.626, z, 0.073, 0.072, 0.079, 0x6d7b82)
      rail([q * 0.921, 0.195, s * 1.37], [q * 0.921, 0.757, s * 1.37])
      b.box(q * 0.878, 0.692, s * 1.387, 0.049, 0.085, 0.065, metal, 7)
      b.box(0.974 * q, 1.817, 1.255 * s, 0.057, 0.046, 0.347, gasket)
      b.box(0.974 * q, 0.662, 1.255 * s, 0.057, 0.046, 0.347, gasket)
      b.box(0.797 * q, 0.018, 0.718 * s, 0.147, 0.118, 0.18, 0x536570)
    }
    rail([-0.939, 0.757, q * 1.37], [0.939, 0.757, q * 1.37], 0.021)
    b.box(q * 0.613, 0.051, 0, 0.085, 0.304, 2.039, 0xbe965e, 8, 1, 2)
    b.box(q * 0.579, 0.261, 0, 0.062, 0.073, 2.059, metal, 7)
    for (let i = -1; i <= 1; i++) {
      const z = i * 0.69
      b.box(q * 0.912, 0.472, z, 0.093, 0.351, 0.672, 0x297982, 6)
      for (let y of [0.537, 0.762]) b.box(q * 0.864, y, z, 0.01, 0.006, 0.652, 0x69b7aa)
      b.box(q * 0.907, 0.824, z, 0.099, 0.037, 0.672, 0x378e92, 6)
      b.box(q * 0.748, 0.458, z, 0.439, 0.015, 0.667, 0x37878b, 6)
      b.box(q * 0.539, 0.371, z, 0.024, 0.011, 0.664, 0x132d3b)
    }
  }
  // Passenger call panel. Kept below the view through the glass.
  b.box(0.728, 0.168, -1.419, 0.139, 0.269, 0.04, 0x667982)
  b.box(0.728, 0.181, -1.394, 0.116, 0.243, 0.023, 0xf9bb42)
  b.box(0.728, 0.208, -1.374, 0.078, 0.078, 0.024, 0xd13e38)
  for (let i = 0; i < 4; i++) b.box(0.728, 0.322 + i * 0.022, -1.379, 0.079, 0.007, 0.009, gasket)
}
