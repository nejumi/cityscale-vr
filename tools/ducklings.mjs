import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { nests } from '../src/ducklings.js'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const locale = process.env.TEST_LOCALE || 'ja-JP'
  const p = await browser.newPage({ locale, viewport: { width: 1560, height: 910 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 300))
  })
  const snap = async (name) => {
    await p.waitForTimeout(415)
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-birds-' + name + '.jpg', quality: 94 })
  }
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  const start = async () => {
    await p.waitForFunction(() => window.qa?.state().frames > 2)
    await p.evaluate(() => {
      qa.pause(0)
      qa.action('tour-park')
    })
    await p.waitForTimeout(410)
  }
  await start()
  const lot = await p.evaluate(() => qa.nearbyPark())
  assert.equal(lot.t, 'park')
  const positions = nests(lot)
  const visit = async (i, x, z) => {
    const nest = positions[i]
    const ok = await p.evaluate(
      ({ nest, x, z }) => {
        const a = qa.nearbyPark()
        const valid = qa.teleport(a.x * 24 + x, a.z * 24 + z)
        qa.angle({
          yaw: Math.atan2(x - nest.x, z - nest.z),
          pitch: Math.atan2(nest.y + 0.245 - 1.62, Math.hypot(x - nest.x, z - nest.z))
        })
        return valid
      },
      { nest, x, z }
    )
    assert(ok)
    await p.waitForTimeout(475)
    await p.mouse.move(780, 455)
    await p.waitForFunction((i) => qa.modelTarget()?.i === i, i, { timeout: 3600 })
    await snap('pick' + i)
    await p.mouse.click(780, 455)
    await p.waitForFunction((i) => !!(qa.nearbyPark().ducks & (1 << i)), i, { timeout: 4000 })
    await p.mouse.click(780, 455)
    await snap('called' + i)
  }
  await p.evaluate(() => qa.teleport(24, 28.7))
  await p.waitForFunction(() => qa.c().stamps?.park === 0)
  await p.keyboard.press('e')
  await snap('hint')
  await visit(0, 0, 7.8)
  assert.equal(await p.evaluate(() => qa.nearbyPark().ducks), 1)
  await p.reload()
  await start()
  assert.equal(await p.evaluate(() => qa.nearbyPark().ducks), 1)
  await visit(1, -4.94, 7.1)
  await visit(2, 4.3, 1.4)
  assert.equal(await p.evaluate(() => qa.nearbyPark().ducks), 7)
  await p.evaluate(() => {
    qa.teleport(24, 28.1)
    qa.angle({ yaw: 0, pitch: -0.27 })
  })
  await snap('reunion')
  await p.reload()
  await start()
  assert.equal(await p.evaluate(() => qa.nearbyPark().ducks), 7)
  await p.evaluate(() => {
    qa.teleport(24, 27.7)
    qa.angle({ yaw: -0.15, pitch: -0.31 })
  })
  await snap('flock')
  assert(await p.evaluate(() => qa.teleport(48, 30)))
  assert.equal(await p.evaluate(() => qa.nearbyPark().ducks), undefined)
  assert.deepEqual(errors, [])
  console.log(
    locale,
    'Guided tour, hint, three picks, pause, duplicate call, local progress and restore in a second park passed.'
  )
} finally {
  await browser.close()
}
