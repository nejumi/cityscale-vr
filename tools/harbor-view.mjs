import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const locale = process.env.TEST_LOCALE || 'ja-JP',
  lang = locale.slice(0, 2)
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({ viewport: { width: 1664, height: 968 }, locale })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 200))
  })
  const snap = async (name) => {
    await p.waitForTimeout(550)
    await p.screenshot({ path: 'review/' + lang + '-harbor-' + name + '.jpg', quality: 95 })
  }
  const click = (k) =>
    p
      .locator('aside [data-do="' + k + '"]')
      .first()
      .click({ timeout: 7800 })
  await p.goto(pathToFileURL(resolve('dist/Cityscale-VR.html')).href + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  await p.click('#save')
  const choose = p.waitForEvent('filechooser')
  await click('importCity')
  await (await choose).setFiles('review/Cityscale-Harbor-City.json')
  await p.waitForFunction(() => qa.state().tab === 'confirm')
  await click('yes')
  assert.deepEqual(
    await p.evaluate(() => [
      qa.s().pop,
      qa.c().freight.shipped,
      qa.c().festival.last.guests,
      qa.s().grid.stored
    ]),
    [6967, 216, 2489, 468]
  )
  assert(await p.evaluate(() => qa.rotors() > 0))
  const city = () => p.evaluate(() => [qa.c().money, qa.c().m, qa.c().festival.editions])
  const start = await city()
  await p.keyboard.press('h')
  for (const [name, x, z, dist, pitch, yaw] of [
    ['shore', -125, 46, 535, 0.436, 0.81],
    ['center', -172, -27, 345, 0.378, -1.176],
    ['downtown', -272, 24, 410, 0.465, -1.288],
    ['coast', -92, 51, 513, 0.44, 1.204],
    ['pier', 85, 74, 434, 0.435, 0.573]
  ]) {
    await p.evaluate((a) => qa.angle(a), { x, z, dist, pitch, yaw })
    await snap(name)
  }
  await p.keyboard.press('h')
  await p.keyboard.press('o')
  await click('port-game')
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'crane')
  await snap('crane')
  await p.keyboard.press('f')
  await p.keyboard.press('g')
  await click('fest-watch')
  await p.waitForFunction(() => qa.showClock()?.clock > 0)
  await p.evaluate(() => (qa.showClock().clock = qa.showClock().end - 5.6))
  await snap('show')
  await p.keyboard.press('f')
  assert.deepEqual(await city(), start)
  assert.deepEqual(errors, [])
  console.log(locale, 'Harbor city import, turbines, crane, fireworks replay and treasury passed.')
} finally {
  await browser.close()
}
