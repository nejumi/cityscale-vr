// Use synthetic towns and two disposable browser profiles. All pairing numbers
// stay within the test, and the sender screenshots precede code entry.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import { create } from '../src/sim.js'
import { encodeCity } from '../src/save.js'
import { playCharter } from './charter.mjs'
mkdirSync('review', { recursive: true })
const locale = process.env.TEST_LOCALE || 'ja-JP'
const lang = locale.slice(0, 2)
const en = lang === 'en'
const home = process.argv[2] || 'http://127.0.0.1:5241/'
const file = 'file://' + resolve('dist/Cityscale-VR-Quest-Send.html')
const town = JSON.parse(playCharter().output).city
town.name = en ? 'Evershore' : '星ノ浦市'
const original = { ...create(), name: en ? 'Old Port' : '旧港市' }
const next = { ...create(), name: en ? 'New Port' : '新港市' }
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
const sender = await browser.newPage({ locale, viewport: { width: 1152, height: 780 } })
const quest = await browser.newPage({ locale, viewport: { width: 1216, height: 780 } })
const failures = []
for (const p of [sender, quest]) {
  p.on('pageerror', (err) => {
    console.log(err.message)
    failures.push(err.message)
  })
  p.setDefaultTimeout(18000)
}
const snap = (p, name) => p.screenshot({ path: 'review/' + lang + '-transfer-' + name + '.jpg', quality: 94 })
const city = (slot) => quest.evaluate((slot) => JSON.parse(localStorage.getItem('shiomi-v1-' + slot)), slot)
const data = (x) => ({ name: 'demo.json', mimeType: 'application/json', buffer: Buffer.from(x) })
const select = async (x) => {
  await sender.setInputFiles('#cityFile', data(encodeCity(x)))
  await sender.waitForFunction(
    (name) =>
      document.querySelector('#cityNote').textContent.includes(name) &&
      !document.querySelector('#attach').disabled,
    x.name
  )
}
const click = (k) =>
  quest
    .locator('aside [data-do="' + k + '"]')
    .first()
    .click()
async function deliver(x, cached) {
  await select(x)
  await snap(sender, cached ? 'second' : 'sender')
  await quest.click(cached ? '#receiveCity' : '#go')
  await quest.waitForSelector('output')
  const code = (await quest.locator('output').textContent()).replaceAll(' ', '')
  assert.match(code, /^\d{10}$/)
  await sender.fill('#code', code)
  await sender.click('#go')
  await quest
    .getByText(cached ? (en ? 'Review city' : '街を確認する') : en ? 'Save and play' : '保存して遊ぶ', {
      exact: true
    })
    .waitFor({ timeout: 41000 })
  assert.equal((await city('auto')).name, cached ? town.name : original.name)
  await snap(quest, cached ? 'cityonly' : 'together')
  await quest.click('#go')
  await quest.waitForSelector('aside [data-do="yes"]')
  const text = await quest.locator('aside').innerText()
  assert(text.includes(x.name))
  if (!cached) assert(text.includes('7,005'))
  assert.equal(await quest.evaluate(() => Object.hasOwn(window, '__cityscaleDelivery')), false)
  await snap(quest, cached ? 'cancel' : 'confirm')
}
try {
  await quest.goto(home)
  await quest.waitForSelector('#go')
  await quest.evaluate((v) => localStorage.setItem('shiomi-v1-auto', JSON.stringify(v)), original)
  await sender.goto(file)
  await sender.setInputFiles('#cityFile', data('{"unrecognized":true}'))
  await sender.waitForFunction(() => document.querySelector('#cityNote').textContent.includes('JSON'))
  await select(next)
  await sender.click('#attach')
  assert.equal(await sender.locator('#cityNote').isVisible(), false)
  await deliver(town, false)
  assert.equal((await city('auto')).name, original.name)
  await click('yes')
  await quest.waitForFunction(
    (name) => JSON.parse(localStorage.getItem('shiomi-v1-auto')).name === name,
    town.name
  )
  assert.equal((await city('backup')).name, original.name)
  assert.deepEqual((await city('auto')).charter, town.charter)
  assert.equal((await city('auto')).m, town.m)
  await snap(quest, 'opened')
  console.log('Combined game and city accepted. Backup and gold crest intact.')
  await quest.reload()
  await quest.waitForSelector('#receiveCity')
  await snap(quest, 'saved')
  await sender.reload()
  await deliver(next, true)
  await click('save')
  assert.equal((await city('auto')).name, town.name)
  assert.equal((await city('backup')).name, original.name)
  await click('loadbackup')
  await click('yes')
  assert.equal((await city('auto')).name, original.name)
  assert.equal((await city('backup')).name, town.name)
  await quest.reload()
  await quest.waitForSelector('#receiveCity')
  await quest.click('#go')
  await quest.waitForSelector('#walk')
  assert.equal(await quest.locator('aside [data-do="yes"]').count(), 0)
  assert.equal((await city('auto')).name, original.name)
  assert.deepEqual(failures, [])
  console.log('Save-only transfer, cancellation, restoration and normal reload passed.', locale)
} catch (e) {
  for (const p of [sender, quest]) console.log(await p.locator('#heading,#note,#cityNote').allTextContents())
  throw e
} finally {
  await browser.close()
}
