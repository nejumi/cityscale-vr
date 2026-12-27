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
    qa.angle({ x: 65.25, z: 19.6, yaw: -0.413, pitch: 0.083 })
    document.querySelector('#ui').hidden = true
  })
  await p.waitForFunction(() => qa.traffic().clock > 2.8)
  await p.keyboard.press('Space')
  const before = await p.evaluate(() => {
    const { clock, vehicles } = qa.traffic()
    const v = vehicles.find((v) => Math.abs(v.x - 69.68) < 0.01 && Math.abs(v.z - 11.54) < 0.01)
    return { clock, id: v?.id, speed: v?.speed, z: v?.z }
  })
  assert.equal(signalPhase(3, 0, false, before.clock), 2)
  assert.equal(before.speed, 0)
  assert(Math.abs(before.z - stopLine - 2.27 - 0.55) < 0.01)
  await p.screenshot({ path: 'review/stop.jpg', quality: 94 })
  await p.waitForTimeout(310)
  assert.equal(await p.evaluate(() => qa.traffic().clock), before.clock)
  await p.keyboard.press('Space')
  await p.waitForFunction(() => qa.traffic().clock > 6.15)
  await p.keyboard.press('Space')
  await p.screenshot({ path: 'review/go.jpg', quality: 94 })
  const after = await p.evaluate((id) => {
    const { clock, vehicles } = qa.traffic(),
      v = vehicles.find((v) => v.id === id)
    return { clock, speed: v.speed, z: v.z }
  }, before.id)
  assert.equal(signalPhase(3, 0, false, after.clock), 0)
  assert(after.speed > 2 && after.z < before.z - 2)
  assert.deepEqual(errors, [])
  console.log('Stopped, paused and restarted', before.clock, before.z, after)
} finally {
  await browser.close()
}
