import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, forecast, tick, gate } from '../src/sim.js'
import { pressure, distribute, roadCost, upkeep } from '../src/commute.js'
import { roadQuote, commitRoad, roadPage } from '../src/roadworks.js'
import { cityData, encodeCity, decodeCity } from '../src/save.js'
import { denseCity } from '../tools/dense.mjs'

test('a cohort splits between equal-length streets as the faster one fills up', () => {
  const a = { x: 0, z: 0 },
    b = { x: 1, z: 0 },
    c = { x: 0, z: 1 },
    d = { x: 1, z: 1 }
  const net = new Map([
    [a, [b, c]],
    [b, [a, d]],
    [c, [a, d]],
    [d, [b, c]]
  ])
  const stats = new Map([a, b, c, d].map((k) => [k, { flow: k === c ? 0 : 160 }]))
  const routes = [{ path: [a, b, d], traffic: 160, bus: 19 }]
  const state = distribute(net, (k) => stats.get(k), routes)
  assert(state.detours > 0 && state.detours < 160)
  assert.equal(routes.length, 2)
  assert.equal(stats.get(b).flow + stats.get(c).flow, 160)
  for (const k of [a, d]) assert.equal(stats.get(k).flow, 160)
  assert.equal(routes[0].bus + routes[1].bus, 19)
  // Both curb blocks still carry all drivers. Only the two parallel links gain relief.
  assert.equal(state.traffic, pressure(160, false))
  assert(stats.get(b).cong < state.traffic && stats.get(c).cong < state.traffic)
  assert(stats.get(b).delay + stats.get(c).delay < stats.get(a).delay)
  assert.equal(state.additional, 0)
})
test('a longer bypass beats the queue and a severed link removes it from consideration', () => {
  const roads = [
    { x: 0, z: 0 },
    { x: 1, z: 0 },
    { x: 2, z: 0 },
    { x: 2, z: 1 },
    { x: 1, z: 1 },
    { x: 0, z: 1 }
  ]
  const net = new Map(roads.map((b, i) => [b, [roads[(i + 1) % 6], roads[(i + 5) % 6]]]))
  for (const connected of [true, false]) {
    if (!connected) net.set(roads[5], [roads[0]])
    const stats = new Map(roads.map((b, i) => [b, { flow: i <= 2 ? 155 : 0 }]))
    const routes = [{ path: roads.slice(0, 3), traffic: 155, bus: 0 }]
    const state = distribute(net, (k) => stats.get(k), routes)
    assert.equal(state.detours > 0, connected)
    assert.equal(state.additional, 2 * state.detours)
    assert.equal(stats.get(roads[1]).flow, 155 - state.detours)
  }
})
test('a quote shows the real network and cost. Committing twice never charges twice', () => {
  const c = create(),
    before = structuredClone(c),
    s = assess(c),
    q = roadQuote(c, s, '0,0')
  assert.deepEqual(c, before)
  assert.equal(q.now.flow, 109)
  assert.equal(q.cost, roadCost)
  assert.equal(q.maintenance, upkeep)
  assert(q.future.delayMinutes < s.delayMinutes)
  assert.equal(q.future.netCash, s.netCash - upkeep)
  assert(commitRoad(c, q))
  assert(!commitRoad(c, q))
  assert(c.map['0,0'].station && c.map['0,0'].arterial)
  assert.equal(c.money, before.money - roadCost)
  const saved = decodeCity(encodeCity(c))
  assert.deepEqual(assess(saved), q.future)
  assert.deepEqual(
    roadPage(saved, assess(saved), 240, true).rows.map((r) => r.lot),
    [saved.map['0,0']]
  )
  const restore = roadQuote(c, assess(c), '0,0')
  assert(commitRoad(c, restore))
  assert.equal(c.money, before.money - roadCost)
  assert.deepEqual(c.map, before.map)
  assert.deepEqual(assess(c), s)
})
test('new traffic can spill onto nearby streets. The quote names the affected block', () => {
  const c = create(),
    s = assess(c),
    q = roadQuote(c, s, '0,1')
  assert(q.future.delayMinutes < s.delayMinutes)
  assert(q.spill > 0)
  assert.deepEqual([q.worst.x, q.worst.z], [0, 2])
  assert(roadPage(c, s, 0, false).next)
})
test('protect the city gate and reject expired, invalid, or unaffordable work and malformed imported data', () => {
  const c = create(),
    s = assess(c)
  assert.equal(roadQuote(c, s, gate), null)
  assert.equal(roadQuote(c, s, '1,2'), null)
  const q = roadQuote(c, s, '0,0')
  c.money = roadCost - 1
  assert(!commitRoad(c, q))
  c.money = roadCost
  tick(c)
  assert(!commitRoad(c, q))
  for (const [id, value] of [
    ['1,2', true],
    ['0,0', 9],
    [gate, true]
  ]) {
    const d = structuredClone(c)
    d.map[id].arterial = value
    assert.throws(() => cityData(d))
  }
})
test('monthly road and rail forecasts match subsequent play including time lost in queues', () => {
  const c = create()
  c.freq = 6
  const f = forecast(c)
  let s = assess(c),
    highest = s.traffic,
    total = 0
  for (let i = 0; i < 12; i++) {
    s = tick(c, s)
    total += s.delayMinutes
    highest = Math.max(highest, s.traffic)
  }
  assert.equal(f.avgDelay, Math.round(total / 12))
  assert.equal(f.peak, highest)
})
test('every diverted path respects actual roads, and no commuters are created in a full city', () => {
  const c = denseCity()
  const s = assess(c),
    snapshot = JSON.stringify(c)
  let cars = 0
  for (const { path, traffic } of s.routes) {
    cars += traffic
    assert(traffic >= 0 && Number.isInteger(traffic))
    assert.equal(new Set(path).size, path.length)
    for (let i = 1; i < path.length; i++) {
      const a = path[i],
        b = path[i - 1]
      assert.equal(a.t, 'road')
      assert.equal(Math.abs(a.x - b.x) + Math.abs(a.z - b.z), 1)
    }
  }
  assert(cars <= s.trips - s.byBus - s.riders)
  assert(s.detours <= cars)
  assert(Object.values(s.info).every((r) => r.flow >= 0))
  assert.deepEqual(assess(c), s)
  assert.equal(JSON.stringify(c), snapshot)
})
