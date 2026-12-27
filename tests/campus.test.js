import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/graphics.js'
import { entrance } from '../src/campus.js'
import { silhouette } from '../src/skyline.js'
import { officeFurniture } from '../src/city-hall.js'
import { atlasGeometry, hallTouch } from '../src/civic-art.js'
import { create, assess } from '../src/sim.js'
import { neighborhoodKey, scaleTracks } from '../src/diorama.js'
import { Raycaster, Vector3, Mesh } from 'three'
test('expanded schools and hospitals add two floors in the city and invalidate the lobby model', () => {
  const city = create(),
    hall = city.map['1,2'],
    rail = scaleTracks(hall, assess(city).tracks)
  for (const id of ['-2,-1', '4,2']) {
    const a = city.map[id],
      p = silhouette(a)
    const before = neighborhoodKey(city, hall, rail)
    a.wing = true
    const next = silhouette(a)
    assert.equal(next.levels, p.levels + 2)
    assert.equal(next.sections[0].top, p.height)
    assert.notEqual(neighborhoodKey(city, hall, rail), before)
    for (const face of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const b = new Batch()
      b.move(487, -271)
      entrance(b, a, next, face)
      assert(b.index.length > b.fittings.length)
      const indices = b.index.concat(b.fittings)
      assert(indices.every((v) => v >= 0 && v < b.pos.length / 3))
      assert(indices.length / 3 < 680)
      for (let i = 0; i < b.pos.length; i += 3) {
        assert(Math.abs(b.pos[i] - 487) < 12 && Math.abs(b.pos[i + 2] + 271) < 12)
        assert(b.pos[i + 1] > 0 && b.pos[i + 1] < next.height + 1)
        assert(Number.isFinite(b.norm[i] + b.norm[i + 1] + b.norm[i + 2]))
      }
    }
  }
})
test('service marks in City Hall have finite geometry and the news display is usable only from the lobby', () => {
  const hall = { x: 0, z: 0 },
    a = officeFurniture(hall, undefined, 'rush', true)
  assert(a.userData.goldCity && a.userData.award === 'rush')
  assert(a.geometry.attributes.position.array.every(Number.isFinite))
  const wall = new Mesh(atlasGeometry())
  const ray = new Raycaster(new Vector3(0, 2.85, 4), new Vector3(0, 0, -1))
  assert.equal(hallTouch(ray, wall, hall, { x: 0, z: 4 }).action, 'charter')
  assert.equal(hallTouch(ray, wall, hall, { x: 0, z: -3 }), undefined)
})
test('district UV storage has bounded error, retains material tags and falls back for out-of-range runs', () => {
  const data = [0, 1, 0.12345, 0.9994, 7.999999, 8, 8.001, 31.47, 67.56, 120.0021, 135.996]
  const b = new Batch()
  for (const value of data) b.wall(-3, 6, -4, 3, 8, 0, 0xffb173, 72, value, value)
  const g = b.cityMesh(undefined, true).geometry.attributes
  assert(g.uv.array instanceof Uint16Array)
  assert(g.position.array instanceof Float32Array)
  assert.equal(g.tint.getW(0) - 128, 72)
  for (const [i, n] of b.uv.entries()) {
    const v = g.uv.array[i],
      decoded = (v + 15 * Math.max(0, v - 32768)) / 4096
    assert(Math.abs(n - decoded) <= (n <= 8 ? 1 / 8192 : 1 / 512))
  }
  b.floor(4, 3, 1, 200, 8, 0, 4, 1)
  const raw = b.cityMesh(undefined, true).geometry.attributes
  assert.equal(raw.tint.getW(0), 72)
  assert(raw.uv.array instanceof Float32Array)
})
