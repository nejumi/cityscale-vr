import { create, xmin, xmax, zmin, zmax, land, key, cap, assess, area, tick, forecast } from '../src/sim.js'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
const city = create()
let seq = 0
for (let z = zmin; z <= zmax; z++)
  for (let x = xmin; x <= xmax; x++) {
    if (!land(x, z) || city.map[key(x, z)]) continue
    const n = seq++
    const t =
      z % 3 === 0 || x % 6 === 0
        ? 'road'
        : n % 11 === 0
          ? 'park'
          : n % 43 === 0
            ? 'bus'
            : n % 29 === 0
              ? 'water'
              : n % 31 === 0
                ? 'power'
                : n % 37 === 0
                  ? 'school'
                  : n % 73 === 0
                    ? 'hospital'
                    : n % 4 === 0
                      ? 'i'
                      : n % 4 === 3
                        ? 'c'
                        : 'r'
    let a = { x, z, t, l: ['i', 'c', 'r'].includes(t) ? 2 : 1, n: 0 }
    a.n = Math.floor(cap(a) * 0.75)
    if (t === 'road' && x % 9 === 0 && z % 6 === 0) a.station = true
    city.map[key(x, z)] = a
  }
assert.equal(Object.keys(city.map).length, area)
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
