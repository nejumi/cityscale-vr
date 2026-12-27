import * as T from 'three'
import { Batch } from './graphics.js'
import { limit } from './sim.js'
import { tr } from './i18n.js'
// The city-facing side of the hub carries the viewing cabins on short axles.
const cabinX = 196.55
const count = 36,
  pi = Math.PI,
  spacing = (2 * pi) / count,
  radius = 31,
  axle = 35,
  drop = 2.72
export const revolution = 106
export function wheelRide(phase) {
  // Board the next free cabin at the platform. Round the hub by at most half a pitch.
  const base = Math.round(phase / spacing)
  return wheelStep(
    {
      kind: 'wheel',
      index: -3,
      base: base * spacing,
      seat: (((18 - base) % count) + count) % count,
      x: cabinX,
      y: 0,
      z: 0,
      clock: 0,
      yaw: pi / 2,
      eye: new T.Vector3(0, 1.34, -0.26),
      hold: false
    },
    0
  )
}
export function wheelStep(v, dt) {
  if (!v.hold) v.clock = limit(v.clock + dt, 0, revolution)
  // A gentle ramp in the first and last 8 seconds keeps the view level at all times.
  const t = v.clock,
    ramp = 8,
    dist =
      t < ramp
        ? (t * t) / (2 * ramp)
        : t > revolution - ramp
          ? revolution - ramp - (revolution - t) ** 2 / (2 * ramp)
          : t - ramp / 2
  const a = (2 * pi * dist) / (revolution - ramp)
  v.phase = v.base + a
  v.y = axle - Math.cos(a) * radius - drop
  v.z = -Math.sin(a) * radius
  v.arrived = t >= revolution
  return v
}
export function wheelLabel(v, xr) {
  return (
    tr('海辺の観覧車') +
    '　' +
    Math.round(v.y + v.eye.y) +
    ' m　' +
    (v.arrived
      ? tr('一周したよ！')
      : v.hold
        ? tr('眺めを楽しもう')
        : Math.ceil(revolution - v.clock) + tr(' 秒')) +
    '　' +
    (xr ? 'A' : 'F') +
    tr(' で降車')
  )
}
export function gondolas(world, U, rotor) {
  // The map shader assumes fixed world-space buildings. Here the rim rotates,
  // so light its low-poly beams in local space and never rebake the city shadow.
  const phaseUniform = { value: 0 }
  rotor.material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { sunset: U.sunset, night: U.night, time: U.time, phase: phaseUniform },
    vertexShader: `
      attribute vec4 tint;
      varying vec3 color;
      uniform float sunset,phase,night,time;
      void main(){
        vec3 n=normal;
        float c=cos(phase),s=sin(phase);
        n.yz=mat2(c,s,-s,c)*n.yz;
        vec3 lighting=vec3(.58,.64,.72)+vec3(.5,.46,.41)*max(dot(n,vec3(.46,.81,.35)),0.);
        lighting*=mix(vec3(1.),vec3(.91,.73,.62),sunset);
        color=tint.rgb*lighting;
        float radius=length(position.yz);
        color+=step(29.,radius)*sunset*vec3(.4,.22,.09);
        if(night>.001){
          float t=dot(position.yz,vec2(.094,-.058))-.218*time;
          vec3 ink=.55+.45*cos(t+vec3(.0,2.4,4.4));
          vec3 glow=mix(vec3(.29,.58,.85),ink,.84);
          vec3 band=mix(glow*.573,glow*1.28+.176,smoothstep(27.,30.,radius));
          color=mix(color,band+vec3(.15,.13,.075),night);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: 'varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}'
  })
  // All the exterior gondolas are drawn in a single instanced pass. Their suspension
  // points follow the spinning rim but the benches stay horizontal.
  const b = new Batch()
  b.box(0, 0, 0, 3.12, 0.69, 2.14, 0xffffff, 1)
  b.box(0, 0.69, 0, 3.15, 1.26, 2.18, 0x314858)
  b.box(0, 1.95, 0, 3.24, 0.22, 2.27, 0xffffff, 1)
  b.box(0, 2.17, 0, 0.24, 0.55, 0.23, 0x5f6062)
  b.floor(0, 0.001, 0, 3.12, 2.14, 0x504949)
  b.box(0, 0.57, 0, 3.17, 0.067, 2.2, 0xfff8dd)
  b.box(0, 1.86, 0, 3.18, 0.055, 2.2, 0x889fa4)
  for (const k of [-1, 1]) b.box(k * 1.49, 0.68, 0, 0.11, 1.29, 2.21, 0xfff8dd)
  const material = new T.ShaderMaterial({
    uniforms: { sunset: U.sunset, night: U.night },
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 tint;
      varying vec3 ink;
      void main(){
        vec3 c=mix(tint.rgb,instanceColor,tint.a);
        ink=c*(.78+.23*normal.y+.1*normal.x+.08*normal.z);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 ink;
      uniform float sunset,night;
      void main(){
        vec3 c=mix(ink,ink*vec3(.92,.68,.56),sunset);
        float glass=1.-smoothstep(.33,.47,max(ink.r,max(ink.g,ink.b)));
        vec3 interior=mix(ink*vec3(.77,.74,.79),vec3(.91,.628,.397),glass*.72);
        gl_FragColor=vec4(mix(c,interior,night),1.);
      }
    `
  })
  const seats = new T.InstancedMesh(b.geo(), material, count)
  seats.position.set(cabinX, axle, 0)
  seats.boundingSphere = new T.Sphere(new T.Vector3(), radius + 4)
  world.add(seats)
  const matrix = new T.Matrix4()
  const palette = [0xf18637, 0xe23b35, 0x1c8998, 0xffcf52]
  for (let i = 0; i < count; i++) seats.setColorAt(i, new T.Color(palette[i % 4]).convertLinearToSRGB())
  seats.instanceMatrix.setUsage(T.DynamicDrawUsage)
  let last = -10,
    hidden = -2
  return (phase, exclude = -1) => {
    if (phase === last && hidden === exclude) return
    phaseUniform.value = phase
    last = phase
    hidden = exclude
    for (let i = 0; i < count; i++) {
      const a = phase + i * spacing
      if (i === exclude) matrix.makeScale(0, 0, 0)
      else matrix.makeTranslation(0, radius * Math.cos(a) - drop, radius * Math.sin(a))
      seats.setMatrixAt(i, matrix)
    }
    seats.instanceMatrix.needsUpdate = true
  }
}
export function gondolaInterior() {
  const b = new Batch()
  const shell = 0xdd502c,
    rubber = 0x1e3038,
    ivory = 0xfff5e9,
    silver = 0xb8d0d4,
    linen = 0x236b73
  b.box(0, -0.105, 0, 2.16, 0.1, 3.09, 0x41484a)
  for (let i = -6; i <= 6; i++) b.box(0, -0.009, i * 0.22, 2.12, 0.011, 0.214, 0xb68f70)
  b.box(0, 2, 0, 2.28, 0.17, 3.23, shell)
  b.box(0, 1.985, 0, 2.14, 0.02, 3.09, ivory)
  for (const q of [-1, 1]) {
    b.box(q * 0.57, 1.97, 0, 0.088, 0.02, 1.9, 0xfff3d1, 5)
    b.box(q * 0.92, 0.62, 0, 0.12, 0.08, 2.84, silver)
    for (const s of [-1, 1]) {
      const x = q * 1.01,
        z = s * 1.48
      b.box(x, 0.57, z, 0.108, 1.39, 0.101, shell)
      b.box(x * 0.96, 0.63, z * 0.96, 0.07, 1.34, 0.066, ivory)
      b.box(q * 0.98, 0.6, s * 0.44, 0.056, 1.34, 0.05, rubber)
      b.box(q * 0.96, 0.61, s * 0.44, 0.03, 1.35, 0.026, silver)
      b.box(q * 0.96, 0.73, s * 1.08, 0.128, 0.084, 0.04, silver)
    }
    for (const [x, z, w, d] of [
      [0, q * 1.49, 2.15, 0.09],
      [q * 1.03, 0, 0.083, 3.07]
    ]) {
      b.box(x, 0, z, w, 0.64, d, ivory)
      b.box(x, 0.54, z, w + 0.053, 0.092, d + 0.048, shell)
      b.box(x, 0.63, z, w + 0.018, 0.035, d + 0.022, rubber)
      b.box(x, 1.87, z, w + 0.026, 0.12, d + 0.021, ivory)
      b.box(x, 1.837, z, w, 0.046, d, rubber)
    }
    b.beam([-0.94, 0.757, q * 1.37], [0.94, 0.757, q * 1.37], 0.018, silver, 8)
    b.box(0, 0.18, q * 1.438, 1.11, 0.266, 0.02, rubber)
    for (let j = 0; j < 6; j++) b.box(0, 0.19 + j * 0.044, q * 1.423, 1.08, 0.029, 0.015, 0xada398)
    b.box(0, 0.475, q * 1.44, 2.04, 0.012, 0.024, silver)
    for (const i of [-1, 1]) {
      b.box(0.92 * i, 0.713, q * 1.37, 0.055, 0.078, 0.086, 0x657079)
      b.box(0.92 * i, 0.16, q * 1.37, 0.026, 0.57, 0.026, ivory)
      b.box(0.92 * i, 0.164, q * 1.371, 0.03, 0.05, 0.055, silver)
      b.box(0.92 * i, 1.795, q * 1.386, 0.09, 0.142, 0.034, silver)
      b.box(0.92 * i, 1.833, q * 1.36, 0.021, 0.021, 0.022, rubber)
      b.box(0.92 * i, 1.766, q * 1.36, 0.021, 0.021, 0.022, rubber)
    }
    b.box(q * 0.8, 0.08, 0, 0.34, 0.294, 1.91, 0x394953)
    for (let i = -1; i <= 1; i++) {
      b.box(q * 0.75, 0.36, 0.69 * i, 0.46, 0.108, 0.678, linen, 6)
      b.box(q * 0.52, 0.418, 0.69 * i, 0.009, 0.008, 0.668, 0x82c6b2)
    }
    b.box(q * 0.957, 0.45, 0, 0.053, 0.41, 2.08, linen, 6)
    b.box(q * 0.939, 0.854, 0, 0.074, 0.022, 2.1, ivory)
    b.box(q * 0.936, 0.51, 0, 0.02, 0.018, 2.08, 0x66c7ae, 6)
  }
  b.box(0, 2.14, 0, 0.22, 0.59, 0.22, silver)
  return b
}
