import test from 'node:test'
import assert from 'node:assert/strict'
import {
  area,
  create,
  cityName,
  assess,
  migrate,
  key,
  at,
  L,
  xmin,
  xmax,
  zmin,
  zmax,
  land
} from '../src/sim.js'
import {
  stationNames,
  station,
  connections,
  railTrip,
  railStep,
  carStep,
  findCar,
  fits
} from '../src/vehicles.js'
import { exterior } from '../src/exterior.js'
test('land, upgrade from 0.1 and Unicode city identity', () => {
  const c = create()
  assert.equal(area, 2311)
  assert.equal(area - Object.keys(c.map).length, 2105)
  for (let i = xmin; i < -13; i++) delete c.map[key(i, 0)]
  delete c.name
  delete c.expanded
  migrate(c)
  assert.equal(assess(c).pop, 1085)
  assert.equal(cityName('   星ノ浦市 '), '星ノ浦市')
  assert.equal(cityName('南朝凪みなと中央市第1'), '')
  for (let s of ['', '<img>', '市\n町', '  ']) assert.equal(cityName(s), '')
  stationNames('星ノ浦')
  assert.equal(station(at(c, 0, 0)), '星ノ浦中央')
  let count = 0
  for (let z = zmin; z <= zmax; z++) for (let x = xmin; x <= xmax; x++) if (land(x, z)) count++
  assert.equal(count, area)
})
test('every direction runs from origin to destination with acceleration, braking and doors', () => {
  let c = create()
  at(c, 0, 3).station = true
  let s = assess(c),
    origin = { x: 0, z: 0 },
    lines = connections(s, origin)
  assert.equal(lines.length, 6)
  for (let [i, l] of lines.entries()) {
    let v = railTrip(s, origin, i)
    assert.equal(v.x, v.a.x * L)
    assert.equal(v.z, v.a.z * L)
    assert.equal(v.door, 1)
    railStep(v, 3.8 + v.travel / 2)
    assert.equal(v.door, 0)
    assert(v.speed > 0 && v.speed < 16)
    assert(Math.abs(v.remaining - v.length / 2) < 0.0001)
    railStep(v, v.travel / 2 + 0.01)
    assert(v.arrived)
    assert.equal(v.x, l.b.x * L)
    assert.equal(v.z, l.b.z * L)
    assert.equal(v.speed, 0)
    railStep(v, 1)
    assert.equal(v.door, 1)
  }
})
test('bicycle motion independent of refresh rate, respects kerbs, stops and reverses', () => {
  let c = create(),
    s = assess(c),
    result = []
  for (let rate of [36, 72, 90, 120]) {
    let v = findCar(c, s, { x: 24, z: 65 })
    for (let i = 0; i < rate * 3; i++) carStep(v, c, 1 / rate, { gas: 1 })
    assert(v.speed > 6)
    result.push(v.x)
    for (let i = 0; i < rate * 12; i++) carStep(v, c, 1 / rate, { gas: 1, turn: 1 })
    assert(fits(c, v.x, v.z, v.yaw))
    assert(v.blocked)
    assert.equal(v.speed, 0)
    carStep(v, c, 0.15, { reverse: 1 })
    assert(v.speed < 0)
    carStep(v, c, 0.25, { brake: true })
    assert.equal(v.speed, 0)
  }
  assert(Math.max(...result) - Math.min(...result) < 0.05)
})
test('fleet assets fit the triangle budget and atlas', () => {
  for (let t of ['auto', 'bus', 'rail']) {
    const m = exterior(t),
      g = m.geo()
    assert(g.index.count / 3 < 225)
    assert(m.pos.every(Number.isFinite))
    assert(m.uv.every(Number.isFinite))
    for (let i = 0; i < m.pos.length / 3; i++)
      if (m.colors[i * 4 + 3] === 9) {
        for (let k of [i * 2, i * 2 + 1]) assert(m.uv[k] >= 0 && m.uv[k] <= 1)
      }
    g.dispose()
  }
})
