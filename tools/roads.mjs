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
  const marker = () => p.evaluate(() => [qa.c().money, !!qa.c().map['0,0'].arterial, qa.s().delayMinutes])
  assert.deepEqual(await marker(), [12500, false, 18])
  await p.keyboard.press('j')
  await snap('road-rank')
  await click('road@0,1')
  assert.match(await p.locator('aside').innerText(), /\+4/)
  await snap('road-spill')
  await click('traffic')
  await click('road@0,0')
  await snap('road-quote')
  assert.deepEqual(await marker(), [12500, false, 18])
  await click('roadMap')
  assert.equal(await p.evaluate(() => qa.state().layer), 2)
  await snap('road-overlay')
  const pos = await p.evaluate(() => qa.projectLot(0, 0))
  await p.mouse.click(pos.x, pos.y)
  await click('road@0,0')
  await click('commitRoad')
  assert.deepEqual(await marker(), [12260, true, 9])
  await p.keyboard.press('z')
  assert.deepEqual(await marker(), [12500, false, 18])
  await click('road@0,0')
  await click('commitRoad')
  await p.reload()
  await p.waitForFunction(() => window.qa)
  await p.evaluate(() => qa.pause(0))
  assert.deepEqual(await marker(), [12260, true, 9])
  await p.keyboard.press('j')
  await click('filterRoads')
  await click('road@0,0')
  await p.setViewportSize({ width: 390, height: 814 })
  assert(await p.locator('aside').evaluate((e) => e.scrollWidth - e.clientWidth < 2))
  await snap('road-mobile')
  await click('commitRoad')
  assert.deepEqual(await marker(), [12260, false, 18])
  assert.deepEqual(errors, [])
  console.log(locale, 'Road quotes, map, road inspection, approval, undo, reload and restoration passed.')
} finally {
  await browser.close()
}
