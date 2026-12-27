import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
let browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  for (let vr of [false, true]) {
    let p = await browser.newPage({
        locale: process.env.TEST_LOCALE || 'ja-JP',
        viewport: vr ? { width: 1280, height: 720 } : { width: 1440, height: 900 }
      }),
      err = []
    p.on('pageerror', (e) => {
      err.push(e.message)
      console.log(e.stack)
    })
    p.on('console', (e) => {
      if (e.type() === 'error') {
        err.push(e.text())
        console.log(e.text().slice(0, 550))
      }
    })
    p.setDefaultTimeout(12000)
    if (vr)
      await p.addInitScript({
        content:
          fs.readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') +
          ';window.q=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});q.installRuntime({forceInstall:true});q.position.y=1.59'
      })
    const snap = async (n) => {
      await p.waitForTimeout(310)
      await p.screenshot({ path: 'review/' + (vr ? 'vr-' : 'pc-') + n + '.jpg', quality: 95 })
      console.log(n, await p.evaluate(() => [qa.state().draw, qa.state().tris, qa.state().place]))
    }
    await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
    await p.waitForFunction(() => window.qa)
    if (!vr) {
      await p.keyboard.press('n')
      await p.fill('#namefield', '星ノ浦市')
      await p.click('#naming [type=submit]')
      await p.reload()
      await p.waitForFunction(() => window.qa)
      assert.equal(await p.locator('#name').textContent(), '星ノ浦市')
      await p.click('#walk')
      await snap('name')
      await p.click('[data-do="drive"]')
    } else {
      await p.click('#xr')
      await p.waitForFunction(() => qa.state().xr)
      await snap('sky')
      await p.evaluate(() => qa.enter('hall'))
      await snap('hall')
      await p.evaluate(() => qa.drive())
    }
    await snap('drive')
    if (vr) await p.evaluate(() => q.controllers.right.updateButtonValue('trigger', 1))
    else await p.keyboard.down('w')
    await p.waitForFunction(() => qa.vehicle()?.speed > 6)
    await snap('moving')
    if (vr) {
      await p.evaluate(() => q.controllers.right.updateButtonValue('trigger', 0))
      await p.evaluate(() => q.controllers.right.updateButtonValue('a-button', 1))
      await p.waitForTimeout(210)
      await p.evaluate(() => q.controllers.right.updateButtonValue('a-button', 0))
    } else {
      await p.keyboard.up('w')
      await p.keyboard.press('f')
    }
    await p.waitForFunction(() => !qa.vehicle())
    await snap('road')
    if (!vr) {
      await p.click('[data-do="ride"]')
      await p.click('[data-do="board0"]')
    } else await p.evaluate(() => qa.train())
    await snap('train')
    await p.evaluate(() => {
      qa.vehicle().clock = qa.vehicle().travel * 0.39
    })
    await snap('window')
    await p.evaluate(() => qa.action('off'))
    await p.waitForFunction(() => !qa.vehicle(), null, { timeout: 20000 })
    await snap('arrival')
    console.log('arrival', await p.evaluate(() => qa.foot()))
    assert.equal(err.length, 0)
    await p.close()
  }
} finally {
  await browser.close()
}
