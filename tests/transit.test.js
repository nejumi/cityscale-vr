import { test } from 'node:test'
import assert from 'node:assert/strict'
import { network, assignRail, busyFirst } from '../src/transit.js'
import { assess, create, forecast } from '../src/sim.js'
import { denseCity } from '../tools/dense.mjs'
const at = (x, z) => ({ x, z })
const link = (a, b) => ({
  a,
  b,
  len: Math.abs(a.x - b.x) + Math.abs(a.z - b.z),
  dx: +(a.x !== b.x),
  dz: +(a.z !== b.z)
})
const west = at(-12, 0),
  central = at(0, 0),
  east = at(9, 0),
  north = at(0, 9),
  island = at(2, 15)
const lines = () => [link(west, central), link(central, east), link(central, north), link(island, at(9, 15))]
test('a through train stays on its line, a change of axis transfers once, isolated stations cannot connect', () => {
  const graph = network(lines())
  const straight = graph.route(graph.id(west), graph.id(east))
  assert.deepEqual(straight.stops, [0, 1, 2])
  assert.equal(straight.changes, 0)
  assert.equal(straight.length, 21)
  assert.equal(graph.route(graph.id(west), graph.id(island)), null)
  assert.equal(graph.commute(west, north).changes, 1)
  assert.equal(graph.commute(at(-30, -10), north), null)
  assert.deepEqual(graph.commute(north, west).segments, [2, 0])
})
test('riders count once, transfer once and consume capacity on every traveled link', () => {
  const tracks = lines(),
    passengers = new Map()
  const get = (p) => {
    if (!passengers.has(p)) passengers.set(p, {})
    return passengers.get(p)
  }
  const rail = assignRail(tracks, get, 1, 180)
  assert.equal(rail.ride(west, north, 200), 34)
  assert.equal(rail.ride(east, north, 200), 0)
  assert.equal(rail.totals.riders, 34)
  assert.equal(rail.totals.changing, 34)
  assert(rail.totals.denied > 0)
  assert.equal(get(central).transfers, 34)
  assert.equal(get(west).riders, 34)
  assert.equal(get(north).riders, 34)
  assert.deepEqual(
    tracks.map((t) => t.load),
    [34, 0, 34, 0]
  )
  assert.equal(busyFirst(tracks)[0], tracks[2])
  assert.equal(rail.ride(island, at(9, 15), 200), 34)
})
test('an unrelated line cannot inflate capacity, and reusing topology never reuses passengers', () => {
  const count = (tracks) => {
    const get = () => ({})
    const rail = assignRail(tracks, get, 2, 100)
    assert(tracks.every((t) => t.load === 0))
    return rail.ride(west, east, 500)
  }
  assert.equal(count(lines().slice(0, 2)), 68)
  assert.equal(count(lines()), 68)
  assert.equal(count(lines()), 68)
})
test('dense and small maps conserve passenger counts and respect per-link limits', () => {
  for (const c of [denseCity(), create()]) {
    const state = JSON.stringify(c)
    for (const freq of [1, 4, 10]) {
      const s = assess({ ...c, freq })
      assert(s.riders + s.byBus <= s.trips)
      assert(s.changing <= s.riders)
      assert.equal(
        Object.values(s.info).reduce((n, i) => n + (i.riders || 0), 0),
        s.riders * 2
      )
      assert(s.tracks.every((t) => t.load >= 0 && t.load <= t.capacity && t.capacity === freq * 34))
    }
    assert.equal(JSON.stringify(c), state)
  }
  const c = create()
  assert(assess(c).denied > 0)
  assert(assess({ ...c, freq: 6 }).denied < assess(c).denied)
  // Drivers now change streets as queues move. The busiest link can
  // change from month to month even while the whole city saves time.
  const extra = assess({ ...c, freq: 6 })
  assert(extra.traffic < assess(c).traffic)
  assert(forecast(c, { freq: 6 }).avgDelay < forecast(c).avgDelay)
})

