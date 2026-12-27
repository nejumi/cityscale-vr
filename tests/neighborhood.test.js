import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/graphics.js'
import { home, residences, porch, doorsteps } from '../src/residential.js'
import { key, L } from '../src/sim.js'
test('detached homes have one entrance each, four different finishes and a clear approach', () => {
  const skins = new Set()
  for (let x = -13; x < 4; x++)
    for (let z = -6; z < 5; z += 2) {
      const b = new Batch(),
        obstacles = []
      residences(
        b,
        { x, z },
        (...q) => obstacles.push(q),
        () => {}
      )
      assert.equal(b.colors.filter((k, i) => i % 4 === 3 && k >= 20 && k < 24).length, 16)
      assert.equal(b.colors.filter((k, i) => i % 4 === 3 && k >= 24 && k < 28).length, 48)
      assert(b.pos.every((n, i) => Number.isFinite(n) && (i % 3 === 1 || Math.abs(n) < L / 2)))
      assert(b.index.length / 3 < 270)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const p = home(x, z, i, j)
          skins.add(p.skin)
          const foot = p.X - (j * p.w * 2.64) / 7.78
          for (let d = 4.7; d <= 7; d += 0.1) {
            const hit = obstacles.some(
              ([x, z, w, h]) => Math.abs(x - foot) < w / 2 + 0.29 && Math.abs(z - p.Z - j * d) < h / 2 + 0.29
            )
            assert(!hit)
          }
        }
    }
  assert.equal(skins.size, 4)
})
test('two shared porch kits have bounded instances, skip stationary frames and disable off the ground', () => {
  for (const warm of [true, false]) assert(porch(warm).index.length / 3 <= 400)
  const c = { map: {} }
  for (let x = -6; x < 5; x++) for (let z = -6; z < 5; z++) c.map[key(x, z)] = { x, z, t: 'r', l: 1 }
  const kits = doorsteps({})
  const count = () => kits.root.children.reduce((n, m) => n + m.count, 0)
  assert.equal(kits.root.children.length, 2)
  let max = 0
  for (let x = -12; x < 12; x += 1.36)
    for (let z = -12; z < 12; z += 1.3) {
      kits.sync(c, x, z, 23)
      max = Math.max(max, count())
      for (let m of kits.root.children) {
        assert(m.count <= m.instanceMatrix.count)
        assert(m.instanceMatrix.array.every(Number.isFinite))
      }
    }
  assert(max <= 15)
  const versions = () => kits.root.children.map((m) => m.instanceMatrix.version)
  kits.sync(c, 0, 0, 23)
  const a = count(),
    v = versions()
  kits.sync(c, 0.16, 0.019, 23)
  assert.deepEqual(v, versions())
  kits.sync(c, 0, 0, 11)
  assert(count() <= a)
  kits.sync(c, 0, 0, 0)
  assert.equal(kits.root.visible, false)
  kits.reset()
  kits.sync({ map: {} }, 0, 0, 11)
  assert.equal(count(), 0)
})
