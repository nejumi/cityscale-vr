import { create, xmin, xmax, zmin, zmax, land, key, cap, area } from '../src/sim.js'
import assert from 'node:assert/strict'
export function denseCity() {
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

  return city
}
