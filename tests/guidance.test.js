import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, at, key, L } from '../src/sim.js'
import { findCar, fits, carStep } from '../src/vehicles.js'
import { heading } from '../src/instruments.js'
import { cabinTrim, handwheel } from '../src/cockpit.js'
import {
  drives,
  assist,
  assistStep,
  endDistance,
  guidedRoute,
  release,
  nextTurn,
  sidewalkExit
} from '../src/guidance.js'
import { assignFleet, driveFleet, signalGap } from '../src/traffic.js'

const begin = (c) => findCar(c, assess(c), { x: 24, z: 64 })
test('offered routes reach every kind of destination in the sample city with live traffic', () => {
  const c = create(),
    s = assess(c),
    v = begin(c)
  const data = JSON.stringify(c)
  const offers = drives(c, v)
  assert.equal(offers.length, 11)
  const turns = new Set()
  for (const offer of offers) {
    const w = { ...v },
      cars = assignFleet(c, s)
    assert(assist(c, w, offer))
    for (let t = 0; t < 190 && !w.arrived; t += 0.06) {
      const yaw = w.yaw,
        distance = w.distance
      turns.add(nextTurn(w).turn)
      assistStep(w, 0.06, { gas: 1 }, t, cars)
      driveFleet(cars, t, 0.06, w)
      assert(fits(c, w.x, w.z, w.yaw))
      assert(Math.abs(yaw - w.yaw) <= 0.302 * 0.06)
      assert(w.speed <= 10.8 && w.distance >= distance)
    }
    assert(w.arrived, offer.category)
    assert.equal(w.distance, endDistance(c, offer.path))
    assert.equal(w.speed, 0)
    const point = sidewalkExit(c, w, () => true)
    assert(point && !fits(c, point.x, point.z, point.yaw))
    assert(Math.hypot(w.x - point.x, w.z - point.z) < 16)
    assert(!sidewalkExit(c, w, () => false))
    if (!['road', 'waterfront', 'end'].includes(offer.category)) {
      const x = point.x - offer.x * L,
        z = point.z - offer.z * L
      assert(Math.abs(Math.atan2(x, z) - point.yaw) < 1e-6)
    }
  }
  assert.deepEqual([...turns].sort(), [-1, 0, 1])
  assert.equal(JSON.stringify(c), data)
})
test('site inspection follows connected roads, refuses an old plan after demolition, and works on undeveloped land', () => {
  const c = create(),
    v = begin(c),
    school = at(c, -2, -1)
  const plan = guidedRoute(c, v, school)
  assert.equal(plan.category, 'school')
  assert.equal(Math.abs(plan.path.at(-1).x - school.x) + Math.abs(plan.path.at(-1).z - school.z), 1)
  assert.equal(guidedRoute(c, v, plan.path[0]), undefined)
  const block = plan.path[1]
  delete c.map[key(block.x, block.z)]
  assert(!assist(c, v, plan))
  assert(!v.guide)
  const town = create(true),
    car = begin(town)
  const end = drives(town, car).find((d) => d.category === 'end')
  assert(end && end.path.length > 20)
  assert(assist(town, car, end))
  for (let i = 0; i < 1500 && !car.arrived; i++) assistStep(car, 0.06, { gas: 1 }, i * 0.06)
  assert(car.arrived)
})
test('throttle, coasting, emergency stop, signal and waiting car permit a manual takeover', () => {
  const c = create(),
    speeds = []
  for (const fps of [30, 60, 72, 90, 120]) {
    const v = begin(c)
    const a = at(c, -1, 0),
      b = at(c, 0, 0),
      d = at(c, 1, 0)
    assert(assist(c, v, { path: [a, b, d], x: 1, z: 0, category: 'road' }))
    for (let i = 0; i < fps; i++) assistStep(v, 1 / fps, { gas: 1 }, 13 + i / fps)
    speeds.push(v.distance)
    assert(v.speed > 2.6)
    assistStep(v, 1, {}, 14)
    assert.equal(v.speed, 0)
    assistStep(v, 5, { gas: 1 }, 19)
    assert(v.waiting && !v.speed)
    assert(Math.abs(signalGap(v, 19)) < 0.001)
    const ahead = { ...v, x: v.x + 8 }
    assistStep(v, 2, { gas: 1 }, 28, [ahead])
    assert(v.waiting && !v.speed && v.x <= ahead.x - 5.76 + 0.001)
    assistStep(v, 1, { gas: 1 }, 29)
    assert(v.speed > 2.6)
    assistStep(v, 0.32, { gas: 1, brake: true }, 29.32)
    assert.equal(v.speed, 0)
    release(v)
    assert(!v.guide && !v.waiting && !v.arrived)
    carStep(v, c, 0.5, { reverse: 1 })
    assert(v.speed < 0)
  }
  assert(Math.max(...speeds) - Math.min(...speeds) < 0.03)
})
test('compass uses north as zero and both solid cabin batches stay within their geometry limits', () => {
  assert.deepEqual(
    [0, -1, -2, 1, 4, 5].map((a) => heading((a * Math.PI) / 2)),
    [0, 90, 180, 270, 0, 270]
  )
  for (const [b, cap] of [
    [cabinTrim(), 3800],
    [handwheel(), 1600]
  ]) {
    assert(b.index.length / 3 <= cap)
    assert(b.pos.every(Number.isFinite))
    assert(b.norm.every(Number.isFinite))
  }
})
import { portQuote, commitPort } from '../src/port-project.js'
test('after construction the assisted trip to South Pier ends by the pedestrian gate', () => {
  const c = create()
  assert(commitPort(c, portQuote(c, assess(c))))
  const w = begin(c),
    cars = assignFleet(c, assess(c)),
    list = drives(c, w)
  assert.equal(list.length, 12)
  assert(
    assist(
      c,
      w,
      list.find((o) => o.category === 'pier')
    )
  )
  for (let t = 0; t < 180 && !w.arrived; t += 0.04) {
    assistStep(w, 0.04, { gas: 1 }, t, cars)
    driveFleet(cars, t, 0.04, w)
    assert(fits(c, w.x, w.z, w.yaw))
  }
  assert(w.arrived)
  const p = sidewalkExit(c, w, () => true)
  assert(Math.abs(p.x - 144) < 13 && Math.abs(p.z - 192) < 13)
})
