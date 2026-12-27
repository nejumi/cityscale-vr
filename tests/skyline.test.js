import test from 'node:test'
import assert from 'node:assert/strict'
import { silhouette, distantTower, upperFloors } from '../src/skyline.js'
import { Batch } from '../src/graphics.js'
import { L } from '../src/sim.js'

test('tower floors are contiguous, vary by lot, stay on the plot and grow with zoning', () => {
  const skins = new Set(),
    shapes = new Set()
  for (const t of ['c', 'r'])
    for (let x = -39; x < 7; x++)
      for (let z = -23; z < 24; z += 4) {
        let y = 0
        for (let l = t === 'c' ? 1 : 2; l <= 4; l++) {
          let p = silhouette({ x, z, t, l })
          assert(p.height > y)
          y = p.height
          assert.equal(p.sections[0].base, 4.42)
          assert.equal(p.sections.at(-1).top, p.height)
          assert.equal(
            p.sections.reduce((sum, a) => sum + a.levels, 0),
            p.levels
          )
          for (const [i, s] of p.sections.entries()) {
            if (i) assert.equal(s.base, p.sections[i - 1].top)
            assert(s.top > s.base)
            assert(s.w / 2 + Math.abs(s.x) <= p.w / 2)
            assert(s.d / 2 + Math.abs(s.z) <= p.d / 2)
            assert(s.corner < Math.min(s.w, s.d) / 2)
            skins.add(s.skin)
          }
          shapes.add(p.shape)
        }
      }
  assert.equal(skins.size, 8)
  assert.equal(shapes.size, 5)
})
test('both views use the same setback edges and valid atlas coordinates', () => {
  for (const t of ['c', 'r', 'school', 'hospital'])
    for (let x = -12; x <= 6; x++) {
      const p = silhouette({ x, z: -1, t, l: 4 })
      const a = new Batch(),
        b = new Batch()
      upperFloors(a, p)
      distantTower(b, p)
      const top = new Set()
      for (let i = 0; i < a.pos.length; i += 3)
        if (a.pos[i + 1] === p.height) top.add(a.pos.slice(i, i + 3).join('/'))
      let matches = 0
      for (let i = 0; i < b.pos.length; i += 3)
        if (b.pos[i + 1] === p.height) {
          assert(top.has(b.pos.slice(i, i + 3).join('/')))
          matches++
        }
      assert(matches >= 4)
      for (const model of [a, b]) {
        assert(model.pos.every((v, i) => Number.isFinite(v) && (i % 3 === 1 || Math.abs(v) < L / 2)))
        assert(model.uv.every(Number.isFinite))
        assert(model.index.every((n) => n < model.pos.length / 3))
      }
      assert(b.index.length / 3 <= 70)
    }
})
