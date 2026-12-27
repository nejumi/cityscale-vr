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
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-rail-' + name + '.jpg', quality: 92 })
    const status = await p.evaluate(() => [
      qa.state().tab,
      qa.state().tool,
      qa.c().money,
      qa.vehicle()?.step,
      qa.state().place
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

  await p.evaluate(() => qa.action('rail'))
  const focus = async () =>
    p
      .locator('aside .sectionFlow')
      .first()
      .evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await focus()
  await snap('morning')
  assert.equal(await p.evaluate(() => qa.s().denied), 25)
  await go('upN')
  await go('upN')
  await focus()
  await snap('relief')
  assert.equal(await p.evaluate(() => qa.s().denied), 0)
  await go('dnN')
  await go('dnN')
  await go('layer7')
  await snap('network')
  assert(await p.locator('#legend').isVisible())
  await go('layer0')
  await p.evaluate(() => {
    qa.pick('rail')
    qa.act({ x: 0, z: 3 })
    qa.pick('look')
  })
  assert.equal(await p.evaluate(() => qa.s().tracks.length), 3)
  await p.keyboard.press('r')
  await go('planTrip')
  await snap('from')
  await go('stop-0')
  await snap('to')
  await p.setViewportSize({ width: 360, height: 748 })
  await snap('narrow')
  await p.setViewportSize({ width: 1440, height: 900 })
  const arrive = async () => {
    await p.evaluate(() => {
      let v = qa.vehicle()
      v.clock = v.travel - 0.1
    })
    await p.waitForFunction(() => qa.vehicle()?.arrived && qa.vehicle().door > 0.99)
  }
  await go('stop-2')
  await arrive()
  await snap('dwell')
  await p.waitForFunction(() => qa.vehicle()?.step === 1)
  assert.equal(await p.evaluate(() => qa.state().ride), 1)
  await arrive()
  await snap('terminal')
  await p.keyboard.press('f')
  assert(!(await p.evaluate(() => qa.vehicle())))
  await p.keyboard.press('r')
  await go('planTrip')
  await go('stop-0')
  await go('stop-3')
  await arrive()
  assert.equal(await p.evaluate(() => qa.vehicle()?.change), true)
  await snap('interchange')
  await p.keyboard.press('k')
  assert.equal(await p.evaluate(() => qa.vehicle()?.y), 14.62)
  await snap('depart')
  await p.evaluate(() => (qa.vehicle().clock = 1))
  await p.keyboard.press('f')
  await p.evaluate(() => (qa.vehicle().clock = 99))
  await p.waitForFunction(() => !qa.vehicle())
  assert(Math.abs((await p.evaluate(() => qa.foot().z)) - 72) < 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
