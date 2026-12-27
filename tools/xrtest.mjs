import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({
      locale: process.env.TEST_LOCALE || 'ja-JP',
      viewport: { width: 1280, height: 760 }
    }),
    errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.log(e.text().slice(0, 700))
    }
  })
  await p.addInitScript({
    content:
      fs.readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') +
      ';window.q=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});q.installRuntime({forceInstall:true});q.position.y=1.59'
  })
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa)
  await p.click('#xr')
  await p.waitForTimeout(1500)
  const snap = async (n) => {
    await p.screenshot({ path: 'review/' + n + '.jpg', quality: 92 })
    console.log(n, await p.evaluate(() => [qa.state(), qa.foot()]))
  }
  await snap('xr')
  assert(await p.evaluate(() => qa.state().xr))
  let press = async (side, name) => {
    await p.evaluate(([side, name]) => q.controllers[side].updateButtonValue(name, 1), [side, name])
    await p.waitForTimeout(300)
    await p.evaluate(([side, name]) => q.controllers[side].updateButtonValue(name, 0), [side, name])
    await p.waitForTimeout(360)
  }
  await press('right', 'a-button')
  await snap('xrhall')
  assert(await p.evaluate(() => qa.state().walk))
  await p.evaluate(() => q.controllers.left.updateAxes('thumbstick', 0, -1))
  await p.waitForTimeout(1200)
  await p.evaluate(() => q.controllers.left.updateAxes('thumbstick', 0, 0))
  await snap('xrmove')
  await press('right', 'a-button')
  await snap('xrdesk')
  await press('right', 'b-button')
  await snap('xrreturn')
  assert(!(await p.evaluate(() => qa.state().walk)))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
