import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
let browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
let p = await browser.newPage({
    locale: process.env.TEST_LOCALE || 'ja-JP',
    viewport: { width: 1400, height: 870 }
  }),
  errors = []
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 300))
})
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(7000)
const snapshot = async (name) => p.screenshot({ path: 'review/' + name + '.jpg', quality: 94 })
const press = (k) => p.keyboard.press(k),
  click = (s) => p.locator(s).first().click(),
  act = (s) => click('[data-do="' + s + '"]')
try {
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa)
  await press('Space')
  await click('#walk')
  let step = async (k, until) => {
    await p.keyboard.down(k)
    await p.waitForFunction(until)
    await p.keyboard.up(k)
  }
  await p.keyboard.down('Shift')
  await step('w', () => qa.foot().z < 52.25)
  await snapshot('lobbytest')
  console.log(await p.evaluate(() => qa.state().place))
  await step('a', () => qa.foot().x < 18.7)
  await step('w', () => qa.foot().z < 45.8)
  await p.keyboard.up('Shift')
  console.log('office', await p.evaluate(() => [qa.foot(), qa.state()]))
  assert(await p.evaluate(() => qa.state().desk))
  await press('e')
  await act('up0')
  await act('dnF')
  assert.deepEqual(await p.evaluate(() => qa.c().tax), [9, 10, 10])
  await snapshot('sign')
  await act('approve')
  assert.deepEqual(await p.evaluate(() => qa.c().tax), [10, 10, 10])
  await click('#close')
  await act('pin')
  await act('mark')
  await act('shops')
  await act('pin')
  await act('visit0')
  assert(await p.evaluate(() => qa.state().desk))
  await act('leave')
  await click('[data-tool="r"]')
  await p.evaluate(() => qa.act({ x: 4, z: 4 }))
  assert(await p.evaluate(() => qa.c().map['4,4'].l === 0))
  await p.evaluate(() => qa.tickMonth())
  assert(await p.evaluate(() => qa.c().map['4,4'].l === 1))
  await p.evaluate(() => qa.tickMonth())
  await press('Escape')
  await click('#save')
  await act('record1')
  await act('empty')
  await p.fill('#namefield', '朝凪市')
  await click('#naming [type=submit]')
  await act('yes')
  assert.equal(await p.evaluate(() => qa.c().name), '朝凪市')
  assert(await p.evaluate(() => qa.s().pop === 0))
  await click('#save')
  await act('load1')
  await act('yes')
  await p.reload()
  await p.waitForFunction(() => window.qa)
  assert(await p.evaluate(() => qa.c().tax[0] === 10 && qa.c().map['4,4'].l === 1))
  console.log('desktop OK')
  for (let w of [1440, 1280, 1024, 800, 390]) {
    await p.setViewportSize({ width: w, height: w < 500 ? 810 : 760 })
    const metric = await p.evaluate(() => {
      let t = document.querySelector('#tools')
      return [t.clientWidth, t.scrollWidth, document.querySelector('#walk').getBoundingClientRect().right]
    })
    console.log('viewport', w, metric)
    if (w === 1024 || w === 390) await snapshot('width' + w)
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(e.message, errors, await p.evaluate(() => [qa.foot(), qa.state()]))
  await snapshot('fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
