// Continue from the gold crest through a summer festival. Every conversion,
// train and festival has to fit the budget of the ordinary campaign.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { playCharter } from './charter.mjs'
import { assess, tick, now } from '../src/sim.js'
import { powerSites, proposal, refit } from '../src/grid-plan.js'
import { authorize } from '../src/harbor-fest.js'
import { commitPort, portQuote } from '../src/port-project.js'
import { encodeCity, decodeCity } from '../src/save.js'
import { readyToLift } from '../src/crane.js'
export function harborYear() {
  const c = decodeCity(playCharter().output)
  let s = assess(c)
  for (const [i, [id]] of powerSites(c).entries()) {
    const choice = i % 2 === 0 ? 'wind' : 'compact'
    assert(refit(c, s, proposal(c, s, id, choice)))
    s = assess(c)
  }
  const quote = portQuote(c, s, { trains: 3, reserve: 24 })
  assert(commitPort(c, quote), quote?.reason)
  s = assess(c)
  assert(authorize(c, s, 2, true))
  s = assess(c)
  let deficit = 0,
    low = Infinity
  for (let i = 0; i < 12; i++) {
    deficit += s.grid.shortage
    low = Math.min(low, c.money)
    s = tick(c, s)
    assert.equal(s.bad, 0)
  }
  const output = encodeCity(c)
  const city = decodeCity(output)
  const saved = assess(city)
  console.log(
    now(city.m),
    saved.pop,
    city.money,
    low,
    deficit,
    saved.happiness,
    saved.netCash,
    city.freight,
    city.festival,
    saved.grid.stored
  )
  assert(low >= 0)
  assert.equal(deficit, 0)
  assert.equal(city.festival?.last?.type, 2)
  assert(readyToLift(city))
  assert(city.charter.won)
  assert.equal(saved.grid.turbines, 3)
  assert.equal(saved.grid.efficient, 2)
  assert.equal(saved.power, s.power)
  assert.equal(saved.netCash, s.netCash)
  assert.equal(saved.pop, s.pop)
  return output
}
if (process.argv[1]?.endsWith('/harbor-city.mjs')) {
  mkdirSync('review', { recursive: true })
  writeFileSync('review/Cityscale-Harbor-City.json', harborYear())
}
