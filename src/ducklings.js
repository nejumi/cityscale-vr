import * as T from 'three'
import { L, rand } from './sim.js'
import { tr } from './i18n.js'
import { Batch } from './graphics.js'

const tau = Math.PI * 2
export const rescued = (a, i) => !!((a?.ducks || 0) & (1 << i))
export const birdCount = (a) => Number(rescued(a, 0)) + Number(rescued(a, 1)) + Number(rescued(a, 2))
export const firstLost = (a) => [0, 1, 2].find((i) => !rescued(a, i))
export function rescue(a, i) {
  if (a?.t !== 'park' || !Number.isInteger(i) || i < 0 || i > 2 || rescued(a, i)) return false
  a.ducks = (a.ducks || 0) | (1 << i)
  return true
}
// A child can find the first bird from the path, with no need to step into
// the fountain. The other two appear near the flowerbed and bench.
export function nests(a) {
  const side = rand(a.x, a.z, 11) > 0.5 ? 1 : -1
  return [
    { x: side * 1.748, z: 5.299, y: 0.077 },
    { x: -side * 4.763, z: 3.652 + rand(a.x, a.z) * 1.743, y: 0.319 },
    { x: side * 4.31, z: -1.337, y: 0.075 }
  ]
}
export function pondPrompt(a, xr) {
  if (a.ducks === 7) return tr('親子がそろったよ！　子ガモ3羽でおさんぽ')
  return (
    tr('迷子の子ガモを探そう') + '　' + birdCount(a) + '/3　' + (xr ? tr('A でヒント') : tr('E でヒント'))
  )
}
export const invite = (xr) => (xr ? tr('子ガモを指して右トリガーで呼ぶ') : tr('子ガモをクリックして呼ぶ'))
export function clue(a) {
  const lost = firstLost(a)
  if (lost === undefined) return pondPrompt(a, false)
  return [tr('公園の入口の道ばたを探そう'), tr('低い花だんのそばを探そう'), tr('ベンチの前で待っているよ')][
    lost
  ]
}
export function swim(time, index) {
  const theta = time * 0.296 - index * 0.387
  const r = 1.971 + 0.042 * Math.sin(theta * 4)
  return {
    x: r * Math.sin(theta),
    z: r * Math.cos(theta),
    y: 0.448 + 0.014 * Math.sin(time * 2.71 - index),
    yaw: theta + Math.PI / 2
  }
}
// With a quadratic turn into the water, every approach crosses the stone
// rim head-on and avoids the central column. Ease into the moving flock.
export function comeHome(start, time, age, order) {
  if (age >= 4.6) return swim(time, order)
  const R = Math.hypot(start.x, start.z),
    theta = Math.atan2(start.x, start.z)
  const phase = Math.min(1, age / 2.52)
  if (phase < 1) {
    const r = R + (1.968 - R) * phase
    const h = Math.max(0, 1 - ((r - 2.859) / 0.932) ** 2)
    const y = start.y + (0.448 - start.y) * phase + 0.434 * h + 0.048 * Math.abs(Math.sin(age * 10.6))
    return {
      x: r * Math.sin(theta),
      y,
      z: r * Math.cos(theta),
      yaw: theta + Math.PI + 0.1 * Math.sin(age * 10.6)
    }
  }
  const t = (age - 2.52) / 2.08
  const endTheta = (time - age + 4.6) * 0.296 - order * 0.387
  const span = Math.atan2(Math.sin(endTheta - theta), Math.cos(endTheta - theta))
  const angle = theta + span * t * t * (3 - 2 * t) + 0.296 * 2.08 * t * t * (t - 1)
  const r = 1.968 + 0.042 * Math.sin(angle * 4) * t
  const d = span > 0 ? -0.5 : 0.5
  const turn = d * Math.min(1, t * 5) + (d > 0 ? Math.max(0, (t - 0.7) / 0.3) : 0)
  return {
    x: r * Math.sin(angle),
    z: r * Math.cos(angle),
    y: 0.448 + 0.014 * t * Math.sin(time * 2.71 - order),
    yaw: angle + Math.PI * (1 + turn)
  }
}

