import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, tick, build, forecast } from '../src/sim.js'
import { playCampaign } from '../tools/campaign.mjs'
import { decodeCity, encodeCity } from '../src/save.js'
import { commitRoad, roadQuote } from '../src/roadworks.js'
import { projectFestival } from '../src/festival-plan.js'
import { authorize, cover, festivalDate, guestIncome, programs, turnout } from '../src/harbor-fest.js'
test('opening revenues are paid once and match the proposal and annual forecast', () => {
  let c = create()
  const original = structuredClone(c)
  const projection = projectFestival(c)
  assert.deepEqual(c, original)
  assert(!authorize(c, assess(c), 1))
  assert(!authorize(c, assess(c), -1))
  assert(authorize(c, assess(c), 0))
  assert(!authorize(c, assess(c), 0))
  assert.equal(c.money, original.money - programs[0].price)
  const forecast3 = forecast(c, {}, 3)
  assert.equal(c.festival.last, undefined)
  tick(c)
  c = decodeCity(encodeCity(c))
  assert.equal(c.festival.booking.date, 2)
  const s = tick(c)
  assert.deepEqual(s.event, projection.reports[0])
  const money = c.money
  const after = tick(c, s)
  assert.equal(c.money, money + s.netCash)
  assert.equal(c.money, projection.balance + s.event.net)
  assert.equal(c.money, forecast3.money)
  assert(!c.festival.booking)
  assert.equal(c.festival.editions, 1)
  assert.equal(c.festival.record, 600)
  assert.equal(after.event, null)
  assert(!authorize(c, after, 0))
  for (let i = 0; i < 9; i++) tick(c)
  assert(authorize(c, assess(c), 0))
  for (let i = 0; i < 3; i++) tick(c)
  assert.equal(c.festival.editions, 2)
  assert.equal(decodeCity(encodeCity(c)).festival.last.date, 14)
})
test('the next eligible August gives at least two preparation months', () => {
  for (let m = 0; m < 25; m++) {
    const date = festivalDate({ m }, true)
    assert.equal(date % 12, 7)
    assert(date - m >= 2 && date - m <= 13)
  }
  for (let i = 0; i < programs.length; i++) {
    assert(guestIncome(cover(i) - 1) < programs[i].price)
    assert(guestIncome(cover(i)) >= programs[i].price)
  }
})
test('mature city can clear the largest event by expanding transport at real prices', () => {
  const c = decodeCity(playCampaign().output)
  const first = projectFestival(c, true).reports[2]
  assert(first.net < 0)
  c.freq = 10
  c.busFreq = 8
  const next = projectFestival(c, true).reports[2]
  assert(next.rail > first.rail)
  assert.equal(build(c, 7, 0, 'bus'), '')
  const bus = projectFestival(c, true).reports[2]
  assert(bus.bus > next.bus && bus.guests > next.guests)
  const before = c.money
  assert(commitRoad(c, roadQuote(c, assess(c), '6,0')))
  assert(c.money < before)
  const full = projectFestival(c, true)
  const q = full.reports[2]
  assert(q.coach > bus.coach)
  assert(q.net > 0 && q.guests >= 3000)
  assert(authorize(c, assess(c), 2, true))
  while (c.m <= q.date) tick(c)
  assert.equal(c.money, full.balance + q.net)
  assert.equal(c.festival.last.guests, q.guests)
})
test('lost service or scarce utilities constrain guests and current systems keep their own seats', () => {
  const c = create(),
    s = assess(c)
  const original = structuredClone(s.tracks)
  const report = turnout(c, s, 0)
  assert(report.rail > 0)
  assert.deepEqual(s.tracks, original)
  assert(report.arrival <= report.demand)
  assert.equal(turnout(c, { ...s, power: 0 }, 0).guests, 160)
  assert.equal(turnout(c, { ...s, water: 0 }, 0).guests, 160)
  build(c, 6, 0, 'del')
  assert.equal(turnout(c, assess(c), 0).rail, 0)
  c.money = 0
  assert.equal(authorize(c, assess(c), 0), false)
})
test('import rejects forged booking dates, attendance and impossible sequences', () => {
  const c = create()
  for (const v of [
    {},
    { booking: { date: 1, type: 0 } },
    { booking: { date: 14, type: 1 } },
    { booking: { date: 2, type: 3 } },
    { last: { date: 1, guests: 0, type: 0 } }
  ]) {
    c.festival = v
    assert.throws(() => encodeCity(c))
  }
  c.m = 17
  c.festival = { last: { type: 0, date: 11, guests: 601 }, record: 601, editions: 1 }
  assert.throws(() => encodeCity(c))
  c.festival = {
    last: { type: 1, date: 11, guests: 601 },
    record: 601,
    editions: 1,
    booking: { type: 1, date: 22 }
  }
  assert.throws(() => encodeCity(c))
})
