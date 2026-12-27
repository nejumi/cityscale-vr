import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { playCampaign } from './campaign.mjs'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const locale = process.env.TEST_LOCALE || 'ja-JP'
  const p = await browser.newPage({ locale, viewport: { width: 1440, height: 890 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 480))
  })
  const snap = async (name) => {
    await p.waitForTimeout(376)
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-fest-' + name + '.jpg', quality: 94 })
    const valid = await p.evaluate(() => {
      const a = document.querySelector('aside')
      return a.hidden || a.scrollWidth <= a.clientWidth + 2
    })
    assert(valid)
  }
  const click = (k) => p.locator('aside [data-do="fest-' + k + '"]').click()
  const start = async () => {
    await p.waitForFunction(() => window.qa?.state().frames > 2)
    await p.evaluate(() => qa.pause(0))
    await p.keyboard.press('g')
  }
  if (process.argv.includes('--regional'))
    await p.addInitScript((v) => {
      if (!localStorage.getItem('shiomi-v1-auto')) localStorage.setItem('shiomi-v1-auto', JSON.stringify(v))
    }, JSON.parse(playCampaign().output).city)
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  p.setDefaultTimeout(4900)
  await start()
  const regional = process.argv.includes('--regional')
  const type = regional ? 2 : 0
  await snap('proposal')
  for (const width of [740, 390, 324]) {
    await p.setViewportSize({ width, height: 740 })
    await snap('proposal' + width)
  }
  await p.setViewportSize({ width: 1440, height: 890 })
  await click(2)
  await snap('regional')
  await click('date')
  await snap('summer')
  if (!regional) {
    assert.equal(await p.locator('aside [data-do=fest-check]').count(), 0)
    await click(0)
    await click('date')
  }
  const before = await p.evaluate(() => qa.c().money)
  await click('check')
  await snap('confirm')
  await click('cancel')
  assert.equal(before, await p.evaluate(() => qa.c().money))
  await click('check')
  await click('approve')
  assert.equal(before - (regional ? 1298 : 186), await p.evaluate(() => qa.c().money))
  await snap('booked')
  await click('step')
  await p.reload()
  await start()
  assert.equal(await p.evaluate(() => qa.c().festival.booking.type), type)
  for (let n = 0; n < 14 && (await p.evaluate(() => !!qa.c().festival.booking)); n++) await click('step')
  await snap('earned')
  assert.equal(await p.evaluate(() => qa.c().festival.editions), 1)
  const final = await p.evaluate(() => [qa.c().money, qa.c().festival, qa.c().m])
  await click('watch')
  await p.waitForFunction(() => qa.showClock()?.clock > 0.35)
  await p.keyboard.press('Space')
  await p.keyboard.press('Space')
  assert.equal(await p.evaluate(() => qa.showClock().extra), 1)
  await p.evaluate(() => (qa.showClock().clock = 2.89))
  await snap('first')
  await p.evaluate(() => (qa.showClock().clock = qa.showClock().end - 0.26))
  await p.keyboard.press('Space')
  assert.equal(await p.evaluate(() => qa.showClock().extra), 2)
  await p.evaluate(() => (qa.showClock().clock = qa.showClock().end - 0.09))
  await p.waitForFunction(() => qa.showClock().over)
  await p.keyboard.press('Space')
  assert.equal(await p.evaluate(() => qa.showClock().extra), 0)
  await p.keyboard.press('f')
  assert.equal(await p.evaluate(() => qa.showClock()), null)
  await p.keyboard.press('t')
  await p.keyboard.press('t')
  await p.waitForFunction(() => qa.lights().night > 0.985)
  await p.keyboard.press('g')
  await click('watch')
  await p.evaluate(() => (qa.showClock().clock = qa.showClock().end - 5.77))
  await snap('finale')
  await p.keyboard.press('v')
  assert(!(await p.evaluate(() => qa.showClock() || qa.state().walk)))
  assert.equal(await p.evaluate(() => qa.lights().bridge), true)
  assert.equal(await p.evaluate(() => qa.lights().mode), 2)
  await p.click('#light')
  await p.waitForFunction(() => qa.lights().night < 0.001 && !qa.lights().bridge)
  assert.deepEqual(await p.evaluate(() => [qa.c().money, qa.c().festival, qa.c().m]), final)
  assert.deepEqual(errors, [])
  console.log(locale, await p.evaluate(() => qa.c().festival))
} finally {
  await browser.close()
}
