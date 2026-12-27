import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, build, tick, district, forecast } from '../src/sim.js'
import { accept, offers, codeFor, project, meet } from '../src/letters.js'
import { addStamp } from '../src/tour.js'
import { encodeCity, decodeCity, maxSaveBytes, replaceSave } from '../src/save.js'
test('round trips keep the economy, projects, album, letters, address and view', () => {
  const c = create()
  c.name = '森の丘市'
  addStamp(c, 'hall')
  let s = assess(c)
  accept(c, s, codeFor(offers(c, s)[0]))
  let p = project(c, s),
    site = p.sites[0]
  build(c, site.x, site.z, p.request.type)
  assert(meet(c, assess(c), c.request))
  s = tick(c)
  accept(c, s, codeFor(offers(c, s)[0]))
  c.pins = [
    { x: 1, z: 2, pose: { x: 20.25, z: 45.64, yaw: -0.77, pitch: 0 }, m: c.m, d: district(c, s, 1, 2) }
  ]
  const restored = decodeCity(encodeCity(c))
  assert.deepEqual(restored, c)
  assert.deepEqual(forecast(restored), forecast(c))
  assert.deepEqual(decodeCity(encodeCity(create(true))), create(true))
})
test('rejects oversized files, missing city hall, out-of-range map values and unsupported formats', () => {
  const c = create()
  const data = JSON.parse(encodeCity(c))
  for (const change of [
    (d) => d.schema++,
    (d) => (d.format = 'other'),
    (d) => (d.city.map['1,2'].t = 'road'),
    (d) => (d.city.name = '<b>x</b>'),
    (d) => (d.city.map['0,0'].x = 4),
    (d) => (d.city.map['0,0'].l = 7),
    (d) => (d.city.map['0,0'].t = 'not-a-type'),
    (d) => (d.city.map['0,0'].n = 2000),
    (d) => (d.city.map['-39,0'].t = 'school'),
    (d) => (d.city.letters = [{ type: 'constructor' }]),
    (d) => (d.city.stamps = { hall: -1 }),
    (d) => (d.city.pins = [{}]),
    (d) => (d.city.money = '50000'),
    (d) => (d.city.tax = [2, 2, 2])
  ]) {
    const copy = structuredClone(data)
    change(copy)
    assert.throws(() => decodeCity(JSON.stringify(copy)))
  }
  assert.throws(() => decodeCity(' '.repeat(maxSaveBytes + 1)))
  assert.throws(() => decodeCity('not-json'))
  assert.throws(() => decodeCity(null))
})
test('only supported state is carried over, without transient notifications or HTML', () => {
  const c = create()
  c.news = 'temporary'
  c.unrelated = 'private'
  c.map['0,0'].note = 'temporary'
  const data = encodeCity(c)
  assert(!data.includes('private') && !data.includes('temporary'))
  const file = JSON.parse(data)
  file.city.unrelated = 'ignored'
  assert(!('unrelated' in decodeCity(JSON.stringify(file))))
})
test('cannot replace the autosave if local backup fails', () => {
  let data = { auto: 'original' }
  const fail = {
    setItem(k, v) {
      if (k === 'backup') throw new Error('full')
      data[k] = v
    }
  }
  assert.throws(() => replaceSave(fail, '', create(), create(true)))
  assert.equal(data.auto, 'original')
  const store = {
    setItem(k, v) {
      data[k] = v
    }
  }
  replaceSave(store, '', create(), create(true))
  assert.deepEqual(JSON.parse(data.auto), create(true))
  assert.deepEqual(JSON.parse(data.backup), create())
})
