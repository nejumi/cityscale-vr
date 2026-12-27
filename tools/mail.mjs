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
try {
  const locale = process.env.TEST_LOCALE || 'en-US'
  const p = await browser.newPage({ locale, viewport: { width: 1440, height: 900 } })
  const errors = []
  p.setDefaultTimeout(8400)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.log(e.text().slice(0, 200))
    }
  })
  const snap = async (name) => {
    await p.waitForTimeout(440)
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-mail-' + name + '.jpg', quality: 92 })
    const status = await p.evaluate(() => [
      qa.state().tab,
      qa.state().tool,
      qa.c().money,
      qa.c().request?.type,
      qa.c().letters?.length
    ])
    console.log(name, ...status)
    const pane = p.locator('aside')
    if (await pane.isVisible()) {
      const text = await pane.innerText()
      assert(!/undefined|NaN/.test(text))
      if ((await p.locator('html').getAttribute('lang')) === 'en') assert(!/[ぁ-鿿]/.test(text))
      assert(await pane.evaluate((e) => e.scrollWidth - e.clientWidth < 2))
    }
  }
  const click = (s) => p.locator(s).first().click()
  const go = (k) => click('[data-do="' + k + '"]')
  const boot = async () => {
    await p.waitForFunction(() => window.qa)
    await p.evaluate(() => qa.pause(0))
  }
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await boot()
  await p.keyboard.press('m')
  await snap('home')
  assert.equal(await p.locator('.paper').count(), 4)
  await click('[data-do^="accept-park"]')
  await snap('active')
  assert.equal(await p.evaluate(() => qa.state().tool), 'park')
  const initial = await p.evaluate(() => qa.c().money)
  await click('.proposal')
  await snap('preview')
  assert.equal(await p.evaluate(() => qa.c().money), initial)
  await click('#language')
  await snap('switch')
  await go('authorize')
  await snap('ready')
  assert.equal(await p.evaluate(() => qa.c().money), initial - 200)
  await p.keyboard.press('z')
  assert.equal(await p.evaluate(() => qa.c().money), initial)
  assert.equal(await p.evaluate(() => qa.c().request.type), 'park')
  await snap('undo')
  await click('.proposal')
  await go('authorize')
  await go('deliver')
  await snap('thanks')
  assert.equal(await p.evaluate(() => qa.state().walk), true)
  assert.equal(await p.evaluate(() => qa.c().letters.length), 1)
  await p.reload()
  await boot()
  assert.equal(await p.evaluate(() => qa.c().letters.length), 1)
  assert.equal(await p.evaluate(() => qa.c().request), undefined)
  await click('#mail')
  await click('[data-do^=accept-school]')
  await p.reload()
  await boot()
  assert.equal(await p.evaluate(() => qa.c().request.type), 'school')
  await click('#mail')
  await go('revoke')
  await snap('returned')
  assert.equal(await p.evaluate(() => qa.c().money), initial - 200)
  await p.setViewportSize({ width: 390, height: 762 })
  await snap('mobile')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
