import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({ locale: 'en-US', viewport: { width: 1280, height: 800 } })
  p.setDefaultTimeout(13000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  const snapshot = (n) => p.screenshot({ path: 'review/lang-' + n + '.jpg', quality: 92 })
  const click = (s) => p.locator(s).first().click()
  const toggle = () => click('#language')
  const locale = () => p.locator('html').getAttribute('lang')
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa)
  await p.evaluate(() => qa.pause(0))
  assert.equal(await locale(), 'en')
  assert.match(await p.title(), /Cityscale VR/)
  await p.keyboard.press('n')
  await p.fill('#namefield', 'Bayview')
  await click('#naming [type=submit]')
  const initial = await p.evaluate(() => JSON.stringify(qa.c()))
  for (let panel of ['city', 'budget', 'rail', 'layers', 'plan', 'save', 'help', 'ride', 'pin']) {
    await p.evaluate((panel) => qa.action(panel), panel)
    const txt = await p.locator('aside').innerText()
    assert(!/[ぁ-鿿]/.test(txt.replace('日本語', '')), txt)
    assert(!txt.includes('undefined'), txt)
    assert(txt.length > 10)
    const width = await p.locator('aside').evaluate((e) => e.scrollWidth - e.clientWidth)
    assert(width < 2, panel + ' overflow ' + width)
    if (['plan', 'save', 'rail'].includes(panel)) await snapshot(panel)
    await click('#close')
  }
  await p.keyboard.press('b')
  await toggle()
  assert.equal(await locale(), 'ja')
  assert((await p.locator('aside').innerText()).includes('月次予算'))
  await click('#close')
  await p.keyboard.press('v')
  await toggle()
  assert.equal(await locale(), 'en')
  assert((await p.locator('#spot').innerText()).includes('City Hall'))
  await p.keyboard.press('r')
  await click('[data-do="board0"]')
  assert((await p.locator('#spot').innerText()).includes('Bayview Central'))
  await toggle()
  assert((await p.locator('#spot').innerText()).includes('Bayview中央'))
  await p.keyboard.press('v')
  assert.equal(await p.evaluate(() => JSON.stringify(qa.c())), initial)
  await p.reload()
  await p.waitForFunction(() => window.qa)
  assert.equal(await locale(), 'ja')
  assert.equal(await p.locator('#name').textContent(), 'Bayview')
  await toggle()
  for (let width of [1440, 1141, 1091, 1024, 800, 390, 360]) {
    await p.setViewportSize({ width, height: width < 500 ? 760 : 800 })
    let rects = await p.evaluate(() =>
      ['#brand', '#stats', '#control', '#language', '#xr', '#tools', '#walk'].map((id) => {
        let { x, y, right, bottom } = document.querySelector(id).getBoundingClientRect()
        return { id, x, y, right, bottom }
      })
    )
    for (const rect of rects)
      if (rect.right > width + 1 || rect.x < 0)
        throw Error('Viewport ' + width + ' overflow ' + JSON.stringify(rect))
    if ([390, 1091, 1024].includes(width)) await snapshot(width)
  }
  assert.deepEqual(errors, [])
  console.log('Language toggles, localized panels, VR-ready file, save identity, train and viewports OK')
} finally {
  await browser.close()
}
