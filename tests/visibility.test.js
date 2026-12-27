import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { cityVisibility, boxFor } from '../src/visibility.js'
import { Batch } from '../src/graphics.js'
const box = (x, z) =>
  new T.Box3().setFromCenterAndSize(new T.Vector3(x, 0, z), new T.Vector3(0.005, 0.005, 0.005))
function eye(x) {
  const e = new T.PerspectiveCamera(90, 1, 0.03, 100)
  e.position.x = x
  e.updateMatrix()
  return e
}
test('outer edge of either eye, latest turn and miniature coordinates are all respected', () => {
  const visible = cityVisibility()
  const l = eye(-0.032),
    r = eye(0.032)
  const world = new T.Group(),
    rig = new T.Group()
  assert(visible(world, rig, null, [l])(box(-1.02, -1)))
  assert(!visible(world, rig, null, [r])(box(-1.02, -1)))
  const both = visible(world, rig, null, [l, r])
  for (const x of [-1.02, 1.02]) assert(both(box(x, -1)))
  assert(!both(box(1.041, -1)))
  assert(!both(box(0, 1)))
  rig.rotation.y = Math.PI
  assert(visible(world, rig, null, [l, r])(box(0, 1)))
  world.scale.setScalar(0.01)
  world.position.x = 1
  const small = visible(world, rig, null, [l, r])
  assert(small(box(-100, 50)))
  assert(!small(box(0, 50)))
  assert(visible(world, rig, null, [])(box(0, -50)))
})
test('per-line envelopes include both meshes and exclude other sections', () => {
  const b = new Batch()
  b.box(-80, 0, -40, 3, 4, 8, 0x324334)
  const start = b.pos.length
  b.box(1, 2, 3, 33, 4, 2, 0x343333)
  b.box(2, 0, 1, 3, 15, 20, 0x000000)
  const bounds = boxFor(b, start, 4)
  assert.deepEqual(bounds.min.toArray(), [-19.5, -4, -13])
  assert.deepEqual(bounds.max.toArray(), [21.5, 19, 15])
})
