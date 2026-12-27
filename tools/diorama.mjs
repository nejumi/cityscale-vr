import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const locale = process.env.TEST_LOCALE || 'en-US'
  const p = await browser.newPage({ locale, viewport: { width: 1320, height: 810 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.stack))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 900))
  })
  p.setDefaultTimeout(6500)
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  await p.keyboard.press('v')
  const click = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .click()
  await click('miniature')
  await p.waitForTimeout(360)
  const target = await p.evaluate(() => qa.modelPoint(1, -1))
  assert(target)
  await p.mouse.move(target.x, target.y + 7)
  await p.waitForTimeout(436)
  const shot = async (tag) =>
    p.screenshot({ path: 'review/' + locale.slice(0, 2) + '-' + tag + '.jpg', quality: 93 })
  await shot('diorama-point')
  const m = await p.evaluate(() => qa.modelTarget())
  assert(m && m.x === 1 && m.z === -1)
  await p.mouse.click(target.x, target.y + 7)
  const after = await p.evaluate(() => qa.foot())
  assert(Math.abs(after.x - 24) < 12 && Math.abs(after.z + 24) < 12)
  await shot('diorama-arrival')
  await click('miniature')
  await p.mouse.move(528, 302)
  await p.mouse.down()
  await p.mouse.move(600, 314, { steps: 3 })
  await p.mouse.up()
  assert(await p.evaluate(() => Math.abs(qa.foot().x - 28.27) < 0.01))
  await click('seat')
  await p.waitForTimeout(500)
  await shot('mayor')
  const use = async (x, y, z, tab) => {
    const pt = await p.evaluate((xyz) => qa.hallPoint(...xyz), [x, y, z])
    await p.mouse.move(pt.x, pt.y)
    await p.waitForTimeout(220)
    assert.equal(await p.evaluate(() => qa.modelTarget()?.action), tab)
    await p.mouse.click(pt.x, pt.y)
    await p.waitForFunction((tab) => qa.state().tab === tab, tab)
    await p.click('#close')
  }
  await use(0.39, 1.41, -4.982, 'plan')
  await use(-2.2, 2.79, -0.95, 'album')
  await use(4.1, 2.53, -0.87, 'rail')
  await p.evaluate(() => qa.enter('lobby'))
  await p.waitForTimeout(400)
  await use(0.36, 1.36, 1.96, 'letters')
  await click('seat')
  await p.keyboard.press('e')
  assert(await p.evaluate(() => qa.state().tab === 'plan'))
  assert.deepEqual(errors, [])
  console.log(locale, 'Walk, model selection, site, drag, office and policy preview passed.')
} finally {
  await browser.close()
}
