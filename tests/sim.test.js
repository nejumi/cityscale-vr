import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, build, tick, cap, at, forecast, key, district, land } from '../src/sim.js'
test('first year forecast is isolated from the save and matches full simulation', () => {
  let c = create(),
    copy = JSON.stringify(c),
    base = forecast(c)
  assert.equal(JSON.stringify(c), copy)
  let s = assess(c)
  for (let i = 0; i < 12; i++) s = tick(c, s)
  assert.equal(c.money, base.money)
  assert.equal(s.pop, base.pop)
  assert.equal(s.jobs, base.jobs)
  assert(s.supply <= 1)
  assert(base.supply < 1)
})
test('taxes change in-migration and satisfaction, fares and service change mode choices', () => {
  let c = create(),
    base = forecast(c),
    high = forecast(c, { tax: [15, 15, 15] }),
    few = forecast(c, { freq: 1 }),
    many = forecast(c, { freq: 10 })
  assert(high.pop < base.pop && high.sat < base.sat && high.money > base.money)
  assert(many.riders > few.riders && many.peak < few.peak)
  assert(forecast(c, { fare: 360 }).riders < base.riders)
})
test('road severance, repairs and station demolition', () => {
  let c = create()
  assert.equal(assess(c).tracks.length, 2)
  build(c, -12, 0, 'del')
  let s = assess(c)
  assert.equal(s.pop, 0)
  assert.equal(s.power, 0)
  assert.equal(s.tracks.length, 0)
  assert(s.bad > 100)
  build(c, -12, 0, 'road')
  assert.equal(assess(c).pop, 1085)
  build(c, 0, 0, 'del')
  assert.equal(at(c, 0, 0).t, 'road')
  assert.equal(assess(c).tracks.length, 1)
  build(c, 0, 0, 'del')
  assert.equal(assess(c).tracks.length, 0)
})
test('construction on a greenfield map needs utilities, material and access', () => {
  let c = create(true)
  for (let [x, z, t] of [
    [-10, 1, 'r'],
    [-11, -1, 'i'],
    [-12, 1, 'water']
  ])
    assert.equal(build(c, x, z, t), '')
  tick(c)
  assert.equal(at(c, -10, 1).l, 0)
  build(c, -11, 1, 'power')
  tick(c)
  assert.equal(at(c, -10, 1).l, 1)
  for (let i = 0; i < 9; i++) tick(c)
  assert(assess(c).pop > 0)
  assert.equal(build(c, -10, 1, 'up'), '')
  let a = at(c, -10, 1)
  assert.equal(a.max, 2)
  for (let i = 0; i < 25; i++) tick(c)
  assert.equal(a.l, 2)
})
test('protection, affordability and non-mutating invalid actions', () => {
  let c = create()
  c.money = 12
  for (let [x, z, t] of [
    [1, 2, 'del'],
    [-39, 0, 'del'],
    [15, 15, 'road'],
    [5, 4, 'park'],
    [0, 1, 'r']
  ]) {
    let copy = JSON.stringify(c)
    assert(build(c, x, z, t))
    assert.equal(JSON.stringify(c), copy)
  }
})
test('20-year budget and demographics stay bounded, debt expires, seasons continue', () => {
  let c = create(),
    s = assess(c)
  c.loan = 24
  let values = []
  for (let i = 0; i < 240; i++) {
    let prev = c.money
    s = tick(c, s)
    assert(Number.isFinite(c.money) && Number.isFinite(s.pop))
    assert(s.trips <= s.jobs)
    assert(s.riders + s.byBus <= s.trips)
    assert(s.happiness >= 0 && s.happiness <= 100)
    assert(s.supply >= 0 && s.supply <= 1)
    assert.equal(c.loan, Math.max(0, 23 - i))
    assert(Object.values(c.map).every((b) => b.n <= cap(b) && b.n >= 0 && land(b.x, b.z)))
    if (i >= 228) values.push(s.pop)
  }
  assert.equal(c.history.length, 24)
  assert(new Set(values).size > 3)
  console.log('month', c.m, 'population', s.pop, 'cash', c.money, 'local', district(c, s, 1, 2))
})
