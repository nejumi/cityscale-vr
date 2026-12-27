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
  const { playCharter } = await import('./charter.mjs')
  const city = JSON.parse(playCharter().pending).city
  await p.addInitScript((c) => {
    if (!localStorage.getItem('shiomi-v1-auto')) localStorage.setItem('shiomi-v1-auto', JSON.stringify(c))
  }, city)
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  const snap = async (name, hide = false) => {
    await p.waitForTimeout(450)
    await p.evaluate((v) => (document.querySelector('#ui').hidden = v), hide)
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-gold-' + name + '.jpg', quality: 95 })
    await p.evaluate(() => (document.querySelector('#ui').hidden = false))
  }
  await p.click('#goal')
  await snap('aim')
  for (let i = 1; i <= 12; i++) {
    await click('svc-next')
    assert.equal(await p.evaluate(() => qa.c().charter.run), i)
  }
  await snap('success')
  await click('svc-hall')
  await snap('crest', true)
  await p.evaluate(() => qa.enter('lobby'))
  await snap('lobby', true)
  const pos = await p.evaluate(() => qa.hallPoint(0.08, 2.85, -0.403))
  await p.mouse.move(pos.x, pos.y)
  await p.waitForTimeout(500)
  assert.equal(await p.evaluate(() => qa.modelTarget()?.action), 'charter')
  await p.mouse.click(pos.x, pos.y)
  await p.waitForFunction(() => qa.state().tab === 'services')
  assert(await p.evaluate(() => qa.campus().award))
  await p.reload()
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  assert.equal(await p.evaluate(() => qa.c().charter.won), 167)
  assert.deepEqual(errors, [])
  console.log(locale, 'The crest survived the reload. City Hall links to City for all.')
} finally {
  await browser.close()
}
