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
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-plan-' + name + '.jpg', quality: 92 })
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

  const drag = async (a, b) => {
    const from = await p.evaluate(([x, z]) => qa.projectLot(x, z), a)
    const to = await p.evaluate(([x, z]) => qa.projectLot(x, z), b)
    console.log({ from, to })
    await p.mouse.move(from.x, from.y)
    await p.mouse.down()
    await p.mouse.move(to.x, to.y, { steps: 11 })
    await p.mouse.up()
    await p.waitForFunction(() => !!qa.bid())
    const card = p.locator('#bid')
    assert(await card.isVisible())
    assert(!/undefined|NaN/.test(await card.textContent()))
    if ((await p.locator('html').getAttribute('lang')) === 'en')
      assert(!/[ぁ-鿿]/.test(await card.textContent()))
    return await p.evaluate(() => qa.bid())
  }
  const home = async () => {
    await p.evaluate(() => qa.angle({ x: -375, z: 61, dist: 336, pitch: 0.94, yaw: -0.12 }))
    await p.waitForTimeout(570)
  }
  const snapshot = async () => await p.evaluate(() => JSON.stringify(qa.c()))
  const original = await snapshot()
  await home()
  await click('[data-tool="r"]')
  let draft = await drag([-20, 1], [-12, 6])
  assert.equal(draft.zones, 36)
  assert.equal(await snapshot(), original)
  await snap('grid')
  await go('bid-none')
  await snap('bare')
  assert.equal(await p.evaluate(() => qa.bid().isolated), 45)
  await go('bid-x')
  await snap('aligned')
  await click('#language')
  await snap('switch')
  await click('#language')
  await go('bid-auto')
  assert.equal(await snapshot(), original)
  await go('bid-apply')
  await snap('built')
  assert.equal(await p.evaluate(() => qa.c().money), 8360)
  assert.equal(await p.evaluate(() => qa.s().bad), 0)
  await p.keyboard.press('z')
  assert.equal(await snapshot(), original)
  await click('[data-tool="road"]')
  await drag([-20, 0], [-13, 6])
  await snap('road')
  await p.keyboard.press('Escape')
  assert.equal(await snapshot(), original)
  assert(!(await p.locator('#bid').isVisible()))
  await drag([-20, 0], [-20, 6])
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(() => qa.c().money), 12500 - 240)
  await p.reload()
  await boot()
  assert.equal(await p.evaluate(() => qa.c().money), 12500 - 240)
  assert.equal(await p.evaluate(() => qa.c().map['-20,6'].t), 'road')
  await p.evaluate(() => qa.angle({ x: 0, z: 47, dist: 230, pitch: 1.24, yaw: 0 }))
  await click('[data-tool="road"]')
  await p.waitForTimeout(510)
  let protectedCity = await snapshot()
  await drag([1, 0], [1, 3])
  assert(await p.locator('[data-do="bid-apply"]').isDisabled())
  await snap('protected')
  await p.keyboard.press('Enter')
  assert.equal(await snapshot(), protectedCity)
  await go('bid-cancel')
  await click('[data-tool="i"]')
  await p.evaluate(() => qa.angle({ x: -484, z: 119, dist: 470, pitch: 1.05, yaw: 0 }))
  await p.waitForTimeout(530)
  await drag([-27, 1], [-15, 11])
  assert(await p.locator('[data-do="bid-apply"]').isDisabled())
  await snap('cost')
  await p.setViewportSize({ width: 360, height: 730 })
  await snap('mobile')
  assert(await p.locator('#bid').evaluate((e) => e.scrollWidth <= e.clientWidth))
  await go('bid-cancel')
  assert.equal(await snapshot(), protectedCity)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
