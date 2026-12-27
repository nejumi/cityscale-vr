import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { shift } from './lift-shift.mjs'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const locale = process.env.TEST_LOCALE || 'ja-JP'
  const p = await browser.newPage({ locale, viewport: { width: 1580, height: 950 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 380))
  })
  p.setDefaultTimeout(8500)
  const click = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .click()
  const snap = async (k) => {
    await p.waitForTimeout(360)
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-lift-' + k + '.jpg', quality: 93 })
  }
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  await p.keyboard.press('o')
  await click('port-confirm')
  await click('port-visit')
  assert(await p.evaluate(() => qa.state().walk))
  assert(await p.evaluate(() => qa.teleport(157.7, 194)))
  assert(!(await p.evaluate(() => qa.teleport(203, 226))))
  await p.keyboard.press('o')
  assert.equal(await p.locator('[data-do="port-game"]').count(), 0)
  await p.evaluate(() => {
    for (let i = 0; i < 13; i++) qa.tickMonth()
  })
  await click('port-game')
  await shift(p, {
    snap,
    hook: () => p.keyboard.press('Space'),
    left: () => p.keyboard.press('ArrowLeft'),
    right: () => click('crane-right'),
    exit: () => p.keyboard.press('f')
  })
  await p.keyboard.press('e')
  assert.equal(await p.evaluate(() => qa.vehicle().kind), 'crane')
  await p.keyboard.press('f')
  await p.reload()
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  assert.equal(await p.evaluate(() => qa.c().freight.shifts), 1)
  assert.deepEqual(errors, [])
  console.log(locale, 'Persisted training shifts after reload.')
} finally {
  await browser.close()
}
