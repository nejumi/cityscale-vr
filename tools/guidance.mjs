import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const locale = process.env.TEST_LOCALE || 'ja-JP'
  const p = await browser.newPage({ locale, viewport: { width: 1420, height: 860 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 340))
  })
  p.setDefaultTimeout(7500)
  const click = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .click()
  const snap = async (name) => {
    await p.waitForTimeout(330)
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-' + name + '.jpg', quality: 95 })
  }
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa)
  await p.evaluate(() => qa.pause(0))
  await p.keyboard.press('c')
  await p.keyboard.press('i')
  await snap('guidance-choices')
  await click('driveTo@waterfront')
  assert.equal(await p.evaluate(() => qa.vehicle().guide.goal.category), 'waterfront')
  await p.keyboard.down('w')
  await p.waitForFunction(() => qa.vehicle().distance > 5)
  await snap('guidance-dials')
  await p.keyboard.up('w')
  await p.waitForFunction(() => !qa.vehicle().speed)
  await p.keyboard.down('w')
  await p.waitForFunction(() => qa.vehicle().arrived, null, { timeout: 125000 })
  await p.keyboard.up('w')
  assert.equal(await p.evaluate(() => qa.c().m), 0)
  await snap('guidance-arrival')
  await p.keyboard.press('f')
  assert.equal(await p.evaluate(() => qa.vehicle()), null)
  assert(await p.evaluate(() => qa.foot().x > 116))
  await p.keyboard.press('v')
  await p.evaluate(() => {
    qa.pick('look')
    qa.act({ x: -2, z: -1 })
  })
  await click('guideToSite')
  assert.equal(await p.evaluate(() => qa.vehicle().guide.goal.category), 'school')
  await click('navigator')
  await click('manual')
  assert.equal(await p.evaluate(() => qa.vehicle()?.guide), undefined)
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'car')
  assert.deepEqual(errors, [])
  console.log(
    locale,
    'Throttle, coast, resume, bay arrival, disembark, inspection and manual steering passed.'
  )
} finally {
  await browser.close()
}
