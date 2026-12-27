import test from 'node:test'
import assert from 'node:assert/strict'
import { survey, applySurvey } from '../src/planning.js'
import { create, assess, build, key, tick, at } from '../src/sim.js'
import { encodeCity, decodeCity } from '../src/save.js'
const pt = (x, z) => ({ x, z })
test('the grid uses existing streets, plans fully connected frontage and matches single-lot construction exactly', () => {
  for (const t of ['r', 'c', 'i']) {
    const city = create(),
      before = JSON.stringify(city),
      copy = create()
    const plan = survey(city, t, pt(-20, 1), pt(-12, 6))
    assert.deepEqual([plan.zones, plan.roads, plan.served, plan.isolated], [36, 18, 36, 0])
    assert.equal(plan.pattern, 'z')
    assert.equal(plan.materials, 72)
    assert.equal(plan.seats, { r: 432, c: 360, i: 1296 }[t])
    assert.equal(JSON.stringify(city), before)
    for (const a of plan.lots) assert.equal(build(copy, a.x, a.z, a.t), '')
    assert(applySurvey(city, plan))
    assert.deepEqual(city, copy)
    let after = assess(city)
    for (const l of plan.lots) assert.equal(after.info[key(l.x, l.z)].ok, l.ok)
    assert.equal(city.money, plan.balance)
    assert(!applySurvey(city, plan))
    assert.deepEqual(city, copy)
    for (let n = 0; n < 4; n++) after = tick(city, after)
    assert(plan.lots.every((a) => at(city, a.x, a.z).l === 1))
    assert.equal(decodeCity(encodeCity(city)).money, city.money)
  }
  const row = survey(create(), 'r', pt(-20, 1), pt(-12, 1))
  assert.deepEqual([row.pattern, row.roads, row.zones], ['none', 0, 9])
})
test('corner order leaves a district unchanged, while the streets switch direction when requested', () => {
  const c = create(),
    a = pt(-20, 1),
    b = pt(-14, 6)
  const x = survey(c, 'c', a, b, 'x')
  const z = survey(c, 'c', a, b, 'z')
  for (const p of [x, z]) {
    assert.equal(p.isolated, 0)
    assert.deepEqual(p.lots, survey(c, 'c', b, a, p.mode).lots)
  }
  assert.notDeepEqual(x.lots, z.lots)
  const bare = survey(c, 'c', a, b, 'none')
  assert.deepEqual([bare.roads, bare.served, bare.isolated], [0, 7, 35])
  const isolated = survey(c, 'r', pt(-23, 7), pt(-15, 15))
  assert.equal(isolated.served, 0)
  assert(isolated.isolated > 0)
})
test('a road bends around obstacles, reuses a station and cannot cut through City Hall', () => {
  const city = create()
  const original = JSON.stringify(city)
  const blocked = survey(city, 'road', pt(1, 0), pt(1, 3))
  assert(blocked.obstacles.some((x) => x.z === 2))
  assert(!applySurvey(city, blocked))
  assert.equal(JSON.stringify(city), original)
  const bend = survey(city, 'road', pt(-13, 0), pt(-7, 5))
  assert.equal(bend.pattern, 'z')
  assert.equal(bend.obstacles.length, 0)
  const crossing = survey(city, 'road', pt(-6, -9), pt(-6, 6))
  assert.equal(crossing.cost, 120)
  assert.equal(crossing.skipped, 13)
  assert(applySurvey(city, crossing))
  assert(at(city, -6, 0).station)
  assert.equal(at(city, 1, 2).t, 'hall')
})
test('insufficient funds, new occupancy, altered quotes and out-of-bounds input never leave partial development', () => {
  const a = pt(-20, 1),
    b = pt(-15, 5),
    city = create()
  const pending = survey(city, 'r', a, b)
  build(city, -16, 2, 'park')
  const updated = JSON.stringify(city)
  assert(!applySurvey(city, pending))
  assert.equal(JSON.stringify(city), updated)
  city.money = 90
  const poor = survey(city, 'r', a, b)
  assert(poor.balance < 0 && !poor.valid)
  poor.valid = true
  assert(!applySurvey(city, poor))
  assert.equal(city.money, 90)
  for (const plan of [
    survey(city, 'del', a, b),
    survey(city, 'i', a, pt(99, 0)),
    survey(city, 'road', a, pt(1.2, 1)),
    survey(city, 'r', a, pt(NaN, 0))
  ])
    assert.equal(plan, null)
})
test('irregular coasts and occupied ground are skipped and served lots agree with simulation across maps', () => {
  const c = create(),
    money = 250000
  for (let i = 0; i < 25; i++) {
    const a = pt(-34 + ((i * 13) % 36), -18 + ((i * 9) % 30))
    const b = pt(Math.min(2, a.x + 3 + (i % 11)), Math.min(15, a.z + 1 + (i % 9)))
    const city = structuredClone(c)
    city.money = money
    const p = survey(city, 'c', a, b)
    if (!p?.valid) continue
    assert(applySurvey(city, p))
    const result = assess(city)
    for (const l of p.lots) assert.equal(result.info[key(l.x, l.z)].ok, l.ok)
    for (const [id, l] of Object.entries(c.map)) assert.deepEqual(city.map[id], l)
  }
  c.money = money
  const p = survey(c, 'r', pt(10, -9), pt(6, 6))
  assert(p.valid && p.skipped > 0)
  assert(applySurvey(c, p))
  assert.equal(at(c, 9, 0), undefined)
  assert.equal(at(c, 6, 0).station, true)
})
