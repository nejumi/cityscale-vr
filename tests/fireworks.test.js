import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Vector3 } from 'three'
import { duration, fireworks, maxStars, lightStars, sequence, stars } from '../src/fireworks.js'
function setup(type) {
  const world = new Group(),
    glow = { value: new Vector3() }
  const rig = fireworks(world, glow)
  const mesh = world.children.find((m) => m.geometry.isInstancedBufferGeometry)
  rig.reset(type)
  return { world, glow, rig, mesh }
}
test('three programs have distinct lengths, end cleanly and include all shell shapes', () => {
  for (let type = 0; type < 3; type++) {
    const seq = sequence(type)
    assert.deepEqual(sequence(type), seq)
    assert.equal(new Set(seq.map((e) => e.seed)).size, seq.length)
    assert.equal(new Set(seq.map((e) => e.pattern)).size, 4)
    assert(seq.every((e) => e.time >= 1.7 && e.life + e.time <= duration(type)))
    assert.equal(seq.length, [28, 43, 55][type])
    for (const event of seq) {
      const particles = stars(event)
      assert.equal(particles[0].life, -1.7)
      assert(
        particles
          .slice(1)
          .every(
            (p) => p.life > 0 && p.life <= event.life && [...p.rgb, ...p.v, p.trail].every(Number.isFinite)
          )
      )
    }
  }
})
test('both qualities retain every launch under rapid input, and stay in their fixed buffers', () => {
  for (const light of [true, false]) {
    const { world, rig, glow, mesh } = setup(2)
    assert.equal(world.children.length, 2)
    const buffer = mesh.geometry
    let bursts = 0,
      peak = 0
    for (let j = 0; j <= 750; j++) {
      const t = j / 10
      if (j % 14 === 0) {
        assert(rig.bonus(t))
        assert(!rig.bonus(t))
        bursts++
      }
      rig.update(t, light)
      assert(buffer.instanceCount <= (light ? lightStars : maxStars))
      peak = Math.max(peak, buffer.instanceCount)
      const { velocity, launch } = buffer.attributes
      if (j % 14 === 0) {
        let present = false
        for (let i = 0; i < buffer.instanceCount; i++)
          if (velocity.getW(i) < 0 && Math.abs(launch.getW(i) - t) < 0.0001) present = true
        assert(present, 'missing player shell at ' + t)
      }
    }
    assert(bursts > 50)
    assert(peak > (light ? 687 : 1150))
    rig.update(82, light)
    assert.equal(mesh.visible, false)
    rig.update(null, light)
    assert.equal(glow.value.length(), 0)
    assert(world.children.every((m) => !m.visible))
    for (const a of Object.values(buffer.attributes)) assert(a.array.every(Number.isFinite))
  }
})
test('water and delayed sound respond once per burst without uploading new attributes each frame', () => {
  const { rig, glow, mesh } = setup(0)
  const heard = []
  const paint = mesh.geometry.attributes.paint
  const frame = (t) => rig.update(t, false, (e) => heard.push(e.seed))
  frame(1.56)
  const version = paint.version
  frame(2.69)
  assert(!heard.length)
  assert(glow.value.x > 0)
  assert.equal(paint.version, version)
  for (let n = 270; n < 4900; n++) frame(n / 100)
  assert.deepEqual(
    heard.sort((a, b) => a - b),
    sequence(0).map((e) => e.seed)
  )
  rig.reset(1)
  frame(0)
  frame(3.17)
  assert.equal(heard.at(-1), 0)
})
