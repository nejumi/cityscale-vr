import { tailor, sleeve } from './tailor.mjs'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptSimplifier as S } from 'meshoptimizer'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import sharp from 'sharp'
await S.ready
const input = process.argv[2] || '.'
const names = ['realistic-young-asian-man', 'chinese-woman-in-casual-clothes', 'realistic-woman', 'moving']
async function load(name) {
  const raw = read(input + '/' + name + '.glb')
  const length = raw.readUInt32LE(12)
  const gltf = JSON.parse(raw.subarray(20, 20 + length))
  const bin = raw.subarray(28 + length)
  const img = gltf.images[0],
    buf = gltf.bufferViews[img.bufferView]
  const tex = bin.subarray(buf.byteOffset || 0, (buf.byteOffset || 0) + buf.byteLength)
  delete gltf.materials
  delete gltf.images
  delete gltf.textures
  delete gltf.meshes[0].primitives[0].material
  gltf.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64')
  const { scene, animations } = await new GLTFLoader().parseAsync(JSON.stringify(gltf), '')
  let mesh
  scene.traverse((m) => {
    if (m.isMesh) mesh = m
  })
  let g = mesh.geometry
  g.computeBoundingBox()
  if (!mesh.isSkinnedMesh) {
    const box = g.boundingBox.clone()
    g.translate(0, -box.min.y, 0)
    g.scale(...Array(3).fill(1.8 / (box.max.y - box.min.y)))
  }
  return { scene, mesh, g, animations, tex }
}
globalThis.ProgressEvent = class {}
const reference = await load('moving')
const V = T.Vector3,
  TAU = 2 * Math.PI
function clip(name, num) {
  const { scene, mesh, animations } = reference
  const mixer = new T.AnimationMixer(scene),
    a = animations.find((a) => a.name === name),
    action = mixer.clipAction(a)
  action.play()
  const frames = []
  for (let j = 0; j < num; j++) {
    mixer.setTime((j * a.duration) / num)
    scene.updateMatrixWorld(true)
    const bones = mesh.skeleton.bones.map((n, i) =>
      n.matrixWorld.clone().multiply(mesh.skeleton.boneInverses[i])
    )
    frames.push(bones)
  }
  action.stop()
  return frames
}
const walk = clip('walk', 32),
  idle = clip('idle-subtle', 1)
const ref = reference.g.attributes
const pts = Array.from({ length: ref.position.count }, (_, i) => new V().fromBufferAttribute(ref.position, i))
// Transfer weights by matching nearby points at equivalent heights.
// Smooth on the welded surface to keep UV islands joined when limbs flex.
function transfer(g, points, which) {
  const neighbors = points.map(() => new Set()),
    refWidth = [0.87, 0.895, 0.87, 1][which]
  const positions = Float32Array.from(points.flatMap((v) => v.toArray()))
  const remap = S.generatePositionRemap(positions, 3)
  const ids = g.index.array
  for (let i = 0; i < ids.length; i += 3)
    for (let j = 0; j < 3; j++) {
      let a = remap[ids[i + j]],
        b = remap[ids[i + ((j + 1) % 3)]]
      neighbors[a].add(b)
      neighbors[b].add(a)
    }
  const bins = Array.from({ length: 37 }, () => [])
  pts.forEach((p, i) => bins[Math.floor(p.y * 20)].push(i))
  let groups = points.map((p, i) => {
    if (remap[i] !== i) return
    let w = new Float32Array(17),
      k = i
    if (which !== 3) {
      const x = p.x / refWidth,
        y = p.y,
        z = p.z
      let best = Infinity
      for (let j = Math.max(0, Math.floor(y * 20) - 2); j < Math.min(37, Math.floor(y * 20) + 3); j++)
        for (let id of bins[j]) {
          const q = pts[id],
            d = (q.x - x) ** 2 + (q.y - y) ** 2 + 0.41 * (q.z - z) ** 2
          if (d < best) {
            best = d
            k = id
          }
        }
    }
    for (let j = 0; j < 4; j++) w[ref.skinIndex.getComponent(k, j)] += ref.skinWeight.getComponent(k, j)
    return w
  })
  for (let pass = 0; pass < (which === 3 ? 1 : 7); pass++)
    groups = groups.map((w, i) => {
      if (!w || !neighbors[i].size) return w
      const weights = w.slice()
      for (let j of neighbors[i]) for (let k = 0; k < 17; k++) weights[k] += groups[j][k] / neighbors[i].size
      return weights.map((t) => t * 0.5)
    })
  return points.map((p, i) => {
    const w = groups[remap[i]]
    const { x, y } = p
    if (which === 3) return w
    const smooth = (a, b) => T.MathUtils.smoothstep(y, a, b)
    const force = (j, k, t, f) => {
      for (let l = 0; l < 17; l++) w[l] *= 1 - f
      w[j] += (1 - t) * f
      w[k] += t * f
    }
    if (y < 0.737) {
      const leg = x > 0 ? 11 : 14
      if (y < 0.225) force(leg + 2, leg + 1, smooth(0.068, 0.155), 1)
      else force(leg + 1, leg, smooth(0.35, 0.531), 1 - smooth(0.55, 0.737))
    } else if (which === 1 && y < 1.39) {
      const part = sleeve(x, y, which),
        f = smooth(0.737, 0.83) * (1 - smooth(1.11, 1.32))
      if (part) {
        const arm = part > 0 ? 5 : 8
        if (y < 0.91) force(arm + 2, arm + 1, smooth(0.783, 0.886), f)
        else force(arm + 1, arm, smooth(0.911, 1.087), f)
      } else {
        if (y < 1.068) force(0, 1, smooth(0.826, 1.041), f)
        else force(1, 2, smooth(1.07, 1.24), f)
      }
    }
    return w
  })
}
const buffers = [],
  tiles = []
