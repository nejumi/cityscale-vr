// Continue the same funded campaign with eight ordinary public works.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { playCampaign } from './campaign.mjs'
import { decodeCity, encodeCity } from '../src/save.js'
import { serviceQuote, approveService } from '../src/service-plan.js'
import { assess, tick } from '../src/sim.js'
import { publicCharter } from '../src/public-services.js'
export function playCharter(city = decodeCity(playCampaign().output)) {
  let s = assess(city)
  const plan = []
  for (const [type, sites] of [
    [
      'school',
      [
        [-27, 7],
        [5, -7],
        [-4, 7],
        [-28, -4]
      ]
    ],
    [
      'hospital',
      [
        [-24, 7],
        [-5, 1],
        [3, -7],
        [-30, 7]
      ]
    ]
  ]) {
    for (const [x, z] of sites) {
      const q = serviceQuote(city, s, type, x, z)
      assert(q?.enough && q.gain > 0)
      plan.push({ type, x, z, kind: q.kind, places: q.gain, price: q.price, upkeep: q.monthly })
      assert(approveService(city, s, q))
      s = assess(city)
      assert.equal(s.provision[type].served, q.after.served)
      assert.equal(s.netCash, q.report.netCash)
      assert.equal(city.money, q.balance)
    }
  }
  const pending = encodeCity(city)
  for (let k = 1; k <= 12; k++) {
    assert(publicCharter(s).met)
    assert(!city.charter?.won)
    s = tick(city, s)
    assert.equal(city.charter.run, k)
    if (k === 6) {
      city = decodeCity(encodeCity(city))
      s = assess(city)
    }
  }
  assert.equal(city.charter.won, city.m)
  return { plan, pending, output: encodeCity(city), state: s }
}
if (process.argv[1]?.endsWith('/charter.mjs')) {
  const { plan, output, state: s } = playCharter()
  console.table(plan)
  const c = decodeCity(output)
  console.log(
    'City for all',
    c.charter,
    'population',
    s.pop,
    'happiness',
    s.happiness,
    'monthly net',
    s.netCash,
    'balance',
    c.money
  )
  mkdirSync('review', { recursive: true })
  writeFileSync('review/Cityscale-Gold-City.json', output)
}
