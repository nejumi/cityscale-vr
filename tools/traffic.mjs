// Check the actual game clock, controller pause and moving street scene together.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { signalPhase, stopLine } from '../src/roads.js'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({
    locale: process.env.TEST_LOCALE || 'ja-JP',
    viewport: { width: 1376, height: 774 }
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 200))
  })
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 1)
  await p.evaluate(() => {
    qa.enter('hall')
    qa.angle({ x: 52.4, z: -79.1, yaw: -1.99, pitch: 0.083 })
    document.querySelector('#ui').hidden = true
  })
  await p.waitForFunction(() => qa.traffic().clock > 2.8)
  await p.keyboard.press('Space')
  const before = await p.evaluate(() => {
    const { clock, vehicles } = qa.traffic()
    const v = vehicles.find((v) => Math.abs(v.x - 60.46) < 0.01 && Math.abs(v.z + 74.32) < 0.01)
    return { clock, id: v?.id, speed: v?.speed, x: v?.x }
  })
  assert.equal(signalPhase(3, -3, true, before.clock), 2)
  assert.equal(before.speed, 0)
  assert(Math.abs(72 - before.x - stopLine - 2.27 - 0.55) < 0.01)
  await p.screenshot({ path: 'review/stop.jpg', quality: 94 })
  await p.waitForTimeout(310)
  assert.equal(await p.evaluate(() => qa.traffic().clock), before.clock)
  await p.keyboard.press('Space')
  await p.waitForFunction(() => qa.traffic().clock > 7.85)
  await p.keyboard.press('Space')
  await p.screenshot({ path: 'review/go.jpg', quality: 94 })
  const after = await p.evaluate((id) => {
    const { clock, vehicles } = qa.traffic(),
      v = vehicles.find((v) => v.id === id)
    return { clock, speed: v.speed, x: v.x }
  }, before.id)
  assert.equal(signalPhase(3, -3, true, after.clock), 0)
  assert(after.speed > 2 && after.x > before.x + 2)
  await p.keyboard.press('Space')
  await p.waitForFunction(() => qa.traffic().vehicles.some((v) => v.bus && v.wait > 0))
  await p.keyboard.press('Space')
  const halt = await p.evaluate(() => {
    const { x, z, speed, target } = qa.traffic().vehicles.find((v) => v.bus && v.wait > 0)
    qa.angle({ x: x + 10, z: 6.72, yaw: 0.795, pitch: 0.044 })
    return { x, z, speed, target }
  })
  assert.equal(halt.speed, 0)
  assert(Math.abs(halt.x - 48) < 0.01 && Math.abs(halt.z + 3.46) < 0.01)
  await p.waitForTimeout(440)
  await p.screenshot({ path: 'review/bus-bay.jpg', quality: 94 })
  await p.evaluate(() => qa.angle({ x: 56.15, z: -8.83, yaw: 2.185, pitch: 0.033 }))
  await p.waitForTimeout(430)
  await p.screenshot({ path: 'review/bus-front.jpg', quality: 94 })
  await p.evaluate(() => qa.angle({ x: 53.51, z: -4.993, yaw: 1.15, pitch: 0.043 }))
  await p.waitForTimeout(480)
  await p.screenshot({ path: 'review/bus-close.jpg', quality: 94 })
  await p.evaluate(() => qa.angle({ x: 57.5, z: -12, yaw: 2.32, pitch: 0.077 }))
  await p.waitForTimeout(400)
  await p.screenshot({ path: 'review/bus-stop.jpg', quality: 94 })
  await p.evaluate(() => qa.angle({ x: 56.8, z: -5, yaw: 1.76, pitch: 0.103 }))
  await p.waitForTimeout(400)
  await p.screenshot({ path: 'review/bus-detail.jpg', quality: 94 })
  console.log('Bus stop', halt)
  assert.deepEqual(errors, [])
  console.log('Stopped, paused and restarted', before.clock, before.x, after)
} finally {
  await browser.close()
}
