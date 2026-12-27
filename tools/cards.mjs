import sharp from 'sharp'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const locale = process.env.TEST_LOCALE || 'ja-JP'
const lang = locale.slice(0, 2)
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
const size = { width: 1536, height: 900 }
const p = await browser.newPage({ locale, viewport: size })
const errors = []
p.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
p.on('console', (e) => {
  if (e.type() === 'error') {
    console.log(e.text().slice(-480))
    errors.push(e.text())
  }
})
const ready = () => p.waitForFunction(() => window.qa?.state().frames > 2)
const photo = async (n) => {
  await p.keyboard.press('0')
  await p.waitForFunction(
    (n) => qa.cardState().count === n && !qa.cardState().busy && !qa.cardState().failed,
    n
  )
  await p.waitForSelector('aside img.postcard')
  return p.evaluate(() => qa.cardState().url)
}
const click = (k) => p.locator('aside [data-do="' + k + '"]').click()
try {
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await ready()
  await p.evaluate(() => {
    qa.pause(0)
    qa.angle({ dist: 283, x: 24, z: -1, pitch: 0.443, yaw: -0.537 })
  })
  const first = await photo(1)
  const [download] = await Promise.all([p.waitForEvent('download'), click('cardSave')])
  const file = 'review/' + lang + '-postcard.jpg'
  await download.saveAs(file)
  const card = sharp(file)
  const { width, height } = await card.metadata()
  assert.deepEqual([width, height], [1440, 960])
  const { channels } = await card.extract({ left: 36, top: 36, width: 1368, height: 720 }).stats()
  assert(channels[0].stdev > 24)
  await p.keyboard.press('t')
  await p.waitForTimeout(1240)
  const second = await photo(2)
  assert.notEqual(first, second)
  await p.keyboard.press('r')
  await click('board0')
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'rail')
  await p.evaluate(() => {
    qa.vehicle().clock = qa.vehicle().travel * 0.41
    qa.angle({ yaw: -1.07, pitch: 0.032 })
  })
  await p.waitForTimeout(380)
  await photo(3)
  const [train] = await Promise.all([p.waitForEvent('download'), click('cardSave')])
  await train.saveAs('review/' + lang + '-railcard.jpg')
  await p.waitForTimeout(800)
  await p.screenshot({ path: 'review/' + lang + '-cards.jpg', quality: 93 })
  await click('cardNext')
  await p.waitForFunction(() => qa.cardState().index === 1 && qa.cardState().image)
  assert.equal(
    await p.evaluate(
      () => qa.cardState().url === JSON.parse(sessionStorage.getItem('cityscale.postcards.1'))[1]
    ),
    true
  )
  await photo(3)
  await p.waitForFunction((old) => qa.cardState().url !== old && !qa.cardState().busy, second)
  const latest = await p.evaluate(() => qa.cardState().url)
  await p.reload()
  await ready()
  await p.evaluate(() => qa.action('cards'))
  await p.waitForSelector('aside img.postcard')
  assert.equal(await p.evaluate((latest) => qa.cardState().url === latest, latest), true)
  assert.equal(
    await p.evaluate(
      (first) => JSON.parse(sessionStorage.getItem('cityscale.postcards.1')).includes(first),
      first
    ),
    false
  )
  await click('cardNext')
  await p.waitForFunction(() => qa.cardState().image && qa.cardState().index === 1)
  await click('frameCard')
  await p.waitForFunction(() => qa.exhibit() && qa.state().walk)
  await p.keyboard.press('h')
  await p.waitForTimeout(550)
  await p.screenshot({ path: 'review/' + lang + '-gallery.jpg', quality: 94 })
  await p.keyboard.press('v')
  await p.waitForFunction(() => !qa.exhibit() && !qa.state().walk)
  assert.deepEqual(errors, [])
  console.log(lang, 'City postcards, JPEG download, 3-photo limit, navigation and reload passed.')
} finally {
  await browser.close()
}
