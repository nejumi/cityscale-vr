import test from 'node:test'
import assert from 'node:assert/strict'
import { birdCount, comeHome, duck, firstLost, nests, rescue, swim } from '../src/ducklings.js'
import { Batch } from '../src/graphics.js'
import { jets, basin, fountainKits } from '../src/fountain.js'
import { create, assess, key, tick } from '../src/sim.js'
import { encodeCity, decodeCity } from '../src/save.js'

test('park families progress in any order without affecting finances, other parks or tours', () => {
  const c = create()
  const a = c.map[key(1, 1)]
  const s = assess(c)
  assert(!rescue(c.map[key(0, 0)], 1))
  for (const i of [-1, 3, 1.25, null]) assert(!rescue(a, i))
  const order = [2, 0, 1]
  for (const [n, i] of order.entries()) {
    assert(rescue(a, i))
    assert(!rescue(a, i))
    assert.equal(birdCount(a), n + 1)
    assert.equal(birdCount(c.map[key(2, 1)]), 0)
    const copy = decodeCity(encodeCity(c))
    assert.equal(birdCount(copy.map[key(1, 1)]), n + 1)
    assert.equal(copy.stamps, undefined)
    assert.equal(assess(copy).netCash, s.netCash)
  }
  assert.equal(firstLost(a), undefined)
  tick(c, s)
  assert.equal(a.ducks, 7)
  a.ducks = 8
  assert.throws(() => encodeCity(c))
  a.ducks = 1
  c.map[key(0, 0)].ducks = 2
  assert.throws(() => encodeCity(c))
})
test('every route crosses above the stone lip and joins the moving family smoothly', () => {
  for (let x = -30; x <= 5; x++)
    for (const [index, pos] of nests({ x, z: -3 }).entries()) {
      for (const phase of [0, 7, 15, 33]) {
        let previous = pos
        for (let n = 0; n <= 465; n++) {
          const time = n / 100
          const p = comeHome(pos, phase + time, time, index + 1)
          const r = Math.hypot(p.x, p.z)
          assert(r > 1.86)
          if (r > 2.476 && r < 2.832) assert(p.y > 0.63)
          assert(Math.hypot(p.x - previous.x, p.z - previous.z) < 0.055)
          if (time >= 4.6) assert.deepEqual(p, swim(phase + time, index + 1))
          previous = p
        }
      }
    }
})
test('park assets share bounded geometry and skip distant or stationary updates', () => {
  const b = new Batch()
  basin(b)
  for (const [kit, budget] of [
    [b, 250],
    [jets(), 825],
    [duck(false), 530],
    [duck(true), 530]
  ]) {
    assert(kit.pos.every(Number.isFinite) && kit.norm.every(Number.isFinite) && kit.uv.every(Number.isFinite))
    assert(kit.index.length / 3 <= budget)
  }
  const c = create(),
    f = fountainKits({})
  f.sync(c, 24, 24, 31)
  assert.equal(f.group.count, 2)
  const v = f.group.instanceMatrix.version
  f.sync(c, 24, 24.1, 31)
  assert.equal(f.group.instanceMatrix.version, v)
  f.sync(c, 24, 24, 0)
  assert(!f.group.visible)
  f.sync(c, 24, 24, 17)
  assert.equal(f.group.count, 1)
  f.reset()
  f.sync(create(true), 24, 24, 17)
  assert(!f.group.visible)
})
