import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { comfort, preferences, defaults, walking, rideMotion, movementVeil } from '../src/comfort.js'
import { rideState, updateRide, touch } from '../src/ride-sound.js'
test('invalid settings revert per field, teleport leaves room movement available', () => {
  assert.deepEqual(preferences({ angle: Infinity, pace: 0, shade: 9, blink: 0, haptic: 3 }), {
    ...defaults,
    pace: 0
  })
  const s = {}
  walking(s, 1, 1, 0, 0, 0.05, 0, true)
  assert.equal(s.x, 0)
  assert.equal(s.z, 0)
})
test('stick speed is radial, locks the initial heading and stops without drift', () => {
  const s = {}
  walking(s, 0, -1, 0, 0, 0.05, 1.2, true)
  assert.equal(s.z, -0.03)
  walking(s, 0, -1, 2, 0, 0.05, 1.2, true)
  assert.equal(s.z, -0.06)
  walking(s, 1, 1, 2, 0, 0.4, 1.2, true)
  assert(Math.abs(Math.hypot(s.x, s.z) - 0.06) < 1e-8)
  walking(s, 0, 0, 2, 0, 0.05, 1.2, true)
  assert.equal(s.bearing, null)
  assert.equal(s.x, 0)
  walking(s, 0, -1, Math.PI / 2, 0, 0.05, 1.2, true)
  assert(Math.abs(s.x + 0.03) < 1e-6)
})
test('view returns to full brightness at rest, no overlay draw or blink residue after exit', () => {
  const fx = comfort(new T.Scene())
  fx.blink(100)
  fx.step(0, 0.01, 104)
  assert.equal(fx.read().cover, 1)
  fx.step(1, 0.08, 305)
  assert(fx.read().veil > 0 && fx.read().cover === 0)
  for (let i = 0; i < 80; i++) fx.step(0, 0.02, 410 + i * 20)
  assert(!fx.mesh.visible)
  fx.blink()
  fx.clear()
  assert(!fx.mesh.visible)
  assert.equal(movementVeil(0, 0, 0.066), 0)
  assert.equal(rideMotion({ hold: true, kind: 'wheel', clock: 32 }, 0, 0.01), 0)
  assert.equal(rideMotion({ kind: 'rail', speed: 0 }, 2 * Math.PI, 0.01) < 0.001, true)
})
test('paired train axle sounds follow distance across frame rates and cease at rest', () => {
  for (const rate of [30, 72, 90]) {
    const v = { kind: 'rail', x: 0, z: 0, door: 1, speed: 8 },
      s = rideState(v),
      heard = []
    for (let i = 0; i < rate * 6; i++) {
      v.x = ((i + 1) * 8) / rate
      v.door = i ? 0 : 0.5
      updateRide(s, v, {}, 1 / rate, (t) => heard.push(t))
    }
    assert.deepEqual(heard.slice(0, 2), ['door', 'latch'])
    assert.equal(heard.filter((t) => t === 'joint').length, 8)
    v.speed = 0
    for (let i = 0; i < 100; i++) updateRide(s, v, {}, 1 / rate, (t) => heard.push(t))
    assert.equal(heard.length, 10)
  }
})
test('gear hysteresis and curb feedback are independent of repeat frames', () => {
  const v = { kind: 'car', speed: 0, x: 0, z: 0 },
    s = rideState(v),
    events = []
  for (let i = 0; i < 100; i++) {
    v.speed = i < 10 ? 6 : i < 28 ? 5.5 : 0
    v.blocked = i >= 28
    updateRide(s, v, { gas: 1 }, 1 / 60, (t) => events.push(t))
  }
  assert.deepEqual(events, ['shift', 'bump'])
  assert(s.rpm < 852)
})
test('Touch feedback is bounded and optional, including when devices disconnect', () => {
  const log = []
  const hands = ['right', 'left'].map((handedness) => ({
    handedness,
    gamepad: { hapticActuators: [{ pulse: (k, d) => log.push({ k, d }) }] }
  }))
  touch(hands, 0, 'joint', 1, -1)
  assert.equal(log.length, 0)
  touch(hands, 0.55, 'joint', 1, -1)
  assert.equal(log.length, 2)
  assert(log[0].k < log[1].k && log[1].k < 0.25 && log[0].d < 50)
  touch(
    [
      {},
      {
        gamepad: {
          hapticActuators: [
            {
              pulse() {
                throw new Error('offline')
              }
            }
          ]
        }
      }
    ],
    1,
    'latch',
    1,
    1
  )
})
test('floor tracking retains the eye height of shorter players and crouching in seated mode', async () => {
  const { footOffset } = await import('../src/comfort.js')
  assert.equal(footOffset(0, 1.1), 0.062)
  assert(Math.abs(footOffset(1.58, 1.22) + 1.12 - 0.062 - 1.48) < 1e-6)
})
