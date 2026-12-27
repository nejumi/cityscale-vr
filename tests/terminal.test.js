import test from 'node:test'
import assert from 'node:assert/strict'
import { create, assess, tick } from '../src/sim.js'
import { commitPort, portQuote } from '../src/port-project.js'
import { craneShift, craneAction, craneStep, craneSlot, deck, readyToLift, high } from '../src/crane.js'
import { dockPath, terminal } from '../src/south-pier.js'
import { encodeCity, decodeCity } from '../src/save.js'
test('the port has a continuous visitor path from its station and a bounded two-level mesh', () => {
  for (let i = 155.58; i <= 186; i += 0.09) assert(dockPath(i, 194.2))
  for (let z = 194; z < 280; z += 0.09) assert(dockPath(186, z))
  for (const [x, z] of [
    [192, 226],
    [156, 205],
    [218, 235],
    [180, 216],
    [166, 253],
    [181, 188]
  ])
    assert(!dockPath(x, z))
  const m = terminal()
  const g = m.mesh.geometry
  for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
  m.range(false)
  const far = g.drawRange.count / 3
  m.range(true)
  const near = g.drawRange.count / 3
  assert(near < 7000 && far < 3300 && far < near, JSON.stringify({ near, far }))
  g.dispose()
})
test('cargo training is earned and practice completions survive a validated round trip', () => {
  const c = create()
  assert(!readyToLift(c))
  assert(commitPort(c, portQuote(c, assess(c))))
  for (let i = 0; i < 12; i++) tick(c, assess(c))
  assert(!readyToLift(c))
  c.freight.shifts = 3
  assert.throws(() => encodeCity(c))
  tick(c, assess(c))
  assert(readyToLift(c))
  assert.equal(decodeCity(encodeCity(c)).freight.shifts, 3)
  c.freight.shifts = -1
  assert.throws(() => encodeCity(c))
})
test('all six manifests, incorrect placements, inputs during travel and variable frame rates', () => {
  const v = craneShift()
  const layouts = new Set()
  const act = (a) => craneAction(v, a)
  const choose = (n) => {
    while (v.cursor !== n) act('right')
  }
  for (const hz of [15, 90, 31, 72, 61, 120]) {
    layouts.add(v.layout.join())
    function advance() {
      for (let i = 0; i < hz * 7; i++) {
        const step = craneStep(v, 1 / hz)
        if (v.phase === 'down') act('right')
        if (v.phase === 'up') act('hook')
        if (v.phase === 'complete') return step
        if (v.phase === 'select' && v.hoist === craneSlot(v) && !v.request) {
          assert.equal(v.height, high)
          return
        }
      }
      assert.fail('stalled move')
    }
    for (const [n, i] of [1, 0, 2].entries()) {
      assert.equal(v.done, n)
      if (n) {
        choose(1)
        act('hook')
        assert.equal(v.hint, 'empty')
      }
      choose(i)
      act('hook')
      advance()
      assert.equal(v.carried, i)
      const dest = v.layout.indexOf(i)
      choose((dest + 1) % 3)
      act('hook')
      assert.equal(v.hint, 'match')
      assert(!v.request)
      choose(dest)
      act('hook')
      assert.equal(advance(), n === 2 ? 'complete' : undefined)
      assert(!deck(v))
      assert(v.stacked[i])
      assert.equal(v.done, n + 1)
    }
    assert.equal(v.phase, 'complete')
    assert.equal(craneStep(v, 1), undefined)
    act('hook')
    assert.equal(v.done, 0)
  }
  assert.equal(layouts.size, 6)
})
import { assignCargo, freightCar, cargoRun } from '../src/cargo-rail.js'
import { corridors } from '../src/transit.js'
test('freight and passenger timetables share a single train on each continuous corridor', () => {
  const c = create()
  assert(commitPort(c, portQuote(c, assess(c))))
  for (const frequency of [2, 4, 7, 9, 10]) {
    c.freq = frequency
    const s = assess(c)
    const { lines } = corridors(s.tracks, 24)
    assignCargo(lines, s)
    for (const l of lines) {
      const n = Math.ceil(s.cargo.loads / 6)
      assert.equal(l.freight, n)
      assert.equal(
        Array.from({ length: frequency + n }, (_, i) => cargoRun(l, i, frequency)).filter(Boolean).length,
        n
      )
    }
  }
  for (const far of [true, false]) {
    const m = freightCar(far)
    assert(m.index.length / 3 <= (far ? 90 : 640))
    assert(m.pos.every(Number.isFinite))
    for (let i = 0; i < m.pos.length; i += 3) {
      assert(Math.abs(m.pos[i]) < 1.54)
      assert(m.pos[i + 1] >= 0 && m.pos[i + 1] <= 3.7)
      assert(Math.abs(m.pos[i + 2]) < 6.14)
    }
  }
})
