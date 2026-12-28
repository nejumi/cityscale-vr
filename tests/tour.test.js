import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, key } from '../src/sim.js'
import { stampIds, stampCount, stamped, addStamp, excursion, goalReached, driveLength } from '../src/tour.js'
const setup = (empty) => {
  const c = create(empty)
  const hall = Object.values(c.map).find((b) => b.t === 'hall')
  return { c, hall, trip: (id) => excursion(c, assess(c), hall, id) }
}
test('the stamp book belongs to the city, including first-month awards, without financial effects', () => {
  let { c } = setup(false)
  const before = assess(c)
  assert.equal(stampCount(c), 0)
  for (const id of stampIds) {
    assert.equal(addStamp(c, id), true)
    assert.equal(addStamp(c, id), false)
    assert(stamped(c, id))
  }
  assert.equal(addStamp(c, 'constructor'), false)
  assert.equal(stampCount(JSON.parse(JSON.stringify(c))), 6)
  assert.equal(stampCount(create()), 0)
  assert.deepEqual(assess(c), before)
})
test('a new town has four activities and can unlock the wheel before building rail or parks', () => {
  const { c, trip } = setup(true)
  assert.deepEqual(
    stampIds.filter((id) => !trip(id).need),
    ['hall', 'desk', 'bay', 'car']
  )
  c.map[key(-8, 1)] = { x: -8, z: 1, t: 'park', l: 1, n: 0 }
  assert(!trip('park').need)
  assert.equal(trip('park').x, -192)
})
test('walk to the target, finish a whole rail journey or actually drive the distance', () => {
  const { c, trip } = setup(false)
  for (const id of ['hall', 'desk', 'bay', 'park']) {
    const t = trip(id)
    assert(!goalReached(t, c, { x: 0, z: 0 }, null))
    assert(!goalReached(t, c, t, { kind: 'car' }))
    assert(goalReached(t, c, t, null))
    if (id === 'park') {
      delete c.map[key(t.start.x, t.start.z)]
      assert(!goalReached(t, c, t, null))
    }
  }
  const car = trip('car')
  assert(!goalReached(car, c, {}, { kind: 'car' }))
  car.distance = driveLength
  assert(goalReached(car, c, {}, { kind: 'car' }))
  assert(!goalReached(trip('rail'), c, {}, { kind: 'rail', arrived: false }))
  assert(goalReached(trip('rail'), c, {}, { kind: 'rail', arrived: true }))
})

import { revolution, wheelRide, wheelStep } from '../src/wheel.js'
test('the wheel aligns with its seat, holds a level floor and returns gently to the pier', () => {
  for (const phase of [0, 0.15, Math.PI, 6.26, 10]) {
    const v = wheelRide(phase)
    const base = v.y
    assert(base > 1 && base < 1.5)
    assert(Math.abs(v.phase - phase) <= Math.PI / 36)
    wheelStep(v, revolution * 0.5)
    assert(Math.abs(v.y - base - 62) < 0.001)
    assert.equal(v.yaw, Math.PI / 2)
    assert(Math.abs(35 + 31 * Math.cos(v.phase + (v.seat * Math.PI) / 18) - 2.72 - v.y) < 0.001)
    v.hold = true
    let prev = { ...v }
    wheelStep(v, 4.2)
    assert.deepEqual(v, prev)
    v.hold = false
    wheelStep(v, revolution * 0.5 + 3)
    assert.equal(v.arrived, true)
    assert(Math.abs(v.y - base) < 1e-6)
    assert(Math.abs(v.z) < 1e-6)
  }
})

test('level cabins remain attached to the axle and use bounded geometry', async () => {
  const { shell } = await import('../src/wheel-art.js')
  const { gondolaInterior } = await import('../src/wheel.js')
  for (const detail of [false, true]) {
    const model = shell(detail)
    assert(model.index.length / 3 <= (detail ? 550 : 110))
    const g = model.geo()
    g.computeBoundingBox()
    assert(g.boundingBox.max.y >= 2.72 && g.boundingBox.max.y < 3)
    assert(g.boundingBox.min.y > -0.1)
    assert(g.boundingBox.min.x >= -1.7 && g.boundingBox.max.x <= 1.7)
  }
  const inside = gondolaInterior()
  assert(inside.index.length < 12000)
  assert(inside.pos.every(Number.isFinite))
})
