import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { updateHeadlights } from '../src/after-dark.js'
import { road } from '../src/roads.js'
import { Batch } from '../src/graphics.js'
import { fireworks } from '../src/fireworks.js'

test('the car projects forward beams only when occupied after dark', () => {
  const v = { x: -103, z: 48, kind: 'car', yaw: 0 }
  const h = new T.Vector4()
  for (const [angle, a, b] of [
    [0, 0, -1],
    [-Math.PI / 2, 1, 0],
    [Math.PI / 2, -1, 0],
    [Math.PI, 0, 1]
  ]) {
    updateHeadlights(h, { ...v, yaw: angle }, 1)
    assert.equal(h.x, v.x)
    assert.equal(h.y, v.z)
    assert(Math.abs(h.z - a) < 0.000001 && Math.abs(h.w - b) < 0.000001)
  }
  for (const [item, n] of [
    [null, 1],
    [{ ...v, kind: 'rail' }, 1],
    [v, 0]
  ]) {
    updateHeadlights(h, item, n)
    assert.deepEqual(h.toArray(), [0, 0, 0, 0])
  }
})

test('road directions and junctions choose the same lighting code at both detail levels', () => {
  for (const [axes, expected] of [
    [[[1, 0]], 0],
    [[[-1, 0]], 0],
    [[[0, -1]], 1],
    [
      [
        [0, 1],
        [0, -1]
      ],
      1
    ],
    [
      [
        [0, 1],
        [1, 0]
      ],
      2
    ],
    [
      [
        [-1, 0],
        [1, 0],
        [0, -1]
      ],
      2
    ]
  ]) {
    const a = { x: 0, z: 0, t: 'road' }
    const b = new Batch(),
      c = { map: { '0,0': a } }
    for (const [x, z] of axes) c.map[x + ',' + z] = { x, z, t: 'road' }
    const axis = road(
      b,
      c,
      a,
      () => {},
      () => 0.2
    )
    assert.equal(axis, expected)
    assert.equal(b.colors[3], 76 + expected)
    assert.equal(b.colors[19], 73 + expected)
    const m = b.cityMesh(undefined, true)
    assert.equal(m.geometry.attributes.tint.getW(0), 128 + 76 + expected)
  }
})

test('the harbor reuses its draw batches between fireworks, a night walk and daylight', () => {
  const root = new T.Group(),
    glow = { value: new T.Vector3() }
  const show = fireworks(root, glow, { value: 0 }, { value: new T.Vector3() })
  const count = root.children.length
  const row = root.children[0].children[0]
  assert(row.isInstancedMesh)
  assert.equal(row.count, 9)
  show.update(null, false, null, true)
  show.focus(new T.Vector3(220, 2, 1))
  assert(row.visible)
  show.focus(new T.Vector3(-100, 2, 83))
  assert(!row.visible)
  for (let n = 0; n < 3; n++) {
    show.update(null, false, null, true)
    assert(show.lightsOn())
    show.reset(n)
    show.update(4.6, false)
    assert(show.lightsOn())
    show.update(null, false, null, true)
    assert(show.lightsOn())
    assert.equal(glow.value.lengthSq(), 0)
    show.update(null, false)
    assert(!show.lightsOn())
    assert.equal(root.children.length, count)
    assert(root.children.every((x) => !x.visible))
  }
})
