import { chromium } from 'playwright-core'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({
    locale: process.env.TEST_LOCALE || 'en-US',
    viewport: { width: 1280, height: 800 }
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-700))
  })
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 4)
  await p.evaluate(() => {
    qa.pause(0)
    qa.freeze(true)
    document.querySelector('#ui').hidden = true
  })
  async function frame(name, compact) {
    const f = await p.evaluate((v) => {
      qa.packUV(v)
      return qa.state().frames
    }, compact)
    await p.waitForFunction((f) => qa.state().frames >= f + 4, f)
    const encoded = await p.screenshot({ path: 'review/mat-' + name + '-' + Number(compact) + '.png' })
    return sharp(encoded).removeAlpha().raw().toBuffer()
  }
  async function compare(name) {
    const a = await frame(name, false),
      b = await frame(name, true)
    let sum = 0,
      noticeable = 0,
      largest = 0
    for (let i = 0; i < a.length; i += 3) {
      let peak = 0
      for (let j = i; j < i + 3; j++) {
        const diff = Math.abs(a[j] - b[j])
        if (diff > peak) peak = diff
        sum += diff
      }
      if (peak > 10) noticeable++
      if (peak > largest) largest = peak
    }
    const mean = sum / a.length,
      ratio = (noticeable * 3) / a.length
    console.log(
      name,
      'mean channel difference',
      mean.toFixed(4),
      'pixels over 10',
      noticeable,
      'max',
      largest
    )
    assert(mean < 0.2 && ratio < 0.002, name)
  }
  await compare('overview')
  await p.evaluate(() => qa.enter('hall'))
  await compare('hall')
  for (const [name, x, z, yaw, pitch] of [
    ['school', -40, -2, 0.346, 0.34],
    ['clinic', 110, 76, 0.433, 0.39],
    ['hospital-doors', 96, 65, 0, 0.288],
    ['port', 216.3, -10.8, -Math.PI / 2, 0.05],
    ['street', 11, -19, 1.3, 0.09],
    ['houses', -12, -37, 0.08, 0.266]
  ]) {
    await p.evaluate((v) => qa.angle(v), { x, z, yaw, pitch })
    await compare(name)
  }
  await p.evaluate(() => qa.enter('seat'))
  await compare('office')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
