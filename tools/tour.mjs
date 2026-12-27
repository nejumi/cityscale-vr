import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const locale = process.env.TEST_LOCALE || 'ja-JP'
  const lang = locale.slice(0, 2)
  const p = await browser.newPage({ locale, viewport: { width: 1440, height: 900 } }),
    errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.log(e.text().slice(0, 400))
    }
  })
  const tick = () =>
    p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    )
  const click = (id) =>
    p
      .locator('[data-do="' + id + '"]')
      .first()
      .click()
  const snap = async (id) => {
    await tick()
    await p.screenshot({ path: 'review/' + lang + '-tour-' + id + '.jpg', quality: 92 })
    console.log(id, await p.evaluate(() => [qa.state().draw, qa.state().tris, qa.state().place]))
  }
  const start = async (id) => {
    if (await p.evaluate(() => qa.state().tab !== 'album')) await click('album')
    await click('tour-' + id)
    await p.waitForFunction((id) => qa.trail()?.id === id, id)
  }
  const earned = (id) =>
    p.waitForFunction((id) => Number.isInteger(qa.c().stamps?.[id]), id, { timeout: 44000 })
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa)
  await p.evaluate(() => qa.pause(0))
  await snap('sky')
  await p.keyboard.press('p')
  assert.equal(await p.locator('.seal').count(), 6)
  await snap('album')
  for (const id of ['hall', 'desk', 'park', 'bay']) {
    await start(id)
    await snap(id)
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await earned(id)
    await p.keyboard.up('w')
    await p.keyboard.up('Shift')
    await snap(id + '-earned')
  }
  await click('album')
  await snap('ticket')
  assert.equal(await p.locator('[data-do="cruise"]').count(), 0)
  await p.evaluate(() => qa.action('cruise'))
  assert.equal(await p.evaluate(() => qa.vehicle()), null)
  await click('wheel')
  assert.equal(await p.evaluate(() => qa.vehicle().kind), 'wheel')
  await snap('boarding')
  await p.evaluate(() => (qa.vehicle().clock = 20))
  await snap('rising')
  await p.evaluate(() => (qa.vehicle().clock = 53))
  await click('hold')
  await tick()
  await snap('wheel')
  const held = await p.evaluate(() => qa.vehicle().clock)
  await p.keyboard.press('t')
  await p.waitForTimeout(950)
  await snap('wheel-gold')
  assert.equal(await p.evaluate(() => qa.vehicle().clock), held)
  await click('hold')
  await p.waitForFunction((t) => qa.vehicle().clock > t, held)
  await p.keyboard.press('f')
  assert.equal(await p.evaluate(() => qa.vehicle()), null)
  await start('car')
  await p.keyboard.down('w')
  await earned('car')
  await p.keyboard.up('w')
  await snap('car')
  await start('rail')
  await snap('rail')
  await p.evaluate(() => (qa.vehicle().clock = qa.vehicle().travel - 0.5))
  await earned('rail')
  await p.keyboard.press('f')
  await click('album')
  await snap('all')
  await click('cruise')
  assert.equal(await p.evaluate(() => qa.vehicle().kind), 'boat')
  await p.evaluate(() => (qa.vehicle().clock = 48))
  await click('hold')
  const time = await p.evaluate(() => qa.vehicle().clock)
  await snap('lighthouse')
  assert.equal(await p.evaluate(() => qa.vehicle().clock), time)
  await click('hold')
  await p.evaluate(() => (qa.vehicle().clock = 159.95))
  await p.waitForFunction(() => qa.vehicle().arrived)
  await p.keyboard.press('f')
  assert.equal(await p.evaluate(() => qa.vehicle()), null)
  assert.equal(await p.evaluate(() => qa.foot().x), 218)
  await p.reload()
  await p.waitForFunction(() => window.qa)
  await click('album')
  assert.equal(await p.locator('.inked').count(), 6)
  await click('language')
  await snap('all-switch')
  for (const width of [1024, 390, 360]) {
    await p.setViewportSize({ width, height: 760 })
    assert(await p.locator('aside').evaluate((e) => e.scrollWidth - e.clientWidth < 2))
    await snap(width)
  }
  assert.deepEqual(errors, [])
  console.log('All six stamps earned and saved. Wheel and bilingual UI OK.')
} finally {
  await browser.close()
}
