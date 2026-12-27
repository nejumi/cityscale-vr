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
    console.log(n, await p.evaluate(() => [qa.state().place, qa.trail()?.id, qa.vehicle()?.kind]))
  }
  await p.evaluate(() => qa.pause(0))
  assert(await p.evaluate(() => qa.state().xr))
  let press = async (side, name) => {
    await p.evaluate(([side, name]) => q.controllers[side].updateButtonValue(name, 1), [side, name])
    await p.waitForTimeout(300)
    await p.evaluate(([side, name]) => q.controllers[side].updateButtonValue(name, 0), [side, name])
    await p.waitForTimeout(360)
  }

  const point = async (x, y) => {
    await p.evaluate(
      ([x, y]) => {
        const hand = q.controllers.right
        hand.position.set(((x - 640) * 0.98) / 1280, 1.54 + ((425 - y) * 0.651) / 850, -0.4)
        hand.quaternion.set(0, 0, 0, 1)
      },
      [x, y]
    )
    await p.waitForTimeout(430)
    await press('right', 'trigger')
  }
  await press('right', 'a-button')
  await press('left', 'x-button')
  await snap('xr-tour-explore')
  await point(1050, 648)
  await snap('xr-tour-album')
  await point(915, 353)
  await snap('xr-tour-park')
  assert.equal(await p.evaluate(() => qa.trail()?.id), 'park')
  await p.evaluate(() => q.controllers.left.updateAxes('thumbstick', 0, -1))
  await p.waitForFunction(() => qa.c().stamps?.park === 0)
  await p.evaluate(() => q.controllers.left.updateAxes('thumbstick', 0, 0))
  await snap('xr-tour-ink')
  // The desktop tour test earns all six. Supply three past stamps to exercise the ride in XR.
  await p.evaluate(() => {
    Object.assign(qa.c().stamps, { desk: 0, hall: 0, car: 0 })
  })
  await press('left', 'x-button')
  await point(1050, 648)
  await snap('xr-tour-earned')
  await point(332, 663)
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'wheel')
  await p.evaluate(() => (qa.vehicle().clock = 52))
  await p.waitForTimeout(610)
  await snap('xr-tour-cabin')
  await press('left', 'x-button')
  await point(626, 534)
  assert(await p.evaluate(() => qa.vehicle().hold))
  await press('right', 'a-button')
  await snap('xr-tour-pier')
  assert.equal(await p.evaluate(() => qa.vehicle()), null)
  assert(await p.evaluate(() => qa.foot().x > 180 && qa.state().walk))
  await p.evaluate(() => Object.assign(qa.c().stamps, { bay: 0, rail: 0 }))
  await press('left', 'x-button')
  await point(1050, 648)
  await snap('xr-tour-ticket')
  await point(816, 662)
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'boat')
  await p.evaluate(() => (qa.vehicle().clock = 105))
  await snap('xr-tour-cruise')
  await press('left', 'x-button')
  await point(626, 534)
  assert(await p.evaluate(() => qa.vehicle().hold))
  await press('right', 'a-button')
  assert.equal(await p.evaluate(() => qa.vehicle()), null)
  assert.equal(await p.evaluate(() => qa.foot().x), 218)
  await press('right', 'b-button')
  assert(!(await p.evaluate(() => qa.state().walk)))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
