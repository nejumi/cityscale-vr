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
  await p.evaluate(() => q.controllers.right.position.set(-0.39, 1.755, -0.4))
  await p.waitForTimeout(200)
  await press('right', 'trigger')
  await snap('xrchoose')
  assert.equal(await p.evaluate(() => qa.state().tool), 'r')
  await p.evaluate(() => {
    let h = q.controllers.right
    h.position.set(0.403, 1.38, -0.4)
    h.quaternion.set(-0.402, 0, 0, 0.9156)
  })
  await p.waitForTimeout(200)
  await press('right', 'trigger')
  await snap('xrbuild')
  console.log('new lot', await p.evaluate(() => qa.c().map['4,4']))
  assert.equal(await p.evaluate(() => qa.c().map['4,4']?.t), 'r')
  await press('right', 'a-button')
  await snap('xrhall')
  assert(await p.evaluate(() => qa.state().walk))
  await p.evaluate(() => q.controllers.left.updateAxes('thumbstick', 0, -1))
  await p.waitForTimeout(1200)
  await p.evaluate(() => q.controllers.left.updateAxes('thumbstick', 0, 0))
  await snap('xrmove')
  await press('right', 'a-button')
  await snap('xrdesk')
  assert(await p.evaluate(() => qa.state().fps > 0))
  await p.evaluate(() => {
    let h = q.controllers.right
    // Aim at the center of Light mode, next to Schools & hospitals.
    h.position.set(-0.126, 1.508, -0.4)
    h.quaternion.set(0, 0, 0, 1)
  })
  await p.waitForTimeout(330)
  await press('right', 'trigger')
  await snap('xreco')
  assert(await p.evaluate(() => qa.state().eco))
  const original = await p.locator('html').getAttribute('lang')
  await p.evaluate(() => q.controllers.right.position.set(0.399, 1.823, -0.4))
  await p.waitForTimeout(280)
  await press('right', 'trigger')
  await snap('xr-language')
  assert.notEqual(await p.locator('html').getAttribute('lang'), original)
  await press('right', 'b-button')
  await snap('xrreturn')
  assert(!(await p.evaluate(() => qa.state().walk)))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
