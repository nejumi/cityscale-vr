import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
const locale = process.env.TEST_LOCALE || 'ja-JP',
  lang = locale.slice(0, 2)
try {
  const p = await browser.newPage({ locale, viewport: { width: 1424, height: 866 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') {
      console.log(e.text().slice(-900))
      errors.push(e.text())
    }
  })
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 3)
  await p.evaluate(() => {
    qa.pause(0)
    qa.enter('hall')
    document.querySelector('#ui').hidden = true
  })
  async function snap(label, pose) {
    if (pose) await p.evaluate((a) => qa.angle(a), pose)
    await p.waitForTimeout(345)
    await p.screenshot({ path: 'review/' + lang + '-detail-' + label + '.jpg', quality: 94 })
    console.log(label, await p.evaluate(() => [qa.state().draw, qa.state().tris, qa.pedestrians().close]))
  }
  const walkers = await p.evaluate(() => qa.pedestrians().walkers)
  if (!process.argv.includes('--wheel')) {
    for (const [index, d, a] of [
      [0, 1.83, 0.33],
      [1, 1.93, -0.44],
      [2, 2.45, -0.54],
      [3, 2.75, 2.63],
      [5, 1.32, 0.34],
      [8, 2.92, -0.51],
      [10, 3.64, 0.23],
      [13, 2.1, 0.22]
    ]) {
      const w = walkers[index],
        yaw = w.yaw + a
      await snap('walk' + index, {
        x: w.x + d * Math.sin(yaw),
        z: w.z + d * Math.cos(yaw),
        yaw,
        pitch: -0.49 / d
      })
      assert(await p.evaluate(() => qa.pedestrians().close > 0))
    }
  }
  if (!process.argv.includes('--people')) {
    await snap('wheel', { x: 260, z: 22, yaw: 1.214, pitch: 0.402 })
    await snap('gate', { x: 182, z: 4.72, yaw: -1.197, pitch: 0.124 })
    await snap('hang', { x: 193.26, z: -4.88, yaw: -2.565, pitch: 0.218 })
    await snap('rise', { x: 175, z: -8.6, yaw: -1.99, pitch: 0.74 })
    await p.evaluate(() => {
      qa.c().stamps = { hall: 0, desk: 0, park: 0, bay: 0 }
      qa.action('wheel')
      qa.vehicle().clock = 47
      qa.vehicle().hold = true
    })
    await snap('panorama', { yaw: -0.18, pitch: -0.098 })
    await snap('bench', { yaw: 1.583, pitch: -0.412 })
    await snap('window', { yaw: 0.855, pitch: -0.16 })
    await snap('hub', { yaw: 3.18, pitch: -0.035 })
    await p.keyboard.press('t')
    await p.keyboard.press('t')
    await p.waitForFunction(() => qa.lights().night > 0.99)
    await snap('evening', { yaw: -0.18, pitch: -0.098 })
    await p.keyboard.press('f')
    await snap('lamps', { x: 260, z: 22, yaw: 1.214, pitch: 0.402 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
