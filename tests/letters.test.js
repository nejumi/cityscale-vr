import assert from 'node:assert/strict'
import test from 'node:test'
import { create, assess, build, key, types } from '../src/sim.js'
import { offers, codeFor, accept, project, meet, accessField, serviceGoal } from '../src/letters.js'
test('letters match actual residential needs in four different neighborhoods', () => {
  const c = create(),
    s = assess(c),
    initial = structuredClone(c)
  const choices = offers(c, s)
  assert.equal(choices.length, 4)
  assert.equal(new Set(choices.map((b) => key(b.x, b.z))).size, 4)
  for (const l of choices) {
    assert.equal(c.map[key(l.x, l.z)].t, 'r')
    assert(l.before < serviceGoal)
  }
  assert.deepEqual(c, initial)
  assert(!accept(c, s, 'park@2,2'))
  assert.equal(offers(create(true), assess(create(true))).length, 0)
})
test('every site predicts the actual service gain and affected population, including a second bus stop', () => {
  for (const count of [1, 2]) {
    for (const type of Object.keys(accessField)) {
      const c = create()
      if (count === 1) delete c.map['-5,-1']
      const s = assess(c)
      const l = offers(c, s).find((l) => l.type === type)
      assert(l && accept(c, s, codeFor(l)))
      assert(!accept(c, s, codeFor(l)))
      const p = project(c, s)
      assert(!p.ready)
      assert(p.sites.length)
      assert(!meet(c, s, l))
      for (const site of p.sites) {
        const testCity = structuredClone(c)
        assert.equal(build(testCity, site.x, site.z, type), '')
        assert.equal(testCity.money, c.money - types[type][1])
        const t = assess(testCity)
        const check = project(testCity, t)
        const field = accessField[type]
        assert(check.ready && Math.abs(check.current - site.access) < 1e-9)
        const gains = Object.entries(c.map).filter(
          ([k, b]) => b.t === 'r' && s.info[k].ok && t.info[k][field] - s.info[k][field] > 1e-8
        )
        assert.equal(
          gains.reduce((n, [, b]) => n + b.n, 0),
          site.people
        )
        const change = type === 'bus' ? t.busRuns - s.busRuns : 0
        assert.equal(t.expenses - s.expenses, types[type][2] + change)
        assert(!meet(testCity, t, { x: 21, z: 31 }))
        assert(meet(testCity, t, l))
        assert(!meet(testCity, t, l))
        assert.equal(testCity.letters.length, 1)
        assert.equal(testCity.money, c.money - types[type][1])
        assert(!offers(testCity, t).some((o) => codeFor(o) === codeFor(l)))
      }
    }
  }
})
test('demolishing or disconnecting a building cannot complete a request', () => {
  const c = create(),
    s = assess(c)
  const o = offers(c, s)[0]
  accept(c, s, codeFor(o))
  const site = project(c, s).sites[0]
  build(c, site.x, site.z, o.type)
  const open = assess(c)
  assert(project(c, open).ready)
  build(c, site.x, site.z, 'del')
  assert(!meet(c, assess(c), o))
  build(c, o.x, o.z, 'del')
  assert(!project(c, assess(c)).valid)
  assert(!meet(c, assess(c), o))
})
