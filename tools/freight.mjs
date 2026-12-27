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
  const p = await browser.newPage({ locale, viewport: { width: 1580, height: 950 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 340))
  })
  p.setDefaultTimeout(8000)
  const click = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .click()
  const snap = async (k) => {
    await p.waitForTimeout(490)
    await p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-freight-' + k + '.jpg', quality: 94 })
    assert(
      await p.evaluate(() => {
        const el = document.querySelector('aside')
        return el.scrollWidth <= el.clientWidth + 1
      })
    )
  }
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  await p.keyboard.press('b')
  await click('rail')
  await click('freight')
  await snap('quote')
  assert.equal(await p.evaluate(() => qa.freightFile().q.spend), 2750)
  await click('port-trains-less')
  assert.equal(await p.evaluate(() => qa.freightFile().q.report.cargo.loads), 6)
  await click('port-trains-more')
  await click('port-compare')
  await snap('forecast')
  assert.equal(await p.evaluate(() => qa.freightFile().year.change), -814)
  await click('port-map')
  assert.equal(await p.evaluate(() => qa.state().layer), 9)
  await snap('overlay')
  const points = await p.evaluate(() => [
    qa.projectLot(-6, 0),
    qa.projectLot(6, 8),
    document.querySelector('aside').getBoundingClientRect().left
  ])
  for (const point of points.slice(0, 2))
    assert(
      point.x > 206 && point.x < points[2] - 22 && point.y > 104 && point.y < 810,
      JSON.stringify(points)
    )
  await click('port-confirm')
  assert.equal(await p.evaluate(() => qa.c().money), 9750)
  assert.equal(await p.evaluate(() => qa.c().freight.shipped), 0)
  await snap('online')
  await p.keyboard.press('z')
  assert.equal(await p.evaluate(() => qa.c().money), 12500)
  assert.equal(await p.evaluate(() => qa.c().freight), undefined)
  await click('port-confirm')
  await p.evaluate(() => {
    for (let i = 0; i < 12; i++) qa.tickMonth()
  })
  assert.equal(await p.evaluate(() => qa.c().freight.shipped), 95)
  await click('port-reserve-more')
  await click('port-trains-less')
  await click('port-confirm')
  assert.equal(await p.evaluate(() => qa.c().freight.trains), 1)
  assert.equal(await p.evaluate(() => qa.c().freight.reserve), 48)
  await p.keyboard.press('o')
  await p.keyboard.press('o')
  await p.evaluate(() => {
    qa.pick('del')
    qa.act({ x: 6, z: 4 })
    qa.pick('look')
  })
  await p.keyboard.press('o')
  await click('port-repair')
  assert.equal(await p.evaluate(() => qa.freightFile().q.spend), 40)
  await click('port-confirm')
  await p.evaluate(() => qa.tickMonth())
  assert(await p.evaluate(() => qa.s().cargo.loads > 0))
  for (const width of [1200, 800, 390, 340]) {
    await p.setViewportSize({ width, height: 800 })
    await snap('width' + width)
  }
  const shipped = await p.evaluate(() => qa.c().freight.shipped)
  await p.reload()
  await p.waitForFunction(() => window.qa)
  assert.equal(await p.evaluate(() => qa.c().freight.shipped), shipped)
  assert.deepEqual(errors, [])
  console.log(locale, 'Route, estimate, undo, build, cash, dispatch, repair and reload passed.', shipped)
} finally {
  await browser.close()
}