function round(b, x, y, z, rx, ry, rz, col, n = 8, g = 4) {
  const point = (i, j) => {
    const a = (tau * i) / n,
      h = Math.PI * (j / g - 0.5)
    return [x + rx * Math.sin(a) * Math.cos(h), y + ry * Math.sin(h), z + rz * Math.cos(a) * Math.cos(h)]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < g; j++) {
      const p = point(i, j),
        q = point(i + 1, j),
        r = point(i + 1, j + 1),
        s = point(i, j + 1)
      if (!j) b.quad(p, r, s, s, col)
      else if (j === g - 1) b.quad(p, q, r, r, col)
      else b.quad(p, q, r, s, col)
      // Analytic ellipsoid gradients keep the silhouettes inexpensive.
      for (let k = b.pos.length - 12; k < b.pos.length; k += 3) {
        const X = (b.pos[k] - x) / (rx * rx),
          Y = (b.pos[k + 1] - y) / (ry * ry),
          Z = (b.pos[k + 2] - z) / (rz * rz)
        const magnitude = Math.hypot(X, Y, Z)
        b.norm[k] = X / magnitude
        b.norm[k + 1] = Y / magnitude
        b.norm[k + 2] = Z / magnitude
      }
    }
}
export function duck(parent) {
  const b = new Batch()
  const coat = parent ? 0xd3b687 : 0xf5b83a
  const cheek = parent ? 0x456359 : 0xffdd66
  const bill = parent ? 0xd1a934 : 0xf07b29
  round(b, 0, 0.148, -0.03, 0.168, 0.145, 0.255, coat, 10, 5)
  round(b, 0, 0.209, 0.12, 0.135, 0.106, 0.144, parent ? 0x99573a : 0xffda5a)
  round(b, 0, 0.321, 0.13, 0.139, 0.144, 0.141, cheek, 10, 6)
  round(b, 0, 0.294, 0.279, 0.087, 0.035, 0.079, bill, 8)
  for (const s of [-1, 1]) {
    round(b, 0.164 * s, 0.164, -0.066, 0.041, 0.076, 0.154, parent ? 0x694a39 : 0xe49728)
    round(b, 0.095 * s, 0.355, 0.22, 0.029, 0.033, 0.03, 0x2a241f, 6)
    round(b, 0.102 * s, 0.369, 0.243, 0.01, 0.01, 0.009, 0xffffed, 4, 3)
    round(b, 0.082 * s, 0.028, 0.067, 0.063, 0.024, 0.09, bill, 5, 3)
  }
  b.quad([-0.094, 0.135, -0.199], [0.091, 0.135, -0.2], [0, 0.254, -0.317], [0, 0.254, -0.317], coat)
  b.floor(0, 0.011, -0.061, 0.512, 0.82, 0xe0ffff, 72, 1)
  if (parent) for (let i = 0; i < b.pos.length; i++) b.pos[i] *= 1.392
  return b
}

// The city only draws one family, in the park the player has entered.
// Store just the three found bits on its lot. The paths resume in the pond.
export function family(mat) {
  const root = new T.Group()
  root.visible = false
  const flock = new T.InstancedMesh(duck(false).cityMesh(mat).geometry, mat, 3)
  const mother = new T.InstancedMesh(duck(true).cityMesh(mat).geometry, mat, 1)
  for (const mesh of [flock, mother]) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    root.add(mesh)
  }
  const m = new T.Matrix4()
  let park,
    home,
    clock = 0,
    last = -1
  const start = [],
    order = []
  const sphere = new T.Sphere()
  const point = new T.Vector3()
  const ring = new T.Mesh(
    new T.RingGeometry(0.314, 0.35, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffc640, side: T.DoubleSide })
  )
  root.add(ring)
  let until = 0
  function pose(mesh, i, q, angle) {
    m.makeRotationY(angle)
    m.setPosition(park.x * L + q.x, q.y, park.z * L + q.z)
    mesh.setMatrixAt(i, m)
  }
  function update(a, time) {
    clock = time
    root.visible = !!a
    if (!a) {
      park = null
      return
    }
    if (a !== park) {
      park = a
      home = nests(a)
      start.length = order.length = 0
      for (let i = 0; i < 3; i++) if (rescued(a, i)) order.push(i)
      until = 0
      last = -1
    }
    // Distant scenery needs no work. Update this little flock at up to 45 Hz.
    if (clock - last < 1 / 45) return
    last = clock
    const leader = swim(time, 0)
    pose(mother, 0, leader, leader.yaw)
    for (let i = 0; i < 3; i++) {
      const position = order.indexOf(i) + 1
      const nest = home[i]
      if (position) {
        const q = comeHome(nest, clock, clock - (start[i] ?? -50), position)
        pose(flock, i, q, q.yaw)
      } else {
        const turn = 0.385 * Math.sin(clock * 1.534 + i * 1.03)
        pose(flock, i, nest, turn + Math.atan2(-nest.x, 7.251 - nest.z))
      }
    }
    flock.instanceMatrix.needsUpdate = mother.instanceMatrix.needsUpdate = true
    const i = firstLost(a)
    ring.visible = clock < until && i !== undefined
    if (ring.visible) {
      const p = home[i]
      ring.scale.setScalar(1 + 0.12 * Math.sin(clock * 5))
      ring.position.set(a.x * L + p.x, p.y + 0.028, a.z * L + p.z)
    }
  }
  function hit(rc, a, foot) {
    if (!root.visible || park !== a || park.ducks === 7) return
    let best
    for (let i = 0; i < 3; i++) {
      if (rescued(a, i)) continue
      const q = home[i]
      const wx = park.x * L + q.x,
        wz = park.z * L + q.z
      const dx = foot.x - wx,
        dz = foot.z - wz,
        length2 = dx * dx + dz * dz
      if (length2 > 7.6 * 7.6) continue
      const u = Math.max(0, Math.min(1, -(q.x * dx + q.z * dz) / (length2 || 1)))
      if ((q.x + u * dx) ** 2 + (q.z + u * dz) ** 2 < 2.62 ** 2) continue
      sphere.center.set(wx, q.y + 0.234, wz).applyMatrix4(root.matrixWorld)
      sphere.radius = 0.368 * root.matrixWorld.getMaxScaleOnAxis()
      if (!rc.ray.intersectSphere(sphere, point)) continue
      const distance = rc.ray.origin.distanceTo(point)
      if (!best || distance < best.distance)
        best = { wx, wz, roof: q.y + 0.029, distance, scale: 4.946, action: 'duck', i, park }
    }
    return best
  }
  function call(a, i) {
    if (!park || park !== a || !rescue(park, i)) return false
    start[i] = clock
    order.push(i)
    until = 0
    return true
  }
  return {
    root,
    hit,
    call,
    update,
    hint() {
      until = clock + 8
    }
  }
}
