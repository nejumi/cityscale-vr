import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, sail, duration, excursionBoat } from '../src/cruise.js'
import { berths, inshore, towers, supports, beacon } from '../src/harbor.js'
import { L, coast } from '../src/sim.js'

test('level sightseeing loop faces along the course and coasts to rest without touching the piers', () => {
  const obstacles = [
    ...towers.map((z) => [352, z, 22]),
    ...supports.map((z) => [352, z, 14]),
    [...beacon, 26],
    ...[...berths, ...inshore].map(([x, z]) => [x, z, 11])
  ]
  const v = launch()
  assert.equal(v.speed, 0)
  let prev = { ...v }
  let distance = 0
  for (let i = 0; i < duration * 60; i++) {
    sail(v, 1 / 60)
    for (let [x, z, r] of obstacles) assert(Math.hypot(v.x - x, v.z - z) > r)
    assert(v.x > (coast(Math.round(v.z / L)) + 0.5) * L + 6)
    assert(v.x > 229)
    let dx = v.x - prev.x,
      dz = v.z - prev.z
    assert(Math.abs(dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw)) < 0.0001)
    assert(Math.abs(prev.yaw - v.yaw) < 0.053 / 60)
    assert.equal(v.y, prev.y)
    assert(v.speed <= 6.2)
    prev = { ...v }
    distance += Math.hypot(dx, dz)
  }
  assert(distance > 865 && distance < 870)
  sail(v, 2)
  assert(v.arrived)
  assert.equal(v.speed, 0)
  assert(Math.hypot(v.x - 232, v.z - 10) < 1e-6)
})
test('stopping to watch the harbor preserves the exact ride position and clock', () => {
  const v = launch()
  sail(v, 38)
  v.hold = true
  const paused = { ...v }
  sail(v, 50)
  assert.deepEqual(v, paused)
  v.hold = false
  sail(v, 1)
  assert.equal(v.clock, 39)
})
test('the low-detail moored boat hides the cabin features and the deck faces upward', () => {
  for (const detail of [false, true]) {
    const b = excursionBoat(detail)
    assert(b.index.length / 3 < (detail ? 3200 : 600))
    let count = 0
    for (let i = 0; i < b.pos.length; i += 12) {
      if (b.pos[i + 1] === 0 && b.pos[i + 7] === 0) {
        count++
        assert(b.norm[i + 1] > 0.999)
      }
    }
    assert.equal(count, 12)
  }
})
test('adjacent moorings do not overlap each other or dry land', () => {
  const all = [...berths, ...inshore]
  all.forEach(([x, z], i) => {
    for (const offset of [-4, 5.1]) assert(x - 1.6 > (coast(Math.round((z + offset) / L)) + 0.5) * L)
    for (const [u, w] of all.slice(i + 1)) assert(Math.abs(x - u) > 3.2 || Math.abs(z - w) > 9.1)
  })
})

import { surroundings } from '../src/models.js'
test('switching between close and distant yachts keeps the terrain and uses one buffer', () => {
  const { env } = surroundings({})
  const g = env.geometry,
    indices = g.index.array
  const far = { ...g.drawRange }
  assert.equal(far.start, 0)
  env.userData.range(true)
  assert(g.drawRange.count > far.count)
  assert(g.drawRange.start < far.count)
  assert.equal(g.drawRange.start + g.drawRange.count, indices.length)
  env.userData.range(false)
  assert.deepEqual(g.drawRange, far)
  assert.equal(indices, g.index.array)
})
