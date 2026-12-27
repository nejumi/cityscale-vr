import { excursionBoat, sailingLabel } from './cruise.js'
import { coachGraphics, decal } from './rail-art.js'
import { network, runningTime } from './transit.js'
import { gondolaInterior, wheelLabel } from './wheel.js'
import { tr, lang } from './i18n.js'
import * as T from 'three'
import { Batch } from './graphics.js'
import { L, key, dirs, limit, at } from './sim.js'
const pi = Math.PI,
  clamp = limit,
  V = T.Vector3
let prefix = ''
export function stationNames(s) {
  prefix = s
}
export const station = (a) =>
  a.z === 0
    ? { 0: prefix + tr('中央'), 6: tr('みなと公園'), '-6': tr('西工業団地') }[a.x] ||
      tr('汐風 ') + (a.x + 40) + tr(' 番')
    : prefix + ' ' + (a.x + 40) + '−' + (a.z + 26)
export const segment = (a, b) => station(a) + ' 〜 ' + station(b)
const dist = (p, q) => Math.hypot(p.x - q.x * L, p.z - q.z * L)
export function connections(s, p) {
  return s.tracks
    .flatMap((tr, i) =>
      [
        [tr.a, tr.b],
        [tr.b, tr.a]
      ].map(([a, b]) => ({ a, b, i, d: dist(p, a) }))
    )
    .sort((a, b) => a.d - b.d || b.b.x - a.b.x)
}
export function railTrip(s, p, index = 0) {
  const link = connections(s, p)[index]
  if (!link) return null
  return leg(s, link)
}
export function tripChoices(s, p, from, offset = 0, count = 6) {
  const graph = network(s.tracks)
  const boarding = from == null
  const ids = boarding
    ? graph.nodes.map((_, i) => i).sort((a, b) => dist(p, graph.nodes[a]) - dist(p, graph.nodes[b]) || a - b)
    : graph.destinations(from)
  const entries = ids.slice(offset, offset + count).map((i) => {
    const node = graph.nodes[i],
      name = station(node)
    if (boarding) return { i, name, details: Math.round(dist(p, node)) + ' m' }
    const { changes, segments, length } = graph.route(from, i)
    const details =
      length * L +
      ' m  ·  ' +
      tr('駅数 ') +
      segments.length +
      '  ·  ' +
      (changes ? tr('乗換 ') + changes : tr('直通'))
    return { i, name, details }
  })
  return { entries, total: ids.length, origin: graph.nodes[from] && station(graph.nodes[from]) }
}
export function itinerary(s, from, to) {
  const graph = network(s.tracks)
  const route = graph.route(from, to)
  if (!route) return null
  const legs = route.segments.map((i, k) => {
    const { a, b } = s.tracks[i]
    const forward = graph.ends[i][0] === route.stops[k]
    return leg(s, { a: forward ? a : b, b: forward ? b : a, i })
  })
  return stage(legs, 0)
}
function stage(legs, step) {
  const run = legs[step],
    next = legs[step + 1]
  return { ...run, legs, step, through: next && next.dx === run.dx, change: next && next.dx !== run.dx }
}
export function transfer(v) {
  return v?.arrived && v.change ? stage(v.legs, v.step + 1) : null
}
function leg(s, link) {
  const { a, b, i } = link,
    tr = s.tracks[i],
    D = tr.len * L,
    dir = a === tr.a ? 1 : -1
  return {
    kind: 'rail',
    a,
    b,
    index: i,
    length: D,
    travel: runningTime(D),
    dx: tr.dx,
    dz: tr.dz,
    yaw: tr.dx ? -pi / 2 : pi,
    x: L * a.x,
    z: L * a.z,
    y: tr.dx ? 7.62 : 14.62,
    dir,
    speed: 0,
    clock: -3.8,
    door: 1,
    remaining: D,
    arrived: false,
    eye: new V(-0.88, 1.19, 1.22)
  }
}
export function railStep(v, dt) {
  if (v.arrived) {
    v.door = limit(v.door + dt * 1.55)
    v.dwell = (v.dwell || 0) + dt
    if (v.through && !v.exit && v.dwell >= 2.2)
      Object.assign(v, stage(v.legs, v.step + 1), { clock: -1.8, dwell: 0 })
    return
  }
  v.clock += dt
  v.door = limit(-v.clock * 1.45)
  let k = limit(v.clock / v.travel),
    u = (1 - Math.cos(k * pi)) / 2
  v.remaining = v.length * (1 - u)
  v.speed = (v.length * pi * Math.sin(pi * k)) / (2 * v.travel)
  v.x = v.a.x * L + v.dir * v.dx * v.length * u
  v.z = v.a.z * L + v.dir * v.dz * v.length * u
  if (k === 1) {
    v.arrived = true
    v.speed = 0
  }
}
function paved(c, x, z) {
  const i = Math.round(x / L),
    j = Math.round(z / L),
    u = x - i * L,
    v = z - j * L
  if (at(c, i, j)?.t !== 'road') return false
  if (Math.abs(u) < 5.16 && Math.abs(v) < 5.16) return true
  if (Math.abs(v) < 5.16) return at(c, i + Math.sign(u), j)?.t === 'road'
  if (Math.abs(u) < 5.16) return at(c, i, j + Math.sign(v))?.t === 'road'
  return false
}
export function fits(c, x, z, yaw) {
  const a = Math.sin(yaw),
    b = Math.cos(yaw)
  for (let i of [-0.87, 0.87])
    for (let j of [-2.08, 0, 1.9]) if (!paved(c, x + b * i + a * j, z - a * i + b * j)) return false
  return true
}
export function findCar(c, s, pt, clearLots = 1) {
  let roads = Object.values(c.map)
    .filter((a) => a.t === 'road' && s.info[key(a.x, a.z)].ok)
    .sort((a, b) => dist(pt, a) - dist(pt, b))
  for (let a of roads)
    for (let [dx, dz] of dirs) {
      let open = true
      for (let j = 1; j <= clearLots; j++)
        if (at(c, a.x + dx * j, a.z + dz * j)?.t !== 'road') {
          open = false
          break
        }
      if (!open) continue
      let yaw = Math.atan2(-dx, -dz),
        x = a.x * L + dz * 2.32,
        z = a.z * L - dx * 2.32
      if (fits(c, x, z, yaw))
        return {
          kind: 'car',
          speed: 0,
          yaw,
          x,
          z,
          y: 0.06,
          steer: 0,
          blocked: false,
          eye: new V(0.37, 1.205, 0.064)
        }
    }
  return null
}
// Kinematic bicycle model, speed dependent steering and rolling resistance. Substeps protect narrow kerbs.
export function carStep(v, c, dt, input) {
  const { turn = 0, gas = 0, reverse = 0, brake = false } = input
  v.blocked = false
  for (let rem = dt; rem > 0; rem -= 1 / 100) {
    let step = Math.min(0.01, rem),
      dv = brake ? 0 : gas - reverse
    v.steer += (turn - v.steer) * (1 - Math.exp(-step * 7))
    if (dv * v.speed < 0) v.speed = Math.sign(v.speed) * Math.max(0, Math.abs(v.speed) - 8 * step)
    else v.speed += dv * (dv < 0 ? 2.6 : 3.54) * step
    v.speed =
      Math.sign(v.speed) *
      Math.max(0, Math.abs(v.speed) - step * (brake ? 10 : 0.23 + 0.014 * v.speed * v.speed))
    v.speed = limit(v.speed, -4.3, 14.8)
    let angle = v.steer * (0.56 - 0.25 * limit(Math.abs(v.speed) / 13)),
      next = v.yaw - (step * v.speed * Math.tan(angle)) / 2.65
    let x = v.x - Math.sin(next) * v.speed * step,
      z = v.z - Math.cos(next) * v.speed * step
    if (fits(c, x, z, next)) {
      v.x = x
      v.z = z
      v.yaw = next
    } else {
      v.speed = 0
      v.blocked = true
    }
  }
}
export function vehiclePose(v) {
  let pos = v.eye.clone().applyAxisAngle(new V(0, 1, 0), v.yaw)
  pos.x += v.x
  pos.z += v.z
  pos.y += v.y
  return pos
}
export function caption(v, xr = false) {
  if (v.kind === 'boat') return sailingLabel(v, xr)
  if (v.kind === 'wheel') return wheelLabel(v, xr)
  if (v.kind === 'car')
    return (
      Math.round(Math.abs(v.speed) * 3.6) +
      ' km/h　' +
      (v.blocked
        ? tr('道路の端です。切り返してください')
        : xr
          ? tr('右トリガー 加速　左トリガー 制動・後退　左スティック 操舵　A 降車')
          : tr('W 加速　S 制動・後退　A / D 操舵　Space ブレーキ　F 降車'))
    )
  if (v.arrived && v.change)
    return (
      station(v.b) +
      tr(' に到着　') +
      (xr ? tr('X → 視察 → 乗り換え') : tr('K で乗り換え')) +
      '　→ ' +
      station(v.legs.at(-1).b)
    )
  if (v.arrived && v.through) return station(v.b) + tr(' に停車中　次は ') + station(v.legs[v.step + 1].b)
  const dest = v.legs?.length > 1 ? v.step + 1 + ' / ' + v.legs.length + '　' : ''
  return (
    dest +
    ((v.arrived
      ? station(v.b) + tr(' に到着　') + (xr ? 'A' : 'F') + tr(' で降車')
      : v.clock < 0
        ? station(v.a) + tr(' 発　') + station(v.b) + tr(' 行き　まもなく発車')
        : tr('次は ') +
          station(v.b) +
          tr('　あと ') +
          Math.ceil(v.remaining) +
          ' m　' +
          Math.round(v.speed * 3.6) +
          ' km/h') +
      (v.exit && !v.arrived ? tr('　降車予約済み') : ''))
  )
}
function display(parent, w, h, x, y, z, yaw, pitch = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = Math.round((768 * h) / w)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }))
  o.rotation.set(pitch, yaw, 0, 'YXZ')
  o.position.set(x, y, z)
  parent.add(o)
  return { canvas, tex, plane: o, g: canvas.getContext('2d') }
}
// A small, mipmapped material tile shared by both cabins. Red = grain,
// green = patterned moquette. No dynamic lights or additional draw passes.
let weave
function cabinTile() {
  if (weave) return weave
  const size = 128,
    texels = new Uint8Array(size * size * 4)
  let seed = 91
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      let i = (y * size + x) * 4,
        speckle = seed >>> 24
      texels[i] = speckle
      texels[i + 1] = Math.min(
        255,
        69 +
          speckle * 0.32 +
          ((x + y) % 32 < 4 || (x - y + 128) % 32 < 3 ? 74 : 0) +
          (x % 16 < 3 && y % 16 < 3 ? 76 : 0)
      )
      texels[i + 2] = 255
      texels[i + 3] = 255
    }
  weave = new T.DataTexture(texels, size, size)
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.magFilter = T.LinearFilter
  weave.minFilter = T.LinearMipMapLinearFilter
  weave.generateMipmaps = true
  weave.needsUpdate = true
  return weave
}
function mesh(b, art = null) {
  const geo = b.geo()
  return new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      defines: art ? { CARRIAGE: 1 } : {},
      uniforms: { tile: { value: cabinTile() }, decals: { value: art?.tex } },
      vertexShader: `
 attribute vec4 tint;
 varying vec3 color; varying vec3 mat;
 #ifdef CARRIAGE
 varying vec3 localSeat;
 #endif
 void main(){
   vec3 n=normal;
   vec3 p=position;
   vec3 room=vec3(.93,.96,.99)+vec3(.07,.04,.01)*smoothstep(.5,1.8,p.y);
   float k=.78+.23*n.y+.105*n.z-.055*n.x;
   vec2 coord=abs(n.y)>.65?p.xz:abs(n.z)>.65?p.xy:p.zy;
   float fabric=step(5.5,tint.a);
   mat=vec3(coord*mix(5.,3.,fabric),fabric);
   if(tint.a==5.)k=1.12;
   if(fabric>.5)k*=.86+.14*smoothstep(.38,.73,p.y);
   color=tint.rgb*k*room;
   #ifdef CARRIAGE
   localSeat=p;
   if(tint.a==2.)mat=vec3(uv,-1.);
   // Approximate ceiling bounce, highlights on brushed rails, dark seams
   // under the cushions. Evaluate once per vertex.
   if(tint.a==3.){
     vec3 eye=normalize((modelViewMatrix*vec4(position,1.)).xyz);
     vec3 norm=normalize(normalMatrix*n);
     float highlight=pow(abs(dot(norm,eye)),9.);
     color=tint.rgb*(.52+.25*n.y+.12*n.z+.49*highlight);
   }
   if(tint.a==6.){
     color*=.82+.18*smoothstep(.5,.72,p.y);
     color+=vec3(.06,.13,.16)*max(n.y,0.);
   }
   #endif
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `
 varying vec3 color; varying vec3 mat; uniform sampler2D tile;
 #ifdef CARRIAGE
 varying vec3 localSeat;
 uniform sampler2D decals;
 #endif
 void main(){
   #ifdef CARRIAGE
   if(mat.z<-.5){
     gl_FragColor=vec4(texture2D(decals,mat.xy).rgb*.97,1.);
     return;
   }
   #endif
   vec2 grain=texture2D(tile,mat.xy).rg-.5;
   vec3 base=color+grain.r*.049+mat.z*grain.g*vec3(.24,.43,.45);
   #ifdef CARRIAGE
   vec3 p=localSeat;
   float x=abs(p.x),z=abs(p.z);
   float occlusion=smoothstep(.5,1.15,x)*(1.-smoothstep(2.8,3.42,z));
   occlusion=max(occlusion,smoothstep(5.6,5.96,z));
   base*=1.-.55*occlusion*(1.-smoothstep(.0,.38,p.y));
   if(p.y<.035){
     // Broad pools of daylight through the carriage windows, no shadow pass.
     float u=p.z+.56*p.x;
     float l=1.-smoothstep(.82,1.14,abs(mod(u+1.02,2.04)-1.02));
     float sky=l*(1.-smoothstep(2.9,3.4,abs(u)))*(.4+.3*p.x);
     base+=vec3(.19,.18,.14)*sky;
     base+=.06*(1.-smoothstep(.0,.21,abs(x-.61)));
   }
   #endif
   gl_FragColor=vec4(base,1.);
 }`
    })
  )
}
const silver = 0xd7e0e4,
  black = 0x15222c,
  trim = 0x495464,
  cream = 0xf9f6eb,
  blue = 0x0b7881
function coach(parent) {
  let b = new Batch(),
    doors = [],
    panels = [new Batch(), new Batch()]
  const graphics = coachGraphics()
  const w = 1.445
  b.box(0, -0.12, 0, 2 * w, 0.12, 12, 0x74838b)
  for (let j = -3; j <= 3; j++) b.box(0, 0.004, j * 1.55, 2 * w, 0.002, 0.005, 0x4d5660)
  for (let q of [-1, 1]) {
    b.floor(q * 0.69, 0.009, 0, 0.205, 11.9, 0x8b979e)
    b.floor(q * 0.794, 0.012, 0, 0.011, 11.9, 0xced4d2)
  }
  b.box(0, 2.43, 0, 2 * w, 0.12, 12, cream)
  for (let q of [-1, 1]) {
    let X = w * q
    b.box(q * 0.67, 2.388, 0, 0.28, 0.045, 11.9, 0xfffce4, 5)
    b.box(q * 1.07, 2.31, 0, 0.32, 0.095, 12, 0xd4dbd8)
    for (let i = -3; i <= 3; i++) b.box(q * 1.07 + 0.029 * i, 2.305, 0, 0.009, 0.006, 11.92, 0x68747c)
    b.box(q * 0.919, 2.314, 0, 0.02, 0.016, 11.92, silver)
    b.box(q * 0.096, 2.414, 0, 0.12, 0.02, 11.9, trim)
    b.beam([0.86 * q, 2.105, -5.82], [0.86 * q, 2.105, 5.82], 0.022, silver, 10)
    b.box(X, 1.866, 0, 0.09, 0.57, 12, cream)
    b.box(X, 1.88, 0, 0.11, 0.045, 12, blue)
    // Framed posters above the two doorways and on both end walls.
    const face = (-pi * q) / 2
    for (const side of [-1, 1]) {
      b.box(1.378 * q, 1.94, 4.63 * side, 0.054, 0.39, 0.36, 0x99a5a4)
      decal(b, 1.345 * q, 1.95, 4.63 * side, 0.313, 0.37, face, side < 0 ? 1 : 2)
      b.box(1.372 * q, 1.958, 3.81 * side, 0.04, 0.345, 1.18, 0x305569)
      b.box(1.342 * q, 1.972, 3.81 * side, 0.021, 0.039, 1.18, 0xfcc868)
      for (let j = 0; j < 3; j++) {
        let y = 2.212 - j * 0.067
        b.box(1.343 * q, y, 3.83 * side, 0.014, 0.027, 0.9 - j * 0.1, 0xd6dfdb)
      }
    }
    // Low-profile luggage racks above the passengers' heads.
    for (let r = 0; r < 4; r++) b.box((1.07 + r * 0.079) * q, 1.917, 0, 0.024, 0.024, 5.88, silver, 3)
    b.beam([1.036 * q, 1.939, -2.97], [1.036 * q, 1.939, 2.97], 0.016, silver, 7)
    for (let zz of [-2.94, -1.04, 1.04, 2.94]) b.box(1.201 * q, 1.893, zz, 0.38, 0.032, 0.042, trim)
    decal(b, 1.356 * q, 1.468, 2.52, 0.39, 0.32, face, 1)
    for (let zz of [-5.4, 0, 5.4]) {
      let width = zz === 0 ? 6.22 : 1.2
      b.box(X, 0, zz, 0.1, 0.836, width, 0xe4e6e2)
      b.box(X, 0.769, zz, 0.158, 0.049, width, trim)
      b.box(X, 0.83, zz, 0.09, 0.03, width, 0x181e24)
      b.box(X, 1.816, zz, 0.081, 0.058, width, 0x18252f)
      b.box(X, 1.864, zz, 0.19, 0.046, width, silver)
      for (let k of [-1, 1]) {
        b.box(X, 0.8, zz + k * (width * 0.5 - 0.045), 0.12, 1.08, 0.09, trim)
        b.box(X, 1.385, zz + k * (width * 0.5 - 0.045), 0.13, 0.049, 0.112, silver)
      }
    }
    for (let i of [-1, 1]) {
      b.box(X, 0.8, i * 1.04, 0.081, 1.05, 0.071, black)
      b.box(X, 1.02, i * 1.04, 0.086, 0.36, 0.085, silver)
      b.box(X, 0.01, i * 3.12, 0.142, 1.91, 0.126, silver)
      b.box(X, 0.01, i * 4.78, 0.142, 1.91, 0.126, silver)
      b.box(X, 1.846, i * 3.94, 0.13, 0.136, 1.59, cream)
      b.box(q * 1.29, 0.009, i * 3.945, 0.23, 0.012, 1.67, 0xf4cc48)
      b.box(q * 1.13, 0.072, i * 5.36, 0.48, 0.36, 1, trim)
      for (let side of [-1, 1]) {
        let door = panels[(side + 1) / 2]
        door.move(X, i * 3.95 + side * 0.394)
        door.box(0, 0, 0, 0.044, 0.77, 0.788, 0xc1cdd1)
        door.box(0, 1.65, 0, 0.044, 0.204, 0.788, 0xc8d3d7)
        for (let k of [-1, 1]) door.box(0, 0.77, k * 0.356, 0.048, 0.88, 0.076, 0xb7c3c8)
        door.box(0, 0.77, 0, 0.05, 0.032, 0.72, ironColor)
        door.box(0, 1.65, 0, 0.05, 0.029, 0.72, ironColor)
        door.box(0, 0.03, -side * 0.394, 0.049, 1.79, 0.024, black)
        door.box(0, 0.44, 0, 0.048, 0.076, 0.76, blue)
      }
    }
    b.box(1.16 * q, 0.052, 0, 0.43, 0.32, 5.93, 0x526871)
    b.box(1.325 * q, 0.39, 0, 0.111, 0.51, 5.94, 0x1c4058)
    b.box(1.179 * q, 0.377, 0, 0.56, 0.082, 5.98, 0x164863)
    for (let j = -5; j <= 5; j++) {
      let z = j * 0.534
      const priority = j >= 3
      const cloth = priority ? 0xb65459 : j % 2 ? 0x226f9c : 0x206892
      const seam = priority ? 0xe99989 : 0x60adbc
      // Beveled, inclined cushion sections. End faces are hidden by dividers.
      const profile = [
        [0.895, 0.423],
        [0.895, 0.482],
        [0.926, 0.512],
        [1.214, 0.494],
        [1.223, 0.532],
        [1.281, 0.807],
        [1.312, 0.846],
        [1.384, 0.84],
        [1.387, 0.461]
      ]
      for (let n = 0; n < profile.length - 1; n++) {
        const [x, y] = profile[n],
          [xx, yy] = profile[n + 1]
        const v = (u, h, d) => [q * u, h, z + 0.261 * d * q]
        b.quad(v(x, y, 1), v(xx, yy, 1), v(xx, yy, -1), v(x, y, -1), n === 5 ? seam : cloth, 6)
      }
      for (let j of [-1, 1])
        b.wall(1.31 * q, 0.48, z + j * 0.263, 0.133, 0.34, 0, priority ? 0x8c4550 : 0x1c5269)
      b.floor(1.145 * q, 0.447, z, 0.48, 0.522, 0x162f4b)
    }
    for (let z of [-3, -1.551, 1.55, 3]) {
      b.beam([q * 0.869, 0.4, z], [q * 0.869, 2.35, z], 0.024, silver, 10)
      b.beam([q * 0.869, 0.72, z], [q * 1.34, 0.72, z], 0.021, silver, 9)
      if (Math.abs(z) === 3) b.box(q * 1.166, 0.091, z, 0.51, 0.75, 0.05, cream)
    }
    for (let j = -9; j <= 9; j++) {
      let z = 0.52 * j
      b.box(q * 0.86, 1.737, z, 0.041, 0.37, 0.037, 0x323e48)
      b.box(q * 0.86, 2.06, z, 0.052, 0.09, 0.048, silver)
      for (let k of [-1, 1]) b.beam([q * 0.86, 1.763, z], [q * 0.86, 1.637, z + k * 0.074], 0.012, white, 6)
      b.beam([q * 0.86, 1.637, z - 0.074], [q * 0.86, 1.637, z + 0.074], 0.016, white, 7)
    }
    b.box(0, 0, q * 6, 2.9, 2.45, 0.1, 0xe2e8e3)
    b.box(0, 0.005, q * 5.914, 1.15, 2.09, 0.05, silver)
    b.box(0, 0.78, q * 5.88, 0.86, 1.06, 0.04, 0x263845)
    b.box(0, 2.18, q * 5.84, 1.46, 0.15, 0.04, blue)
    // Window frame, inter-car bellows and sill.
    b.box(0, 0.05, q * 5.874, 0.98, 0.625, 0.038, 0xb4c1c3, 3)
    b.box(0, 0.05, q * 5.845, 0.92, 0.592, 0.03, 0xd9e4e1)
    for (let i = -2; i <= 2; i++) b.box(0.144 * i, 0.82, q * 5.844, 0.063, 0.96, 0.028, 0x2d4452)
    b.box(0, 0.8, q * 5.82, 0.9, 0.037, 0.028, 0x809098)
    for (let side of [-1, 1]) {
      let X = q * side * 0.981
      b.box(X, 1.01, q * 5.9, 0.663, 0.978, 0.044, 0x566873)
      b.box(X, 1.03, q * 5.87, 0.627, 0.934, 0.044, cream)
      decal(b, X, 1.062, q * 5.835, 0.558, 0.88, q === 1 ? pi : 0, 0)
      b.box(X, 0.287, q * 5.878, 0.632, 0.475, 0.03, 0xc5cfce)
      for (let j = 0; j < 5; j++) b.box(X, 0.342 + 0.078 * j, q * 5.848, 0.49, 0.02, 0.028, 0x8d9e9f)
    }
  }
  for (let i = 0; i < 2; i++) {
    let d = mesh(panels[i])
    parent.add(d)
    doors.push({ d, side: i * 2 - 1 })
  }
  // Give the cylindrical grab rails the same metallic response as the racks.
  for (let j = 0; j < b.colors.length; j += 4)
    if (
      b.colors[j + 3] === 0 &&
      Math.round(b.colors[j] * 255) === 215 &&
      Math.round(b.colors[j + 1] * 255) === 224
    )
      b.colors[j + 3] = 3
  for (let q of [-1, 1]) {
    b.box(q * 0.849, 1.964, 0.73, 0.09, 0.365, 1.982, 0x273441)
    b.box(q * 0.846, 2.323, 0.73, 0.09, 0.036, 1.978, 0x86949c)
    b.box(q * 0.846, 1.95, 0.73, 0.09, 0.016, 1.978, silver, 3)
    for (let z of [-0.03, 1.49]) b.box(0.858 * q, 2.294, z, 0.085, 0.138, 0.07, trim)
  }
  parent.add(mesh(b, graphics))
  const sign = display(parent, 1.922, 0.314, 0.797, 2.146, 0.73, -pi / 2)
  const face = sign.plane.clone()
  face.position.x = -0.797
  face.rotation.y = pi / 2
  parent.add(face)
  const screen = display(parent, 1.97, 0.35, 1.37, 2.143, -1.696, -pi / 2)
  let g = screen.g,
    lastLanguage = ''
  function lineSign() {
    lastLanguage = lang
    g.fillStyle = '#eeeadc'
    g.fillRect(0, 0, 768, 140)
    g.fillStyle = '#155461'
    g.font = 'bold 49px JP'
    g.fillText(tr('汐 風 線'), 28, 83, 216)
    g.font = 'bold 40px Arial'
    g.fillText('SEA BREEZE LINE', 253, 82, 500)
    g.fillStyle = '#1c9d9e'
    g.fillRect(0, 104, 768, 15)
    g.fillStyle = '#fbba49'
    g.fillRect(0, 120, 768, 6)
    screen.tex.needsUpdate = true
  }
  let lastMessage = ''
  return (v) => {
    if (lastLanguage !== lang) {
      graphics.update()
      lineSign()
    }
    for (let { d, side } of doors) d.position.z = side * v.door * 0.75
    const message = lang + station(v.b) + Math.ceil(v.remaining) + v.arrived + v.through + v.change + v.exit
    if (lastMessage === message) return
    lastMessage = message
    {
      const { g, tex } = sign
      g.fillStyle = '#0b202a'
      g.fillRect(0, 0, 768, 136)
      g.fillStyle = '#42e4bf'
      g.font = 'bold 32px JP'
      g.fillText(
        v.arrived
          ? v.change
            ? tr('乗り換え')
            : v.through
              ? tr('停車中')
              : tr('到 着')
          : v.exit
            ? tr('降車予約')
            : tr('次 は'),
        21,
        74,
        125
      )
      g.font = 'bold 52px JP'
      g.fillStyle = '#f7fafb'
      g.fillText(station(v.b), 160, 79, 386)
      g.font = 'bold 36px Arial'
      g.fillStyle = '#ffca78'
      g.fillText(Math.ceil(v.remaining) + ' m', 579, 75, 170)
      g.fillStyle = '#37b9ba'
      g.fillRect(0, 111, 768 * (1 - v.remaining / v.length), 12)
      tex.needsUpdate = true
    }
  }
}
const white = 0xffffff,
  ironColor = 0x394756
function wheelTube(b, x, y, z, r, t, col, N = 40) {
  for (let i = 0; i < N; i++) {
    let a = (2 * pi * i) / N,
      d = a + (2 * pi) / N
    b.beam(
      [x + Math.sin(a) * r, y + Math.cos(a) * r, z],
      [x + Math.sin(d) * r, y + Math.cos(d) * r, z],
      t,
      col,
      7
    )
  }
}
// A single low resolution panorama feeds three mirrors. No cockpit, no stereo.
function rearView(parent, renderer, world) {
  const target = new T.WebGLRenderTarget(288, 80),
    rear = new T.PerspectiveCamera(32, 3.6, 0.15, 600)
  const mat = new T.ShaderMaterial({
    uniforms: { mirror: { value: target.texture } },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v;uniform sampler2D mirror;void main(){gl_FragColor=vec4(texture2D(mirror,v).rgb*vec3(.83,.89,.92)+vec3(.055,.07,.08),1.);}'
  })
  const panes = new Batch()
  for (let q of [-1, 0, 1]) {
    let x = q * 1.044,
      y = q ? 0.859 : 1.396,
      z = q ? -0.595 : -0.635,
      w = q ? 0.206 : 0.25,
      h = q ? 0.104 : 0.073
    panes.wall(x, y, z, w, h, 0, white)
    for (let i = panes.uv.length - 8; i < panes.uv.length; i += 2)
      panes.uv[i] = 0.5 - 0.283 * q + (0.5 - panes.uv[i]) * (q ? 0.41 : 0.617)
  }
  parent.add(panes.mesh(mat))
  let last = -1
  return (v, ms, lite) => {
    if (!v) {
      last = -1
      return
    }
    if (last >= 0 && ms - last < (lite ? 310 : 114)) return
    last = ms
    let x = Math.sin(v.yaw),
      z = Math.cos(v.yaw)
    rear.position.set(v.x + x * 1.91, 1.48, v.z + z * 1.91)
    rear.lookAt(v.x + x * 22, 0.79, v.z + z * 22)
    const previous = renderer.getRenderTarget(),
      enabled = renderer.xr.enabled
    try {
      renderer.xr.enabled = false
      renderer.setRenderTarget(target)
      renderer.render(world, rear)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.xr.enabled = enabled
    }
  }
}
function sedan(parent) {
  let b = new Batch(),
    steer = new Batch()
  b.box(0, 0.18, 0.28, 1.86, 0.12, 3.4, 0x252e37)
  b.box(0, 1.56, 0.36, 1.8, 0.073, 2.07, 0xb5b6b4)
  b.box(0, 0.52, -0.887, 1.86, 0.373, 0.69, black)
  b.box(0, 0.894, -0.892, 1.87, 0.047, 0.677, 0x434953)
  for (let j of [-1, 1]) {
    for (let k = 0; k < 5; k++) b.box(j * 0.448, 0.943, -1.135 + k * 0.016, 0.638, 0.004, 0.008, 0x232931)
    for (let i = 0; i < 10; i++) b.box(j * 0.726, 0.942, -0.838 + i * 0.014, 0.147, 0.004, 0.008, 0x2d3841)
    b.box(0.37 + j * 0.169, 0.792, -0.396, 0.164, 0.029, 0.028, 0x1a232c)
    b.box(0.37 + j * 0.242, 0.778, -0.396, 0.063, 0.053, 0.041, 0x272d35)
  }
  b.box(0, 0.835, -0.537, 1.862, 0.06, 0.024, 0x999fa4)
  b.box(0, 0.825, -0.519, 1.856, 0.016, 0.01, 0x52cbcf)
  b.box(0, 0.576, -1.735, 1.76, 0.172, 1.14, 0x435864)
  for (let q of [-1, 1]) {
    b.beam([q * 0.907, 0.864, -1.102], [q * 0.761, 1.603, -0.597], 0.067, 0x424b55, 9)
    b.beam([q * 0.874, 0.91, -1.09], [q * 0.719, 1.578, -0.589], 0.027, 0x96938d, 7)
    b.box(q * 0.9, 0.28, 0.429, 0.08, 0.53, 2.92, 0x222c35)
    b.box(q * 0.877, 0.789, 0.45, 0.082, 0.04, 2.7, 0x414953)
    b.box(q * 0.87, 0.635, 0.477, 0.09, 0.012, 2.672, 0xb9babe)
    b.box(q * 0.92, 0.7, 0.47, 0.125, 0.87, 0.13, 0x363f48)
    b.box(q * 0.94, 0.7, 1.52, 0.113, 0.87, 0.243, 0x393e42)
    b.box(q * 0.94, 0.82, -0.667, 0.29, 0.033, 0.097, black)
    b.box(q * 1.044, 0.838, -0.666, 0.239, 0.14, 0.092, 0x28323b)
    b.box(q * 1.044, 0.859, -0.609, 0.206, 0.104, 0.017, 0x91afc0)
    b.box(0.706 * q, 0.696, -0.516, 0.21, 0.11, 0.031, black)
    for (let i = 0; i < 6; i++) b.box(0.706 * q, 0.706 + i * 0.016, -0.493, 0.199, 0.006, 0.015, 0x7b8286)
    b.box(0.38 * q, 0.34, 0.2, 0.57, 0.138, 0.61, 0x343b43)
    b.box(0.38 * q, 0.34, 0.524, 0.57, 0.78, 0.14, 0x31373e)
    b.box(0.38 * q, 1.128, 0.53, 0.29, 0.211, 0.128, 0x323a44)
    for (let j = 0; j < 6; j++) b.box(0.38 * q, 0.57 + j * 0.076, 0.441, 0.49, 0.005, 0.014, 0x62686c)
    b.box(q * 0.388, 0.348, 1.29, 0.735, 0.195, 0.51, 0x33383d)
    b.box(q * 0.388, 0.536, 1.548, 0.735, 0.456, 0.086, 0x393f47)
  }
  b.box(0, 0.397, 1.77, 1.845, 0.425, 0.102, black)
  b.box(0, 1.489, -0.658, 0.025, 0.1, 0.025, black)
  b.box(0, 1.389, -0.664, 0.269, 0.087, 0.03, black)
  b.box(0, 1.396, -0.644, 0.25, 0.073, 0.009, 0x697786)
  b.box(0.374, 0.774, -0.497, 0.496, 0.232, 0.082, 0x121c26)
  b.box(0.374, 0.995, -0.506, 0.516, 0.03, 0.145, 0x34414e)
  b.box(-0.087, 0.669, -0.486, 0.386, 0.278, 0.083, black)
  b.box(0, 0.33, -0.083, 0.285, 0.24, 0.88, 0x2c3540)
  b.box(-0.024, 0.553, -0.214, 0.072, 0.138, 0.073, black)
  b.box(-0.024, 0.678, -0.214, 0.092, 0.042, 0.084, silver)
  wheelTube(steer, 0, 0, 0, 0.187, 0.022, 0x191d24, 52)
  wheelTube(steer, 0, 0, 0.011, 0.177, 0.0037, 0x818a91, 42)
  steer.box(0, -0.018, 0.008, 0.36, 0.036, 0.036, 0x343b42)
  steer.box(0, -0.154, 0.005, 0.052, 0.13, 0.032, black)
  steer.box(0, -0.156, 0.025, 0.009, 0.094, 0.008, silver)
  steer.beam([0, 0, -0.022], [0, 0, 0.045], 0.089, 0x2c3138, 18, 0.076)
  steer.box(0, -0.022, 0.047, 0.086, 0.005, 0.007, silver)
  steer.box(0, -0.006, 0.047, 0.062, 0.005, 0.007, silver)
  for (let i of [-1, 1])
    for (let j of [-1, 0, 1]) steer.box(0.121 * i + 0.019 * j, -0.007, 0.032, 0.014, 0.012, 0.007, 0x5f6974)
  const wheel = mesh(steer)
  wheel.position.set(0.37, 0.732, -0.343)
  wheel.rotation.x = -0.36
  parent.add(wheel, mesh(b))
  const speed = display(parent, 0.452, 0.184, 0.374, 0.887, -0.433, 0, -0.11)
  const map = display(parent, 0.341, 0.229, -0.087, 0.812, -0.419, 0, -0.095)
  return (v, c) => {
    wheel.rotation.z = -v.steer * 1.66
    const { g, tex } = speed
    let km = Math.round(Math.abs(v.speed) * 3.6)
    g.fillStyle = '#0d181e'
    g.fillRect(0, 0, 768, 312)
    for (let [x, p] of [
      [168, km / 60],
      [604, Math.abs(v.steer) * 0.7 + 0.15]
    ]) {
      for (let a of [1, p]) {
        g.lineWidth = 13
        g.strokeStyle = a === 1 ? '#354454' : '#65e5d9'
        g.beginPath()
        g.arc(x, 165, 128, pi * 0.74, pi * (0.74 + 1.52 * a))
        g.stroke()
      }
      for (let i = 0; i <= 24; i++) {
        let a = pi * (0.74 + (1.52 * i) / 24)
        g.fillStyle = '#aacdd0'
        g.fillRect(x + 110 * Math.cos(a), 165 + 110 * Math.sin(a), 4, 5)
      }
    }
    g.textAlign = 'center'
    g.fillStyle = 'white'
    g.font = 'bold 85px Arial'
    g.fillText(km, 382, 94)
    g.font = '30px Arial'
    g.fillText('km/h', 168, 145)
    g.fillStyle = '#57e2cd'
    g.font = 'bold 68px Arial'
    g.fillText(v.speed < -0.05 ? 'R' : 'D', 604, 188)
    g.font = '30px Arial'
    g.fillText('CITYSCALE', 168, 102, 175)
    g.fillStyle = '#fff'
    g.font = 'bold 32px JP'
    g.fillText(v.blocked ? (lang === 'ja' ? '停止' : 'STOP') : '', 168, 196)
    tex.needsUpdate = true
    const ctx = map.g
    ctx.fillStyle = '#182d37'
    ctx.fillRect(0, 0, 768, 516)
    ctx.save()
    ctx.translate(384, 300)
    ctx.rotate(v.yaw)
    const tx = Math.round(v.x / L),
      tz = Math.round(v.z / L)
    for (let x = tx - 10; x <= tx + 10; x++)
      for (let z = tz - 10; z <= tz + 10; z++) {
        const a = at(c, x, z),
          X = (x * L - v.x) * 2,
          Z = (z * L - v.z) * 2
        if (!a) continue
        if (a.t === 'road') {
          ctx.strokeStyle = '#7d99a3'
          ctx.lineWidth = 15
          ctx.lineCap = 'round'
          for (let [i, j] of dirs)
            if (at(c, x + i, z + j)?.t === 'road') {
              ctx.beginPath()
              ctx.moveTo(X, Z)
              ctx.lineTo(X + 25 * i, Z + 25 * j)
              ctx.stroke()
            }
          if (a.station) {
            ctx.fillStyle = '#ffbe71'
            ctx.beginPath()
            ctx.arc(X, Z, 9, 0, 2 * pi)
            ctx.fill()
          }
        } else {
          ctx.fillStyle = { r: '#27424b', c: '#385370', park: '#367056', hall: '#eac478' }[a.t] || '#394750'
          ctx.fillRect(X - 20, Z - 20, 40, 40)
        }
      }
    ctx.restore()
    ctx.fillStyle = '#55f2c5'
    ctx.beginPath()
    ctx.moveTo(384, 269)
    ctx.lineTo(363, 319)
    ctx.lineTo(384, 310)
    ctx.lineTo(405, 319)
    ctx.fill()
    ctx.fillStyle = '#183d49'
    ctx.fillRect(0, 0, 768, 74)
    ctx.fillStyle = 'white'
    ctx.font = '34px JP'
    ctx.fillText(c.name + '　' + (tx + 40) + '−' + (tz + 26) + tr(' 地区'), 34, 50, 510)
    ctx.fillText(km + ' km/h', 570, 50)
    map.tex.needsUpdate = true
  }
}
export function interiors(scene, renderer, world) {
  const train = new T.Group(),
    auto = new T.Group()
  let show, dashboard, mirrors, cabin, deck
  train.visible = auto.visible = false
  scene.add(train, auto)

  let last = -1,
    previous = null,
    lastLabel = ''
  return (v, c, ms, lite) => {
    train.visible = v?.kind === 'rail'
    auto.visible = v?.kind === 'car'
    if (train.visible && !show) show = coach(train)
    if (auto.visible && !dashboard) {
      dashboard = sedan(auto)
      mirrors = rearView(auto, renderer, world)
    }
    mirrors?.(auto.visible ? v : null, ms, lite)
    if (v !== previous) {
      last = -1
      lastLabel = ''
      previous = v
    }
    if (v?.kind === 'wheel' && !cabin) {
      cabin = mesh(gondolaInterior())
      scene.add(cabin)
    }
    if (cabin) cabin.visible = v?.kind === 'wheel'
    if (v?.kind === 'boat' && !deck) {
      deck = mesh(excursionBoat(true))
      scene.add(deck)
    }
    if (deck) deck.visible = v?.kind === 'boat'
    if (cabin?.visible || deck?.visible) {
      const interior = deck?.visible ? deck : cabin
      interior.position.set(v.x, v.y, v.z)
      interior.rotation.y = v.yaw
      return
    }
    if (!v) return
    let o = train.visible ? train : auto
    o.position.set(v.x, v.y, v.z)
    o.rotation.y = v.yaw
    if (ms - last > (lite ? 120 : 68) || last < 0) {
      last = ms
      if (train.visible) {
        let label =
          lang +
          station(v.b) +
          Math.ceil(v.remaining) +
          v.arrived +
          v.exit +
          v.change +
          v.through +
          Math.round(v.door * 25)
        if (label !== lastLabel) {
          lastLabel = label
          show(v)
        }
      } else dashboard(v, c)
    }
  }
}
