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
  const locale = process.env.TEST_LOCALE || 'ja-JP',
    lang = locale.slice(0, 2)
  const p = await browser.newPage({ locale, viewport: { width: 1440, height: 890 } })
  p.setDefaultTimeout(6400)
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 300))
  })
  const id = (k) => '[data-do="' + k + '"]:visible'
  const click = (k) => p.locator(id(k)).first().click()
  const snap = async (n) => {
    await p.waitForTimeout(413)
    await p.screenshot({ path: 'review/' + lang + '-lesson-' + n + '.jpg', quality: 94 })
    assert(
      await p.evaluate(() => {
        const e = document.querySelector('aside')
        return e.scrollWidth <= e.clientWidth + 2
      })
    )
  }
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  const before = await p.evaluate(() => qa.c().name)
  await p.keyboard.press('u')
  await snap('shelf')
  for (const width of [992, 790, 390, 344]) {
    await p.setViewportSize({ width, height: 746 })
    await snap('shelf' + width)
  }
  await p.setViewportSize({ width: 1440, height: 890 })
  await click('start-block')
  await p.fill('#namefield', 'Little Bay')
  await p.click('#naming [type=submit]')
  assert.equal(await p.evaluate(() => qa.c().name), before)
  await click('yes')
  assert.equal(await p.evaluate(() => qa.c().name), 'Little Bay')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('shiomi-v1-backup')).name), before)
  await snap('block')
  const mark = async (x, z) => {
    await click('diary-next')
    await p.waitForTimeout(366)
    if (x === -7 && !z) await snap('site')
    const pt = await p.evaluate(([x, z]) => qa.projectLot(x, z), [x, z])
    await p.mouse.click(pt.x, pt.y)
    await p.waitForFunction(() => qa.state().tab === 'diary')
  }
  for (const [x, z] of [
    [-7, 0],
    [-12, -1],
    [-10, -1],
    [-11, 1],
    [-7, 1],
    [-7, -1]
  ])
    await mark(x, z)
  await snap('built')
  await click('diary-next')
  await click('diary-next')
  assert.equal(await p.evaluate(() => qa.c().course.won), 2)
  await snap('award')
  await p.locator('aside [data-do="seat"]').click()
  await snap('medal')
  const coin = await p.evaluate(() => qa.hallPoint(1.19, 1.221, -4.931))
  await p.mouse.move(coin.x, coin.y)
  await p.mouse.click(coin.x, coin.y)
  await p.waitForFunction(() => qa.state().tab === 'diary')
  await p.reload()
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  assert.equal(await p.evaluate(() => qa.c().course.won), 2)
  await p.click('#diary')
  await click('courses')
  await click('start-rush')
  await p.click('#naming [type=submit]')
  await click('yes')
  await snap('rush')
  await mark(0, 0)
  await click('diary-next')
  await p.waitForFunction(() => qa.state().tab === 'rail')
  for (let i = 0; i < 4; i++) await click('upN')
  await p.click('#diary')
  await snap('rushReady')
  for (let i = 0; i < 3; i++) await click('diary-next')
  assert.equal(await p.evaluate(() => qa.c().course.won), 3)
  await click('courses')
  await click('start-port')
  await p.click('#naming [type=submit]')
  await click('yes')
  assert(await p.evaluate(() => qa.c().freight.shipped >= 100))
  await snap('port')
  await click('diary-next')
  assert.equal(await p.evaluate(() => qa.vehicle().kind), 'crane')
  assert.deepEqual(errors, [])
  console.log(
    locale,
    'Changed name, preserved backup, built the first block, restored rail for three months and entered crane practice.'
  )
} finally {
  await browser.close()
}
