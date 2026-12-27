import { denseCity } from './dense.mjs'
import { assess, area, tick, forecast } from '../src/sim.js'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
const city = denseCity()
let s = assess(city)
console.log('Developed lots', area, 'population', s.pop, 'routes', s.routes.length, 'tracks', s.tracks.length)
const start = performance.now(),
  f = forecast(city)
console.log('12 month forecast (ms)', Math.round(performance.now() - start), f)
let times = []
for (let i = 0; i < 12; i++) {
  const t = performance.now()
  s = tick(city, s)
  times.push(performance.now() - t)
  assert(s.trips <= s.jobs)
  assert(Number.isFinite(s.netCash))
}
console.log('Median month (ms)', times.sort((a, b) => a - b)[6].toFixed(2))
assert.equal(s.pop, f.pop)
assert.equal(city.money, f.money)

const { decodeCity, encodeCity } = await import('../src/save.js')
const bytes = encodeCity(city)
const copy = decodeCity(bytes)
assert.deepEqual(copy.map, city.map)
assert.deepEqual(assess(copy).pop, s.pop)
assert.equal(copy.money, city.money)
console.log('Save verified (bytes)', Buffer.byteLength(bytes))