import { itinerary, railStep, transfer, tripChoices, caption } from '../src/vehicles.js'
import { L } from '../src/sim.js'
test('direct riders keep their seat when the doors open at intermediate stops in either direction', () => {
  const s = { tracks: lines() }
  for (const [from, to] of [
    [0, 2],
    [2, 0]
  ]) {
    const v = itinerary(s, from, to)
    const yaw = v.yaw
    assert.equal(v.through, true)
    railStep(v, v.travel + 4)
    assert(v.arrived)
    railStep(v, 1)
    assert.equal(v.door, 1)
    assert.equal(v.step, 0)
    railStep(v, 1.5)
    assert.equal(v.yaw, yaw)
    assert.equal(v.step, 1)
    assert.equal(v.clock, -1.8)
    assert.equal(v.door, 1)
    assert.equal(v.x, 0)
    assert.equal(v.z, 0)
    assert(!v.arrived)
    assert(!v.through)
    railStep(v, v.travel + 2)
    railStep(v, 12)
    assert(v.arrived)
    assert.equal(v.x, (to === 2 ? east.x : west.x) * L)
    assert.equal(v.door, 1)
    assert(!transfer(v))
    assert.match(caption(v), /到着/)
  }
  const exit = itinerary(s, 0, 2)
  exit.exit = true
  railStep(exit, 99)
  railStep(exit, 99)
  assert(exit.arrived)
  assert.equal(exit.step, 0)
})
test('changing level always waits for the player and boards a new train on the chosen route', () => {
  const s = { tracks: lines() },
    v = itinerary(s, 0, 3)
  assert.equal(v.y, 7.62)
  assert(!transfer(v))
  railStep(v, 99)
  railStep(v, 99)
  assert.equal(v.step, 0)
  assert(v.arrived && v.change)
  assert.match(caption(v), /K/)
  assert.match(caption(v, true), /X/)
  const next = transfer(v)
  assert.equal(next.step, 1)
  assert.equal(next.index, 2)
  assert.equal(next.y, 14.62)
  assert.equal(next.door, 1)
  assert(!next.arrived)
  railStep(next, 99)
  assert.equal(next.z, north.z * L)
  assert(!transfer(next))
  assert(!itinerary(s, 0, 4))
})
test('the journey chooser pages through actual stations and only shows reachable destinations', () => {
  const s = { tracks: lines() },
    p = { x: 9 * L, z: 0 }
  const near = tripChoices(s, p, null, 0, 2)
  assert.equal(near.total, 6)
  assert.equal(near.entries[0].i, 2)
  const far = tripChoices(s, p, null, 2, 4)
  assert.equal(far.entries.length, 4)
  const travel = tripChoices(s, p, 0)
  assert.deepEqual(
    travel.entries.map((e) => e.i),
    [1, 2, 3]
  )
  assert.match(travel.entries[1].details, /直通/)
  assert.match(travel.entries[2].details, /乗換 1/)
})

import { corridors, trainOffset } from '../src/transit.js'
test('street-level trains stop at the same stations and follow full lines even with unordered pieces', () => {
  const tracks = lines().reverse(),
    { lines: services, owner, buffers } = corridors(tracks, L)
  assert.equal(services.length, 3)
  assert.equal(owner[2], owner[3])
  assert.notEqual(owner[1], owner[2])
  assert.deepEqual([...buffers], [3, 3, 2, 1])
  const service = services[owner[3]]
  assert.equal(service.total, 21 * L)
  assert.equal(service.stops.length, 2)
  const train = (t) => trainOffset(service, t)
  const { seconds } = service
  const stop = service.stops[1].seconds
  for (const t of [0, 1.85, 2 * seconds]) assert.equal(train(t), 0)
  for (const d of [-1.95, 0, 1.95]) {
    assert.equal(train(stop + d), 12 * L)
    assert.equal(train(seconds + d), 21 * L)
    assert.equal(train(2 * seconds - stop + d), 12 * L)
  }
  for (let t = 0; t < seconds * 2; t += 0.03) {
    assert(Math.abs(train(t) - train(t + 0.03)) < 16 * 0.03)
    assert(train(t) >= 0 && train(t) <= 21 * L)
  }
})
