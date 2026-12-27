import assert from 'node:assert/strict'
import test from 'node:test'
import { create, assess, forecast, tick } from '../src/sim.js'
import { emission, dispatch, storage, flow, finishPower } from '../src/power.js'
import { gridSession, proposal, refit } from '../src/grid-plan.js'
import { decodeCity, encodeCity } from '../src/save.js'
import { neighborhoodKey } from '../src/diorama.js'
import { Batch } from '../src/graphics.js'
import { windStation, heatPlant } from '../src/power-station.js'
const id = '-8,-2'
function apply(c, type) {
  const s = assess(c)
  const q = proposal(c, s, id, type)
  assert(q)
  assert(refit(c, s, q))
}
test('a thermal retrofit changes plant emissions, budget and electricity on the same lot', () => {
  const c = create(),
    s = assess(c),
    cost = c.money
  const q = proposal(c, s, id, 'compact')
  assert.equal(q.price, 970)
  assert.equal(q.monthly, 29)
  assert.equal(proposal(c, s, '0,0', 'compact'), null)
  assert.equal(proposal(c, s, id, 'unknown'), null)
  assert(!refit(c, s, { ...q, price: 0 }))
  assert.equal(c.money, cost)
  assert(refit(c, s, q))
  assert(!refit(c, s, q))
  const next = assess(c)
  assert.equal(c.money, cost - 970)
  assert.equal(next.power, 535)
  assert(Math.abs(emission(c.map[id]) - 0.31 * 0.47) < 1e-9)
  // Overlapping factory emissions saturate some streets. Check a junction
  // within range, and also verify that no neighborhood becomes more polluted.
  assert(next.info['-9,-3'].pollution < s.info['-9,-3'].pollution)
  for (const [k, detail] of Object.entries(next.info)) assert(detail.pollution <= s.info[k].pollution)
  assert.equal(next.expenses - s.expenses, 29)
  assert.equal(proposal(c, next, id, 'compact'), null)
})
test('seasonal storage keeps no more than 90 percent of input and cannot exceed the power or capacity limit', () => {
  const plant = { t: 'power', x: 0, z: 0, generator: 'wind', charge: 0 }
  const c = { map: { '0,0': plant } }
  const s = dispatch([plant], 0, 10)
  assert.deepEqual([s.released, s.kept, s.after], [0, 72, 72])
  assert.equal(plant.charge, 0)
  finishPower(c, s)
  assert.equal(plant.charge, 72)
  for (let n = 0; n < 400; n++) {
    const demand = [90, 93, 0, 197, 430, 330, 921][n % 7]
    const g = dispatch([plant], n, demand)
    assert(g.after <= storage && g.after >= 0)
    assert(g.released <= flow && g.kept <= flow)
    assert.equal(g.after, g.stored + g.kept - g.released)
    assert.equal(g.shortage, Math.max(0, demand - g.supply))
    assert(!g.released || !g.kept)
    finishPower(c, g)
  }
  const other = { t: 'power', x: 2, z: 1, generator: 'wind', charge: 45 }
  const grid = dispatch([plant, other], 6, 750)
  finishPower({ map: { '0,0': plant, '2,1': other } }, grid)
  assert.equal(plant.charge + other.charge, grid.after)
  assert(Math.abs(plant.charge - other.charge) <= 1)
})
test('power previews are isolated and match 12 live months, including summer shortages', () => {
  for (const [mode, deficits] of [
    ['current', 1],
    ['compact', 0],
    ['wind', 2]
  ]) {
    let c = create(),
      s = assess(c)
    const initial = structuredClone(c)
    const p = gridSession(c, s, id, mode)
    for (let i = 0; i < 12; i++) assert.equal(p.advance(), i < 11)
    assert.deepEqual(c, initial)
    assert.equal(p.result.deficits, deficits)
    if (p.bid) assert(refit(c, s, p.bid))
    const target = forecast(c)
    for (const point of p.result.year) {
      s = assess(c)
      assert.equal(s.grid.shortage, point.shortage)
      assert.equal(s.grid.output, point.output)
      tick(c, s)
      if (mode === 'wind') assert.equal(c.map[id].charge, point.after)
      if (c.m === 4) c = decodeCity(encodeCity(c))
    }
    assert.equal(c.money, target.money)
    assert.equal(c.money, p.result.money)
    assert.equal(assess(c).pop, p.result.pop)
  }
})
test('empty plans, stale offers, disconnected plants and budget shortfalls have safe fallbacks', () => {
  const empty = create(true)
  assert.equal(gridSession(empty, assess(empty)).site, undefined)
  const c = create(),
    s = assess(c),
    q = proposal(c, s, id, 'wind')
  c.money = 0
  assert(!refit(c, s, q))
  c.money = 5000
  assert(!refit(c, assess(c), q))
  c.m++
  assert(!refit(c, s, q))
  apply(c, 'wind')
  const a = c.map[id]
  a.charge = 95
  delete c.map['-8,-3']
  assert(assess(c).info[id].ok)
  delete c.map['-9,-2']
  const off = assess(c)
  assert(!off.info[id].ok)
  assert.equal(off.grid.turbines, 0)
  assert.equal(proposal(c, off, id, 'compact'), null)
  tick(c, off)
  assert.equal(a.charge, 95)
})
test('restored batteries cannot be forged on other lots or overcharged', () => {
  const c = create()
  apply(c, 'wind')
  c.map[id].charge = storage
  const ok = encodeCity(c)
  assert.equal(decodeCity(ok).map[id].charge, storage)
  for (const bad of [
    { charge: storage + 1 },
    { charge: -3 },
    { charge: 1.45 },
    { generator: 'compact', charge: 7 },
    { generator: 'fuel' }
  ]) {
    const data = JSON.parse(ok)
    Object.assign(data.city.map[id], bad)
    assert.throws(() => decodeCity(JSON.stringify(data)))
  }
  c.map['0,0'].generator = 'compact'
  assert.throws(() => encodeCity(c))
})
test('refits change the city model, charging the same station leaves its mesh intact', () => {
  const c = create(),
    hall = c.map['1,2']
  const key = () => neighborhoodKey(c, hall)
  const initial = key()
  apply(c, 'wind')
  const wind = key()
  assert.notEqual(wind, initial)
  tick(c)
  assert.equal(key(), wind)
  for (const far of [true, false])
    for (const model of [windStation, heatPlant]) {
      const b = new Batch()
      model(b, far, () => {})
      assert(b.pos.every(Number.isFinite))
      assert(b.index.length / 3 < (far ? 160 : 850))
      const count = b.colors.filter((v, i) => (i & 3) === 3 && v === 82).length
      assert.equal(count > 0, model === windStation)
    }
})
