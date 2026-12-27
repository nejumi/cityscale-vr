import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, create, L, at, near } from '../src/sim.js'
import { green, amber, signalHalf, signalPhase, stopLine, road } from '../src/roads.js'
import { lanePoint, lanePath, returnLoop, signalGap, assignFleet, driveFleet } from '../src/traffic.js'
import { Batch } from '../src/graphics.js'

test('opposing approaches share green, cross streets use an all-red interval', () => {
  const counts = [0, 0, 0]
  for (let t = 0; t < signalHalf * 2; t += 0.125) {
    const a = signalPhase(-39, -24, true, t),
      b = signalPhase(-39, -24, false, t)
    assert(a === 2 || b === 2)
    assert.equal(a, signalPhase(-39, -24, false, t + signalHalf))
    counts[a]++
  }
  assert.deepEqual(counts, [green * 8, amber * 8, (signalHalf * 2 - green - amber) * 8])
})
test('each approach has one upward striped face, stop line on the left and a visible signal', () => {
  const c = create(),
    b = new Batch()
  road(b, c, at(c, 0, 0))
  const lamps = [],
    walks = [],
    marks = []
  for (let i = 0; i < b.pos.length / 3; i += 4) {
    const k = b.colors[i * 4 + 3]
    if (k === 9) lamps.push(b.norm.slice(i * 3, i * 3 + 3))
    if (k === 18) walks.push(b.norm[i * 3 + 1])
    const u = [0, 1, 2, 3].reduce((s, j) => s + b.pos[(i + j) * 3] / 4, 0)
    const v = [0, 1, 2, 3].reduce((s, j) => s + b.pos[(i + j) * 3 + 2] / 4, 0)
    if (Math.abs(Math.max(Math.abs(u), Math.abs(v)) - stopLine) < 1e-5) marks.push([u, v])
  }
  assert.equal(lamps.length, 4)
  assert.equal(new Set(lamps.map((a) => a.map((v) => Math.round(v)).join())).size, 4)
  assert.deepEqual(walks, [1, 1, 1, 1])
  assert.deepEqual(marks, [
    [stopLine, 2.25],
    [-2.25, stopLine],
    [-stopLine, -2.25],
    [2.25, -stopLine]
  ])
})
test('traffic rejoins its original road on a real loop or turns around a dead end without jumping', () => {
  for (const city of [create(), create(true)]) {
    const path = [-12, -11, -10].map((x) => at(city, x, 0))
    const real = city.map['3,0'] ? [at(city, 1, 0), at(city, 2, 0), at(city, 3, 0)] : path
    const route = returnLoop(city, real)
    assert(route.length > real.length)
    for (let i = 0; i < route.length; i++) {
      assert(near(city, route[i].x, route[i].z).includes(route.at(i - 1)))
    }
    const nodes = lanePath(city, real)
    for (const h of [2.32, 7.83]) {
      let prior = lanePoint(nodes, 0, h)
      for (let k = 1; k <= nodes.length * L * 10; k++) {
        const q = lanePoint(nodes, k / 10, h)
        assert(Math.hypot(q.x - prior.x, q.z - prior.z) < 0.16)
        assert(Math.abs(q.fx ** 2 + q.fz ** 2 - 1) < 1e-8)
        assert(q.fx * prior.fx + q.fz * prior.fz > 0.99)
        prior = q
      }
    }
  }
})
test('a full-length bus waits behind the line then moves on green, including pause and restart', () => {
  const city = create(),
    path = [-1, 0, 1].map((x) => at(city, x, 0))
  const v = { nodes: lanePath(city, path), distance: 1, half: 4.78, cruise: 7, speed: 7 }
  lanePoint(v.nodes, v.distance, 2.32, v)
  for (let frame = 0; frame < 240; frame++) driveFleet([v], 13 + frame / 60, 1 / 60)
  assert(Math.abs(signalGap(v, 17)) < 0.001)
  assert(Math.abs(v.x + stopLine + 4.78 + 0.55) < 0.001)
  assert.equal(v.speed, 0)
  const before = { ...v }
  driveFleet([v], 26, 0)
  assert.deepEqual(v, before)
  for (let frame = 0; frame < 240; frame++) driveFleet([v], 26 + frame / 60, 1 / 60)
  assert(v.x > 0 && v.speed > 0)
})
test('ordinary city traffic brakes, queues and restarts and cannot cross the stop line on red', () => {
  const city = create(),
    stats = assess(city),
    snapshot = JSON.stringify(city)
  const fleet = assignFleet(city, stats)
  const stopped = new Set(),
    restarted = new Set()
  let queue = false
  assert(fleet.length > 20 && fleet.length <= 62)
  for (let i = 1; i <= 900; i++) {
    const t = i / 30
    const before = fleet.map((v) => signalGap(v, t))
    driveFleet(fleet, t, 1 / 30)
    fleet.forEach((v, j) => {
      assert(Number.isFinite(v.x + v.z + v.yaw))
      assert(v.speed / 30 <= before[j] + 0.00001)
      if (v.speed < 0.001) {
        if (before[j] < 0.01) stopped.add(v)
        else queue = true
      } else if (stopped.has(v)) restarted.add(v)
    })
  }
  assert(stopped.size > 2 && restarted.size > 2 && queue)
  assert.equal(JSON.stringify(city), snapshot)
})

test('walkers wait for a fresh green and have enough time to clear the zebra crossing', async () => {
  const { walkways, stroll } = await import('../src/sidewalk.js')
  const c = create(),
    paths = assignFleet(c, assess(c)),
    walks = walkways(c, paths)
  assert(walks.length >= 40 && walks.length <= 100)
  for (const w of walks) {
    stroll(c, w, 3, 0.05)
    assert(Math.abs(w.h) > 5.55 && Math.abs(w.h) < 8.005)
    assert(Number.isFinite(w.x + w.z + w.yaw + w.swing))
  }
  const w = { dx: 1, dz: 0, sign: 1, u: -5.84, h: 6.44, rate: 1.44, lateral: 0, from: -38, to: 42, step: 0 }
  for (let i = 0; i < 360; i++) stroll(c, w, 8 + i / 20, 1 / 20)
  assert.equal(w.u, -5.84)
  assert.equal(w.swing, 0)
  for (let i = 0; i < 169; i++) stroll(c, w, 26 + i / 20, 1 / 20)
  assert(w.u > 5.84)
  const before = structuredClone(w)
  stroll(c, w, 34.5, 0)
  assert.equal(w.step, before.step)
  assert.equal(w.u, before.u)
  assert.equal(w.swing, before.swing)
})

test('distant walkers drop fabric, facial and shoe geometry; stopped wheels stay still', async () => {
  const { pedestrian } = await import('../src/people.js')
  const near = pedestrian(),
    far = pedestrian(true)
  assert(near.index.length / 3 <= 200)
  assert(far.index.length / 3 <= 44 && far.index.length < near.index.length / 4)
  const c = create(),
    paths = assignFleet(c, assess(c))
  for (let i = 0; i < 100; i++) driveFleet(paths, i / 30, 1 / 30)
  const stopped = paths.find((v) => v.brake && v.speed === 0 && signalGap(v, 3.34) < 0.01)
  const turn = stopped.turn
  driveFleet(paths, 3.34, 1 / 30)
  assert(stopped.brake && stopped.turn === turn)
})
