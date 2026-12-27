import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
mkdirSync('review', { recursive: true })
try {
  for (const locale of ['ja-JP', 'en-US']) {
    const page = await browser.newPage({ viewport: { width: 1410, height: 920 }, locale })
    const errors = [],
      outside = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (req) => {
      if (req.url().startsWith('http')) outside.push(req.url())
    })
    const base = pathToFileURL(resolve('dist/Cityscale-VR-Start.html')).href
    await page.goto(base)
    const lang = locale.slice(0, 2)
    assert.equal(await page.locator('html').getAttribute('lang'), lang)
    await page.screenshot({ path: 'review/' + lang + '-start.jpg', fullPage: true, quality: 92 })
    for (const width of [1440, 992, 824, 743, 651, 375, 320]) {
      await page.setViewportSize({ width, height: 830 })
      for (const i of [0, 1, 2, 3, 4]) {
        await page.locator('#routes button').nth(i).click()
        assert.equal(await page.locator('#routes button[aria-pressed=true]').count(), 1)
        assert.equal(await page.locator('#count').textContent(), '0' + (i + 1) + ' / 05')
        await page.evaluate(() => document.getElementById('photo').decode())
        assert(
          await page.evaluate(() => {
            const box = (id) => document.querySelector(id).getBoundingClientRect()
            const arrows = box('.paging'),
              btn = box('.secondary'),
              head = box('h1')
            return (
              document.documentElement.scrollWidth <= innerWidth &&
              (arrows.top >= btn.bottom ||
                arrows.right <= btn.left ||
                arrows.left >= btn.right ||
                arrows.bottom <= head.top)
            )
          }),
          lang + ' overflow at ' + width + ' #' + i
        )
      }
      if (width === 375)
        await page.screenshot({ path: 'review/' + lang + '-start-small.jpg', fullPage: true, quality: 92 })
    }
    await page.click('#next')
    assert.equal(await page.locator('#count').textContent(), '01 / 05')
    await page.click('#prev')
    assert.equal(await page.locator('#count').textContent(), '05 / 05')
    await page.click('#language')
    assert.notEqual(await page.locator('html').getAttribute('lang'), lang)
    assert.deepEqual(outside, [])
    await page.setViewportSize({ width: 1280, height: 790 })
    await page.click(lang === 'en' ? '.secondary' : '.cta')
    if (lang === 'en') await page.locator('#code').waitFor({ state: 'attached' })
    else await page.locator('#walk').waitFor()
    assert.deepEqual(errors, [])
    await page.close()
    console.log(locale, 'All 5 photos at 7 widths, controls, language change and local launch OK')
  }
} finally {
  await browser.close()
}
