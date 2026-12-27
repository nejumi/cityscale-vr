import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, build, at, near, key, tick, forecast } from '../src/sim.js'
import { busNetwork, busFare, seats, regularBuses } from '../src/bus.js'
import { decodeCity, encodeCity } from '../src/save.js'
import { denseCity } from '../tools/dense.mjs'
const loc = (b) => key(b.x, b.z)

test('stops connect by actual streets and a closure reroutes or suspends service', () => {
  const c = create()
  const initial = assess(c)
  const line = initial.busLines[0]
  assert.equal(line.len, 7)
  const closes = line.path.find((a) => a.x === -2)
  assert.equal(build(c, closes.x, closes.z, 'del'), '')
  const changed = assess(c)
  const diversion = changed.busLines[0]
  assert(diversion && diversion.len > line.len)
  assert(changed.busRuns > initial.busRuns)
  assert(!diversion.path.includes(closes))
  assert.equal(build(c, -12, 0, 'del'), '')
  const disconnected = assess(c)
  assert.equal(disconnected.busLines.length, 0)
  assert.equal(disconnected.busRuns + disconnected.byBus + disconnected.busIncome, 0)
  assert.equal(disconnected.busCost, 44)
})
test('two stops on the same curb cannot invent service or riders', () => {
  const c = create(true)
  build(c, -12, 1, 'bus')
  build(c, -12, -1, 'bus')
  const s = assess(c)
  assert.equal(s.busLines.length, 0)
  assert.equal(s.info['-12,1'].bus, 0)
  assert.equal(s.info['-12,-1'].curb, s.info['-12,1'].curb)
  build(c, -8, -1, 'bus')
  const opened = assess(c)
  assert.equal(opened.busLines.length, 1)
  assert(opened.info['-12,1'].bus > 0)
})
test('a transfer occupies each segment once, one fare per rider and no double-counting refusals', () => {
  const c = create(true)
  const stops = [-16, -13, -10].map((x) => {
    assert.equal(build(c, x, -1, 'bus'), '')
    return at(c, x, -1)
  })
  const net = new Map(
    Object.values(c.map)
      .filter((b) => b.t === 'road')
      .map((a) => [a, near(c, a.x, a.z).filter((b) => b.t === 'road')])
  )
  const access = new Map(stops.map((stop) => [stop, { stop, bus: 1 }]))
  for (const r of net.keys()) access.set(r, {})
  const b = busNetwork(c, net, stops, (k) => access.get(k), 1)
  assert.equal(b.ride(stops[0], stops[0], 300), 0)
  assert.equal(b.ride(stops[0], stops[2], 100), seats)
  const report = b.finish()
  assert.equal(report.byBus, seats)
  assert.equal(report.busChanges, seats)
  assert.equal(report.busIncome, Math.round((40 * seats * busFare) / 10000))
  assert(report.busDenied > 0)
  assert.equal(report.busLines.length, 2)
  for (const line of report.busLines) {
    assert.equal(line.load, seats)
    assert.equal(line.denied, report.busDenied)
  }
})
test('monthly net includes fares, stops and variable service, capacity has a cost', () => {
  const c = create(),
    few = assess({ ...c, busFreq: 1 }),
    many = assess({ ...c, busFreq: 8 })
  assert(many.byBus > few.byBus && many.traffic < few.traffic)
  assert(many.busCost > few.busCost && many.busIncome > few.busIncome)
  assert(many.netCash < few.netCash)
  for (const s of [few, many]) {
    assert.equal(s.income, s.revenue.reduce((sum, n) => sum + n, 0) + s.fareIncome + s.busIncome)
    assert.equal(s.busCost, s.busRuns + 44)
    assert.equal(s.netCash, s.income - s.expenses - s.debt)
  }
  const sim = forecast(c, { busFreq: 8 })
  const own = { ...c, busFreq: 8 }
  let s = many
  for (let i = 0; i < 12; i++) s = tick(own, s)
  assert.equal(sim.money, own.money)
  assert.equal(sim.byBus, s.byBus)
})
test('dense routes respect per-leg capacity and connect the actual curbs', () => {
  const c = denseCity()
  for (let busFreq of [1, 3, 8]) {
    const s = assess({ ...c, busFreq })
    assert(s.busLines.length > 10)
    for (const l of s.busLines) {
      assert.equal(l.path[0], s.info[loc(l.a)].curb)
      assert.equal(l.path.at(-1), s.info[loc(l.b)].curb)
      assert.equal(l.len, l.path.length - 1)
      assert(l.load >= 0 && l.load <= busFreq * seats)
      for (let i = 0; i < l.path.length; i++) {
        const r = l.path[i]
        assert.equal(at(c, r.x, r.z).t, 'road')
        assert(s.info[loc(r)].busRatio >= l.load / l.capacity)
        if (i) assert(near(c, r.x, r.z).includes(l.path[i - 1]))
      }
    }
    assert.equal(
      Object.values(s.info).reduce((sum, m) => sum + (m.busUsers || 0), 0),
      s.byBus * 2
    )
    assert(s.trips >= s.byBus + s.riders)
  }
})
test('portable saves preserve departures, accept earlier saves and reject invalid values', () => {
  const c = create()
  c.busFreq = 7
  assert.equal(decodeCity(encodeCity(c)).busFreq, 7)
  const prior = JSON.parse(encodeCity(c))
  delete prior.city.busFreq
  assert.equal(decodeCity(JSON.stringify(prior)).busFreq, regularBuses)
  for (const n of [null, -1, 0, 3.4, 9, '7']) {
    prior.city.busFreq = n
    assert.throws(() => decodeCity(JSON.stringify(prior)))
  }
})
test('surface shuttles dwell beside both stops on the right route and merge again', async () => {
  const { assignFleet, driveFleet } = await import('../src/traffic.js')
  const c = create(),
    s = assess(c)
  const list = assignFleet(c, s)
  const shuttle = list.find((v) => v.bus)
  const route = s.busLines[0]
  assert.equal(shuttle.line, route.id)
  assert.equal(assignFleet({ ...c, busFreq: 6 }, assess({ ...c, busFreq: 6 })).filter((v) => v.bus).length, 2)
  const stops = new Set()
  for (let i = 1; i < 30 * 150; i++) {
    driveFleet(list, i / 30, 1 / 30)
    if (!shuttle.wait) continue
    const end = shuttle.target ? route.b : route.a
    const curb = s.info[loc(end)].curb
    assert(Math.abs(shuttle.x - 24 * curb.x) < 0.01 && Math.abs(shuttle.z + 3.46) < 0.01)
    assert(shuttle.brake && shuttle.speed === 0)
    stops.add(end)
  }
  assert.equal(stops.size, 2)
})
test('stop sign artwork uses the lot number of the shelter and repaints for a policy or route change', async () => {
  const { busBoard, boardKey } = await import('../src/bus-art.js')
  const c = create(),
    s = assess(c),
    initial = boardKey(c, s)
  const labels = []
  const canvas = new Proxy({ fillText: (t) => labels.push(t) }, { get: (o, k) => o[k] || (() => {}) })
  busBoard(canvas, c.name, s.busLines, c.busFreq)
  for (const stop of [s.busLines[0].a, s.busLines[0].b]) {
    assert(labels.includes(stop.x + 40 + '−' + (stop.z + 26)))
  }
  assert.notEqual(boardKey({ ...c, busFreq: 5 }, s), initial)
  build(c, -2, 0, 'del')
  assert.notEqual(boardKey(c, assess(c)), initial)
})
