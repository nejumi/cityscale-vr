import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allocation, seats, publicCharter, services } from '../src/public-services.js'
import { suggestions, serviceQuote, approveService } from '../src/service-plan.js'
import { assess, key, build, tick, create } from '../src/sim.js'
import { decodeCity, encodeCity } from '../src/save.js'
import { playCampaign } from '../tools/campaign.mjs'
import { playCharter } from '../tools/charter.mjs'
import { denseCity } from '../tools/dense.mjs'
test('residual paths recover a place when two catchments overlap', () => {
  const schools = [0, 1, 2, 3].map((x) => ({ x, z: 0, t: 'school' }))
  // Three groups can reach A/B, A/C, A/C. Giving A to the first street
  // would strand the third, so the first street must switch to B.
  const homes = [0, 1, 2].map((z) => ({ x: 0, z, n: 6, t: 'r' }))
  const field = new Map([...homes, ...schools].map((a) => [a, {}]))
  const r = allocation(
    homes,
    schools,
    (a) => field.get(a),
    (a) => ({ school: [schools[0], schools[a.z === 0 ? 1 : 2]] }),
    'school',
    6,
    1 / 306
  )
  assert.equal(r.served, 3)
  assert.equal(r.waiting, 0)
  assert.deepEqual(
    r.sites.map((a) => a.used),
    [1, 1, 1, 0]
  )
  assert.deepEqual(
    homes.map((a) => field.get(a).school.served),
    [1, 1, 1]
  )
})
test('dense and starter cities do not double-count anyone, even when utilities fail', () => {
  for (const c of [create(), denseCity()]) {
    for (let outage of [false, true]) {
      if (outage) for (const [k, a] of Object.entries(c.map)) if (a.t === 'power') delete c.map[k]
      const s = assess(c)
      for (const type of ['school', 'hospital']) {
        const r = s.provision[type]
        assert.equal(r.demand, r.waiting + r.outside + r.served)
        assert.equal(
          r.served,
          r.sites.reduce((n, p) => n + p.used, 0)
        )
        assert(r.sites.every((p) => p.used >= 0 && p.used <= p.capacity && p.capacity <= p.nominal))
        assert.equal(
          Object.values(s.info).reduce((n, a) => n + (a[type]?.served || 0), 0),
          r.served
        )
        assert(r.rate >= 0 && r.rate <= 1)
        if (outage) assert.equal(r.served, 0)
      }
    }
  }
})
test('inactive facilities do not advertise capacity or accept an annex', () => {
  const c = create(),
    site = c.map['-2,-1']
  for (const [x, z] of [
    [-1, -1],
    [-3, -1],
    [-2, 0],
    [-2, -2]
  ])
    if (c.map[key(x, z)]) build(c, x, z, 'del')
  const s = assess(c)
  assert.equal(s.provision.school.capacity, 0)
  assert.equal(serviceQuote(c, s, 'school', site.x, site.z), null)
  assert.equal(serviceQuote(c, s, 'housing', 0, 0), null)
  assert.equal(serviceQuote(c, s, 'school', 0, 1.1), null)
  assert.equal(serviceQuote(c, s, 'hospital', -32, -19), null)
})
test('construction quotes leave current data intact and stale requests cannot spend twice', () => {
  const c = create(),
    s = assess(c),
    before = structuredClone(c)
  const top = suggestions(c, s, 'hospital')[0]
  const q = serviceQuote(c, s, 'hospital', top.x, top.z)
  assert(q.gain > 0)
  assert.deepEqual(c, before)
  assert(!approveService(c, assess(c), q))
  assert(approveService(c, s, q))
  assert(!approveService(c, s, q))
  const after = assess(c)
  assert.equal(after.netCash, q.report.netCash)
  assert.equal(c.money, q.balance)
  assert.deepEqual(after.provision, q.report.provision)
  const w = serviceQuote(c, after, 'hospital', top.x, top.z)
  const cost = services.hospital
  assert.equal(w.monthly, cost.upkeep)
  c.money = cost.price - 1
  assert(!approveService(c, after, w))
  c.money = cost.price
  assert(approveService(c, after, w))
  assert.equal(c.money, 0)
  assert.equal(assess(c).serviceCost, cost.upkeep)
  assert.equal(seats(c.map[q.id]), cost.base + cost.extra)
  assert.equal(assess(c).netCash, w.report.netCash)
  assert(!serviceQuote(c, assess(c), 'hospital', top.x, top.z))
  assert.equal(decodeCity(encodeCity(c)).map[q.id].wing, true)
})
test('a fresh city cannot import a fictitious award or expand a residential building', () => {
  const c = create()
  const home = Object.values(c.map).find((a) => a.t === 'r')
  home.wing = true
  assert.throws(() => encodeCity(c))
  delete home.wing
  c.charter = { run: 12, won: 0 }
  assert.throws(() => encodeCity(c))
  c.medal = 4
  c.m = 16
  for (const charter of [{ run: 13 }, { run: 3, won: 7 }, { run: 12 }, { run: 12, won: 17 }]) {
    c.charter = charter
    assert.throws(() => encodeCity(c))
  }
})
test('a funded city can earn the crest in twelve consecutive months, keep it and break an unfinished streak', () => {
  const existing = decodeCity(playCampaign().output)
  const initial = assess(existing)
  assert(initial.provision.school.waiting > 0 && initial.provision.hospital.outside > 0)
  const { pending, output, plan } = playCharter(existing)
  const c = decodeCity(pending)
  assert(plan.some((a) => a.kind === 'wing'))
  assert(!c.charter)
  const s = assess(c)
  assert(publicCharter(s).met)
  assert(s.happiness > initial.happiness)
  assert(!publicCharter({ ...s, netCash: -1 }).met)
  assert(!publicCharter({ ...s, supply: 0.999 }).met)
  assert(!publicCharter({ ...s, bad: 1 }).met)
  assert(!publicCharter({ ...s, pop: 5999 }).met)
  assert(!publicCharter({ ...s, provision: { ...s.provision, school: { rate: 0.94999 } } }).met)
  tick(c, s)
  assert.equal(c.charter.run, 1)
  const awarded = decodeCity(output)
  for (const city of [c, awarded]) {
    for (const [id, a] of Object.entries(city.map)) if (a.t === 'school') delete city.map[id]
    tick(city)
  }
  assert(!c.charter)
  assert.equal(awarded.charter.won, 167)
  assert.equal(awarded.charter.run, 12)
})