const tile = 768
for (const [model, name] of names.entries()) {
  const { g, tex } = model === 3 ? reference : await load(name)
  tailor(g, model)
  const { position: p, uv, normal: n } = g.attributes
  const points = Array.from({ length: p.count }, (_, i) => new V().fromBufferAttribute(p, i))
  const f = Float32Array.from(points.flatMap((v) => v.toArray()))
  const weights = transfer(g, points, model)
  const image = await sharp(tex).resize(tile, tile).removeAlpha().raw().toBuffer()
  tiles.push({
    input: image,
    raw: { width: tile, height: tile, channels: 3 },
    left: tile * (model % 2),
    top: tile * (model >> 1)
  })
  const ids = Uint32Array.from(g.index.array)
  const [high] = S.simplify(ids, f, 3, 3420 * 3, 1)
  const [mid] = S.simplify(high, f, 3, 576 * 3, 1, ['Permissive'])
  const [far] = S.simplify(mid, f, 3, 88 * 3, 1, ['Permissive'])
  const selected = Array.from(new Set([...far, ...mid, ...high]))
  const index = new Map(selected.map((i, k) => [i, k]))
  const verts = Buffer.alloc(selected.length * 38)
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  // Keep the soles on the ground while preserving the lift on the swing leg.
  const frames = [...walk, idle[0]]
  const positions = frames.map((frame) => {
    const arr = selected.map((i) => {
      const target = new V()
      weights[i].forEach((w, j) => {
        if (w > 0.00001) target.addScaledVector(points[i].clone().applyMatrix4(frame[j]), w)
      })
      return target
    })
    const y = Math.min(...arr.map((p) => p.y))
    for (const p of arr) p.y -= y
    return arr
  })
  const scales = [0.245, 0.29, 0.17, 0.12, 0.062, 0.032, 0.05]
  let peak = Array(7).fill(0)
  selected.forEach((i, k) => {
    const o = k * 38,
      v = positions[32][k]
    v.toArray().forEach((c, l) => verts.writeInt16LE(Math.round(c * 16000), o + l * 2))
    const u = clamp(uv.getX(i), 0, 1),
      t = clamp(uv.getY(i), 0, 1)
    verts.writeUInt16LE(Math.round((u + (model % 2)) * 32767), o + 6)
    verts.writeUInt16LE(Math.round((t + (model >> 1)) * 32767), o + 8)
    const offset =
      (Math.min(tile - 1, Math.floor(t * tile)) * tile + Math.min(tile - 1, Math.floor(u * tile))) * 3
    for (let j = 0; j < 3; j++) {
      verts.writeInt8(Math.round(clamp(n.getComponent(i, j), -1, 1) * 127), o + 10 + j)
      verts[o + 13 + j] = image[offset + j]
    }
    // Three harmonics of the CC0 walk cycle fit in seven short vectors.
    for (let h = 0; h < 7; h++) {
      const d = new V()
      for (let j = 0; j < 32; j++) {
        const a = (TAU * j * Math.ceil(h / 2)) / 32
        d.addScaledVector(positions[j][k], h === 0 ? 1 / 32 : (h % 2 ? Math.cos(a) : Math.sin(a)) / 16)
      }
      if (!h) d.sub(v)
      d.toArray().forEach((c, l) => {
        peak[h] = Math.max(peak[h], Math.abs(c))
        verts.writeInt8(Math.round(127 * clamp(c / scales[h], -1, 1)), o + 16 + h * 3 + l)
      })
    }
  })
  const header = Uint16Array.from([selected.length, high.length, mid.length, far.length])
  buffers.push(
    Buffer.from(header.buffer),
    verts,
    ...[high, mid, far].map((a) => Buffer.from(Uint16Array.from(a, (i) => index.get(i)).buffer))
  )
  console.log(
    name,
    [...header],
    peak.map((k) => k.toFixed(3))
  )
}
write('assets/crowd.bin', Buffer.concat(buffers))
await sharp({ create: { width: 2 * tile, height: 2 * tile, channels: 3, background: '#999' } })
  .composite(tiles)
  .webp({ quality: 89 })
  .toFile('assets/wardrobe.webp')
