import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, build, tick, forecast, at, key } from '../src/sim.js'
import { buffers, openFreight, portKey, license } from '../src/freight.js'
import { commitPort, portQuote, portYear, editSettings, settings } from '../src/port-project.js'
import { encodeCity, decodeCity } from '../src/save.js'
function launch() {
  const c = create()
  assert(commitPort(c, portQuote(c, assess(c))))
  return c
}
test('the dock extension charges once, preserves the map and matches the cash and material forecast', () => {
  const c = create(),
    s = assess(c),
    before = structuredClone(c),
    q = portQuote(c, s)
  const expected = portYear(c, q)
  assert.deepEqual(c, before)
  assert.equal(q.roads.length, 5)
  assert.deepEqual(q.stations, [portKey])
  assert.equal(q.spend, 2750)
  assert.equal(q.delta, 124)
  assert.equal(q.infrastructure, 72)
  assert.equal(q.report.cargo.loads, 8)
  assert.equal(q.report.cargo.net, 196)
  assert(commitPort(c, q))
  assert.equal(c.money, 9750)
  assert(!commitPort(c, q))
  for (const k in before.map) assert.deepEqual(before.map[k], c.map[k])
  let m = assess(c)
  const proof = forecast(c)
  for (let i = 0; i < 12; i++) m = tick(c, m)
  assert.equal(c.freight.shipped, expected.shipments)
  assert.equal(c.freight.profit, expected.net)
  assert.equal(c.money, expected.treasury)
  assert.equal(c.money - forecast(before).money, expected.change)
  assert.equal(c.stock, expected.stock)
  assert.equal(proof.stock, c.stock)
  assert.deepEqual(decodeCity(encodeCity(c)).freight, c.freight)
})
test('old quotes, buildings, insufficient funds and a disconnected site never destroy a lot or charge a fee', () => {
  for (const mode of ['occupied', 'paused', 'bank', 'island']) {
    const c = create(mode === 'island')
    const q = portQuote(c, assess(c))
    if (mode === 'occupied') c.map['6,5'] = { x: 6, z: 5, t: 'park', l: 1, n: 0 }
    if (mode === 'paused') c.m++
    if (mode === 'bank') c.money = 100
    const before = structuredClone(c)
    assert(!commitPort(c, q))
    const retry = portQuote(c, assess(c))
    assert.equal(
      retry.reason,
      { occupied: 'blocked', paused: undefined, bank: 'money', island: 'disconnected' }[mode]
    )
    assert.deepEqual(c, before)
  }
})
test('connected factory output uses a real train path and each unit reserves space on all segments', () => {
  const c = launch(),
    s = assess(c),
    f = s.cargo
  assert.deepEqual(
    f.depots[0].stops.map((a) => key(a.x, a.z)),
    ['-6,0', '0,0', '6,0', '6,8']
  )
  assert.equal(f.depots[0].route.changes, 1)
  for (const t of s.tracks) assert.equal(t.freight, f.loads)
  assert.equal(s.taxes + s.fareIncome + s.busIncome + f.sales, s.income)
  assert.equal(f.sales - f.cost, f.net)
  assert.equal(s.income - s.expenses - s.debt, s.netCash)
  const original = c.stock
  tick(c, s)
  assert.equal(c.stock, original + s.materials - f.loads)
  assert.equal(c.freight.shipped, 8)
  assert.equal(c.freight.profit, 196)
  assert.equal(build(c, 6, 5, 'del'), '')
  const missing = assess(c)
  assert.equal(missing.cargo.status, 'network')
  assert.equal(missing.cargo.sales, 0)
  assert(missing.cargo.net < 0)
  const repair = portQuote(c, missing, settings(c), true)
  assert.equal(repair.spend, 40)
  assert(commitPort(c, repair))
  assert(assess(c).cargo.loads > 0)
  assert.equal(c.freight.shipped, 8)
})
test('passenger priority, stock reserve, utility shortage and suspended service constrain exports', () => {
  const c = launch()
  c.freq = 9
  assert.equal(assess(c).cargo.loads, 6)
  c.freq = 10
  const full = assess(c)
  assert.equal(full.cargo.loads, 0)
  assert.equal(full.cargo.status, 'slots')
  c.freq = 4
  c.stock = 0
  let s = assess(c)
  assert.equal(s.cargo.status, 'reserve')
  assert.equal(s.cargo.loads, 0)
  c.freight.reserve = 0
  assert.equal(assess(c).cargo.loads, 8)
  const off = forecast(c, { freight: { trains: 0 } })
  assert.equal(off.shipped, 0)
  assert.equal(off.freightNet, 0)
  assert.equal(build(c, -8, -2, 'del'), '')
  s = assess(c)
  assert.equal(s.supply, 0)
  assert.equal(s.cargo.status, 'factory')
  c.freight.trains = 0
  const f = assess(c).cargo
  assert.equal(f.cost, 0)
  assert.equal(f.status, 'off')
})
test('player-built docks use custom rail connections even if the default alignment is occupied', () => {
  const c = create()
  // Route via a parallel street from Central instead of Harbor Park.
  for (let z = 4; z <= 8; z++) if (!at(c, 0, z)) assert.equal(build(c, 0, z, 'road'), '')
  for (let x = 1; x <= 6; x++) assert.equal(build(c, x, 8, 'road'), '')
  for (const x of [0, 6]) assert.equal(build(c, x, 8, 'rail'), '')
  assert.equal(build(c, 6, 5, 'park'), '')
  const plan = portQuote(c, assess(c))
  assert.equal(plan.spend, license)
  assert(!plan.reason && commitPort(c, plan))
  assert(assess(c).cargo.loads > 0)
  assert.equal(at(c, 6, 5).t, 'park')
})
test('dispatch settings and cumulative shipping totals are validated in portable saves', () => {
  const c = launch()
  const draft = settings(c)
  for (const side of [1, -1]) {
    for (let k = 0; k < 9; k++) {
      editSettings(draft, 'trains', side)
      editSettings(draft, 'reserve', side)
    }
    assert.equal(draft.reserve, side > 0 ? buffers.at(-1) : 0)
    assert.equal(draft.trains, side > 0 ? 3 : 0)
  }
  for (const invalid of [{ reserve: 25 }, { trains: 4 }, { trains: 1.5 }, { shipped: 1 }, { profit: NaN }]) {
    c.freight = { ...openFreight(), ...invalid }
    assert.throws(() => encodeCity(c), /Invalid city/)
  }
  const legacy = decodeCity(encodeCity(create()))
  assert.equal(legacy.freight, undefined)
  assert.equal(assess(legacy).netCash, 6)
})
