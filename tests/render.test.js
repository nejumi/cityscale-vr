import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/graphics.js'
import { exterior } from '../src/exterior.js'
import { cityModel, fidelity } from '../src/models.js'
import { create, assess, build } from '../src/sim.js'
import { denseCity } from '../tools/dense.mjs'
test('city vertices retain positions, UVs, colors and material IDs when packed', () => {
  const b = new Batch()
  b.box(10, 3, -19, 9, 7.6, 3.1, 0x327899, 54)
  b.beam([2, 3, 5], [4, 8, 11], 0.13, 0xeacab1, 8)
  const mesh = b.cityMesh({}),
    attrs = mesh.geometry.attributes
  for (let i = 0; i < attrs.tint.count; i++) {
    for (let j = 0; j < 3; j++) {
      assert(Math.abs(attrs.position.array[3 * i + j] - b.pos[3 * i + j]) < 0.0001)
      assert(Math.abs(attrs.tint.array[4 * i + j] / 255 - b.colors[4 * i + j]) < 0.0001)
      assert(Math.abs(attrs.normal.array[3 * i + j] / 127 - b.norm[3 * i + j]) <= 0.004)
    }
    for (let j = 0; j < 2; j++) assert(Math.abs(attrs.uv.array[2 * i + j] - b.uv[2 * i + j]) < 0.0001)
    assert.equal(attrs.tint.getW(i), b.colors[4 * i + 3])
  }
})
test('distant cars and trains share texture coordinates and have a low triangle count', () => {
  for (const type of ['auto', 'rail']) {
    const m = exterior(type, true)
    assert(m.index.length / 3 <= 32)
    assert(m.pos.every(Number.isFinite))
    assert(m.uv.every(Number.isFinite))
    assert.equal(m.colors.length, (m.pos.length / 3) * 4)
    for (let i = 0; i < m.pos.length / 3; i++)
      if (m.colors[4 * i + 3] === 9)
        for (const j of [0, 1]) assert(m.uv[i * 2 + j] >= 0 && m.uv[i * 2 + j] <= 1)
  }
})
test('changing a park reuses rail geometry, changing tracks does not', () => {
  const c = create()
  let s = assess(c)
  const m1 = cityModel(c, s, {}).mesh
  const rail = m1.userData.rail
  assert.equal(build(c, 4, 4, 'park'), '')
  const m2 = cityModel(c, assess(c), {}, m1).mesh
  assert.equal(rail, m2.userData.rail)
  assert.equal(build(c, 0, 0, 'del'), '')
  const m3 = cityModel(c, assess(c), {}, m2).mesh
  assert.notEqual(rail, m3.userData.rail)
  const empty = create(true)
  const m4 = cityModel(empty, assess(empty), {}, m3).mesh
  fidelity(0, 0, true, true)
  assert.equal(m4.userData.rail.visible, false)
})
test('full-city detail changes do not recreate the rail buffer or touch the simulation', () => {
  const c = denseCity()
  const before = JSON.stringify(c)
  const { mesh } = cityModel(c, assess(c), {})
  const rail = mesh.userData.rail.geometry
  const buffer = rail.index.array
  const counts = []
  for (const [x, z, walking, light, eco] of [
    [0, 0, false, true, false],
    [0, 0, true, true, true],
    [-730, 3, true, true, true],
    [0, 0, false, true, false]
  ]) {
    fidelity(x, z, walking, light, false, 385, eco)
    assert.equal(rail.index.array, buffer)
    assert(rail.drawRange.count > 0 && rail.drawRange.count <= buffer.length)
    assert(
      rail.index.array.subarray(0, rail.drawRange.count).every((i) => i < rail.attributes.position.count)
    )
    counts.push(rail.drawRange.count)
  }
  assert(counts[0] > counts[1])
  assert.equal(counts[0], counts[3])
  assert.equal(JSON.stringify(c), before)
})
test('station fittings share geometry, disappear at altitude and release instance storage on a rebuild', () => {
  const counts = []
  for (const c of [create(), denseCity()]) {
    const root = cityModel(c, assess(c), {}).mesh
    const parts = root.userData.rail.children[0]
    assert(parts.isInstancedMesh)
    counts.push(parts.geometry.attributes.position.count)
    fidelity(0, 0, false, true)
    assert.equal(parts.count, 0)
    fidelity(0, 0, true, true)
    assert(parts.visible && parts.count > 0)
    assert(parts.count <= parts.instanceMatrix.count)
    fidelity(800, 800, true, true)
    assert(!parts.visible)
    let disposed = 0
    for (let item of [parts, parts.geometry]) item.addEventListener('dispose', () => disposed++)
    cityModel(create(true), assess(create(true)), {}, root)
    assert.equal(disposed, 2)
  }
  assert.equal(counts[0], counts[1])
})
