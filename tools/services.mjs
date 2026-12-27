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
  const grown = process.argv.includes('--grown')
  const snap = async (name) => {
    await p.waitForTimeout(372)
    await p.screenshot({
      path: 'review/' + locale.slice(0, 2) + '-service-' + (grown ? 'west-' : '') + name + '.jpg',
      quality: 92
    })
    assert(
      await p.evaluate(() => {
        const a = document.querySelector('aside')
        return a.hidden || a.scrollWidth <= a.clientWidth + 2
      })
    )
  }
  if (grown) {
    const { playCampaign } = await import('./campaign.mjs')
    await p.addInitScript((city) => {
      if (!localStorage.getItem('shiomi-v1-auto'))
        localStorage.setItem('shiomi-v1-auto', JSON.stringify(city))
    }, JSON.parse(playCampaign().output).city)
  }
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.keyboard.press('y')
  const money = () => p.evaluate(() => qa.c().money)
  const before = await money()
  const active = () => p.evaluate(() => qa.campus().type)
  assert.equal(await active(), 'school')
  await snap('enrollment')
  await click('svc-1')
  await snap('care')
  assert.equal(await active(), 'hospital')
  await click('svc-site0')
  await snap('proposal')
  for (const width of [698, 390, 331]) {
    await p.setViewportSize({ width, height: 774 })
    await snap('cost' + width)
  }
  await p.setViewportSize({ width: 1420, height: 860 })
  const review = async () =>
    await p.evaluate(() => {
      const { x, z, id, gain, price, kind } = qa.campus().quote
      return { x, z, id, gain, price, kind }
    })
  const q = await review()
  assert(q.gain > 0)
  await click('svc-back')
  assert.equal(await money(), before)
  await click('svc-site0')
  await click('svc-map')
  await snap('coverage')
  assert.equal(await p.evaluate(() => qa.state().layer), 11)
  const point = await p.evaluate(({ x, z }) => qa.projectLot(x, z), q)
  await p.mouse.click(point.x, point.y)
  await snap('proposed')
  assert.deepEqual(await review(), q)
  await click('svc-approve')
  await snap('done')
  assert.equal(await money(), before - q.price)
  await p.keyboard.press('z')
  assert.equal(await money(), before)
  await click('svc-site0')
  await click('svc-approve')
  await click('svc-2')
  await snap('award')
  await click('svc-next')
  assert.equal(await p.evaluate(() => qa.c().m), grown ? 156 : 1)
  const balance = await money()
  await p.reload()
  await p.waitForFunction(() => window.qa?.state().frames > 1)
  await p.keyboard.press('y')
  assert.equal(await money(), balance)
  const a = await p.evaluate((id) => qa.c().map[id], q.id)
  assert.equal(a.t, 'hospital')
  assert.equal(!!a.wing, grown)
  assert.deepEqual(errors, [])
  console.log(locale, q)
} finally {
  await browser.close()
}
