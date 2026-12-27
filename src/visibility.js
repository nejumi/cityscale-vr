import * as T from 'three'

// Build both frusta in the city's metre coordinates. Prior to renderer.render
// each XR eye's local matrix holds the current pose. Its matrixWorld can
// still belong to the previous frame after a snap turn or teleport.
export function cityVisibility() {
  const planes = [new T.Frustum(), new T.Frustum()]
  const view = new T.Matrix4(),
    vp = new T.Matrix4()
  let count = 0
  function overlaps(box) {
    for (let i = 0; i < count; i++) if (planes[i].intersectsBox(box)) return true
    return !count
  }
  function update(world, rig, camera, views) {
    world.updateWorldMatrix(true, false)
    rig.updateWorldMatrix(true, false)
    count = views ? views.length : 1
    if (!count || count > planes.length) {
      count = 0
      return overlaps
    }
    for (let i = 0; i < count; i++) {
      const eye = views ? views[i] : camera
      if (views) view.multiplyMatrices(rig.matrixWorld, eye.matrix)
      else view.copy(eye.matrixWorld)
      view.invert().multiply(world.matrixWorld)
      vp.multiplyMatrices(eye.projectionMatrix, view)
      planes[i].setFromProjectionMatrix(vp)
    }
    return overlaps
  }
  return update
}

// Include the geometry of both levels, overhanging platform ends and
// station trim. Empty coastal chunks have an empty bounding box.
export function boxFor(b, from = 0, margin = 2.5) {
  const box = new T.Box3(),
    point = new T.Vector3()
  for (let i = from; i < b.pos.length; i += 3) box.expandByPoint(point.fromArray(b.pos, i))
  return box.expandByScalar(margin)
}
