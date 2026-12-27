import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
export async function checkPanel(test) {
  fs.mkdirSync('review', { recursive: true })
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
      console.log(
        n,
        await p.evaluate(() => [
          qa.state().walk,
          qa.state().tool,
          qa.c().request?.type,
          qa.c().money,
          qa.c().letters?.length
        ])
      )
    }
    await p.evaluate(() => qa.pause(0))
    assert(await p.evaluate(() => qa.state().xr))
    let press = async (side, name) => {
      await p.evaluate(([side, name]) => q.controllers[side].updateButtonValue(name, 1), [side, name])
      await p.waitForTimeout(300)
      await p.evaluate(([side, name]) => q.controllers[side].updateButtonValue(name, 0), [side, name])
      await p.waitForTimeout(360)
    }

    async function point(x, y) {
      await p.evaluate(
        ([x, y]) => {
          const hand = q.controllers.right
          const walk = qa.state().walk
          const angle = walk ? 0 : 0.31
          hand.position.set(
            (Math.cos(angle) * (x - 640) * 0.98) / 1280 - Math.sin(angle) * 1.19,
            (walk ? 1.54 : 1.655) + ((425 - y) * 0.651) / 850,
            -0.4
          )
          hand.quaternion.set(0, 0, 0, 1)
        },
        [x, y]
      )
      await p.waitForTimeout(410)
      console.log('pointer', await p.evaluate(() => qa.vr.aimStats()))
      await press('right', 'trigger')
    }

    await test({ p, snap, press, point })
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
