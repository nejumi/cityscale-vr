import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { create, at, key, L } from '../src/sim.js'
import { table, makeRelief, insideLobby, neighborhoodKey } from '../src/diorama.js'
import { silhouette } from '../src/skyline.js'
test('each tiny lot leads to its full-size counterpart in the city and in a new town', () => {
  for (const c of [create(), create(true)]) {
    const hall = Object.values(c.map).find((a) => a.t === 'hall')
    const { mesh, cells, hit } = makeRelief(c, hall, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    assert(mesh.geometry.index.count / 3 < 3000)
    assert(cells.length >= 190 && cells.length <= 17 * 13)
    for (const cell of cells) {
      const ray = new T.Raycaster(new T.Vector3(cell.wx, 3, cell.wz), new T.Vector3(0, -1, 0))
      const m = hit(ray)
      assert.equal(m.x, cell.x)
      assert.equal(m.z, cell.z)
      assert(Math.abs(cell.wx - hall.x * L - table.x) < table.w / 2)
      assert(Math.abs(cell.wz - hall.z * L - table.z) < table.d / 2)
      assert(m.distance > 1)
    }
    const landmark = cells.find((a) => a.x === 1 && a.z === -1)
    if (landmark) assert.equal(landmark.roof, table.y + silhouette(at(c, 1, -1)).height / 144 + 0.023)
    assert(insideLobby(hall, { x: hall.x * L + 4.31, z: hall.z * L + 4 }))
    assert(!insideLobby(hall, { x: hall.x * L + 4.31, z: hall.z * L - 2 }))
  }
})
test('growth, transit and demolition update the model while remote changes and occupancy do not', () => {
  const c = create(),
    hall = at(c, 1, 2)
  let stamp = neighborhoodKey(c, hall)
  c.map[key(-25, -16)] = { x: -25, z: -16, t: 'park', l: 1 }
  at(c, 1, -1).n--
  assert.equal(stamp, neighborhoodKey(c, hall))
  for (const change of [
    () => at(c, 1, -1).l--,
    () => delete c.map['1,-1'],
    () => (at(c, 0, 0).station = false),
    () => (at(c, -1, 0).arterial = true)
  ]) {
    change()
    const next = neighborhoodKey(c, hall)
    assert.notEqual(next, stamp)
    stamp = next
  }
})
import { plaques, atlasGeometry, hallTouch } from '../src/civic-art.js'
import { officeFurniture } from '../src/city-hall.js'
import { scaleTracks } from '../src/diorama.js'
import { assess } from '../src/sim.js'
test('ten distinct signs share one civic atlas with padding and never trigger from another room', () => {
  const hall = { x: 0, z: 0 }
  const mesh = new T.Mesh(atlasGeometry(), new T.MeshBasicMaterial())
  const ray = new T.Raycaster()
  const point = new T.Vector3()
  assert.equal(plaques.length, 10)
  for (const [i, [mode, u, v, w, h, x, y, z]] of plaques.entries()) {
    assert(u > 2 && v > 2 && u + w <= 2045 && v + h <= 1021)
    for (const [, a, b, c, d] of plaques.slice(i + 1))
      assert(u + w + 6 <= a || a + c + 6 <= u || v + h + 6 <= b || b + d + 6 <= v)
    const action = { budget: 'plan', rail: 'rail', passport: 'album', welcome: 'letters' }[mode]
    if (!action) continue
    const visitor = point.set(x, y, z + (action === 'letters' ? 2 : -1.4))
    const dir = new T.Vector3(0, 0, action === 'letters' ? -1 : 1)
    ray.set(visitor, dir)
    assert.equal(hallTouch(ray, mesh, hall, visitor)?.action, action)
    assert.equal(hallTouch(ray, mesh, hall, { z: -visitor.z }), undefined)
  }
  const furniture = officeFurniture(hall)
  assert(furniture.geometry.index.count / 3 < 5200)
  assert(furniture.geometry.attributes.position.array.every(Number.isFinite))
})
test('the model railway follows active lines and clears if the road connection is broken', () => {
  const c = create(),
    hall = at(c, 1, 2)
  const routes = () => scaleTracks(hall, assess(c).tracks)
  const open = routes()
  assert.equal(open.get('1,0'), 1)
  const stamp = neighborhoodKey(c, hall, open)
  delete c.map['-12,0']
  const shut = routes()
  assert.equal(shut.size, 0)
  assert.notEqual(stamp, neighborhoodKey(c, hall, shut))
})
