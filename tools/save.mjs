import { playCampaign } from './campaign.mjs'
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { decodeCity } from '../src/save.js'
mkdirSync('review', { recursive: true })
const errors = []
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  async function open(locale) {
    const p = await browser.newPage({ locale, viewport: { width: 1336, height: 838 }, acceptDownloads: true })
    p.setDefaultTimeout(13000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.stack)
    })
    await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
    await p.waitForFunction(() => window.qa)
    await p.evaluate(() => qa.pause(0))
    return p
  }
  const action = (p, k) =>
    p
      .locator('[data-do="' + k + '"]')
      .first()
      .click()
  const a = await open('ja-JP')
  await a.keyboard.press('n')
  await a.fill('#namefield', 'ひなた市')
  await a.click('#naming [type=submit]')
  await a.evaluate(() => {
    qa.enter('office')
    qa.action('mark')
    qa.leave()
    qa.action('tour-park')
    const { x, z } = qa.trail()
    qa.teleport(x, z)
  })
  await a.waitForFunction(() => qa.c().stamps?.park === 0)
  await a.click('#mail')
  await a.locator('[data-do^="accept-park"]').first().click()
  await a.click('#save')
  const ready = a.waitForEvent('download')
  await action(a, 'downloadCity')
  const file = await ready
  const path = resolve('review/portable-city.json')
  await file.saveAs(path)
  const text = readFileSync(path, 'utf8')
  assert(file.suggestedFilename().includes('ひなた市'))
  assert.equal(decodeCity(text).request.type, 'park')
  assert.equal(decodeCity(text).pins.length, 1)
  assert.equal(decodeCity(text).stamps.park, 0)
  await a.close()
  const p = await open('en-US')
  const current = () => p.evaluate(() => JSON.stringify(qa.c()))
  const original = await current()
  await p.click('#save')
  const importCity = async (file) => {
    const chooser = p.waitForEvent('filechooser')
    await action(p, 'importCity')
    await (await chooser).setFiles(file)
  }
  await importCity({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text.replace('ひなた市', '<bad>'))
  })
  await p.waitForFunction(() => document.querySelector('#notice').textContent.includes('Could not open'))
  assert.equal(await current(), original)
  await importCity(path)
  await p.waitForFunction(() => qa.state().tab === 'confirm')
  assert.match(await p.locator('aside').innerText(), /ひなた市/)
  assert.equal(await current(), original)
  assert(await p.locator('#notice').isHidden())
  await p.screenshot({ path: 'review/save-preview.jpg', quality: 94 })
  await p.locator('aside [data-do="save"]').click()
  assert.equal(await current(), original)
  await importCity(path)
  await action(p, 'yes')
  assert.deepEqual(JSON.parse(await current()), decodeCity(text))
  assert.equal(await p.locator('html').getAttribute('lang'), 'en')
  await p.reload()
  await p.waitForFunction(() => window.qa)
  await p.evaluate(() => qa.pause(0))
  assert.equal(await p.locator('#name').textContent(), 'ひなた市')
  await p.click('#save')
  await action(p, 'loadbackup')
  await action(p, 'yes')
  assert.deepEqual(JSON.parse(await current()), JSON.parse(original))
  const { output, state } = playCampaign()
  await p.click('#save')
  await importCity({
    name: 'Cityscale-Grown-City.json',
    mimeType: 'application/json',
    buffer: Buffer.from(output)
  })
  await action(p, 'yes')
  assert.equal(await p.evaluate(() => qa.s().pop), state.pop)
  assert.equal(await p.evaluate(() => qa.c().medal), 4)
  await p.evaluate(() => {
    qa.angle({ x: -62, z: -10, dist: 495, yaw: -0.62, pitch: 0.48 })
    document.querySelector('#ui').hidden = true
  })
  await p.waitForTimeout(990)
  await p.screenshot({ path: 'review/campaign.jpg', quality: 94 })
  await p.evaluate(() => {
    document.querySelector('#ui').hidden = false
  })
  await p.click('#save')
  await action(p, 'loadbackup')
  await action(p, 'yes')
  assert.deepEqual(JSON.parse(await current()), JSON.parse(original))
  await p.click('#save')
  await importCity(path)
  await p.evaluate(() => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === 'shiomi-v1-backup') throw new DOMException('full', 'QuotaExceededError')
      return setItem.call(this, k, v)
    }
  })
  await action(p, 'yes')
  assert.equal(await current(), original)
  assert.match(await p.locator('#notice').textContent(), /unchanged/)
  assert.deepEqual(errors, [])
  console.log('Cross-browser save file, language, review, cancel, load, reload, backup, quota failure OK')
} finally {
  await browser.close()
}
