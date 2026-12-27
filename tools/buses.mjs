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
  await p.locator('#finance').click()
  await snap('new-budget')
  await click('buses')
  const freq = () => p.evaluate(() => qa.c().busFreq)
  const users = () => p.evaluate(() => qa.s().byBus)
  const start = await users()
  assert.equal(await freq(), 3)
  await click('upB')
  assert.equal(await freq(), 4)
  assert((await users()) > start)
  await snap('bus-desk')
  await click('plan')
  await click('upB')
  assert.equal(await freq(), 4)
  await snap('bus-forecast')
  await click('cancel')
  assert.equal(await freq(), 4)
  await p.locator('#finance').click()
  await click('plan')
  await click('dnB')
  await click('approve')
  assert.equal(await freq(), 3)
  assert.equal(await users(), start)
  await click('buses')
  await click('layer8')
  assert.equal(await p.evaluate(() => qa.state().layer), 8)
  await snap('bus-network')
  await p.locator('#finance').click()
  await click('buses')
  for (const width of [1440, 1070, 876, 390]) {
    await p.setViewportSize({ width, height: 800 })
    const clear = await p.evaluate(() => {
      const legend = document.querySelector('#legend').getBoundingClientRect()
      const desk = document.querySelector('aside').getBoundingClientRect()
      return (
        !legend.width ||
        (legend.right < desk.left &&
          legend.left > document.querySelector('#goal').getBoundingClientRect().right)
      )
    })
    assert(clear, 'Layer key conflicts at ' + width)
  }
  await p.setViewportSize({ width: 1420, height: 860 })
  await p.locator('#close').click()
  await click('layer0')
  await p.evaluate(() => qa.action('letters'))
  await p.locator('[data-do^="accept-bus"]').click()
  await p.locator('[data-do^="preview-"]').first().click()
  await snap('bus-project')
  const from = await p.evaluate(() => qa.s().busRuns)
  await click('authorize')
  const to = await p.evaluate(() => qa.s().busRuns)
  assert.equal(await p.evaluate(() => qa.s().busLines.length), 2)
  await p.evaluate(() => {
    qa.action('buses')
  })
  await snap('bus-two')
  await click('upB')
  await p.reload()
  await p.waitForFunction(() => window.qa)
  assert.equal(await freq(), 4)
  assert.deepEqual(errors, [])
  console.log('Bus desk, network, break-even and letter site', locale, from, to)
} finally {
  await browser.close()
}
