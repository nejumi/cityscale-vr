import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
let browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  let p = await browser.newPage({
    locale: process.env.TEST_LOCALE || 'ja-JP',
    viewport: { width: 1440, height: 900 }
  })
  p.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.text().slice(0, 2200))
  })
  p.on('pageerror', (m) => console.log('Error', m))
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 1, null, { timeout: 20000 })
  await p.evaluate(() => qa.pause(0))
  for (let name of process.argv.slice(2)) {
    await p.evaluate((name) => {
      if (['hall', 'office', 'seat', 'lobby', 'shops', 'bay'].includes(name)) qa.enter(name)
      if (name === 'plan') qa.action('plan')
      if (name === 'budget') qa.action('budget')
      if (name === 'sun') document.querySelector('#light').click()
      if (name === 'back') qa.leave()
      if (name === 'carview') {
        qa.drive()
        qa.vehicle().speed = 7.8
      }
      if (name === 'railview') {
        qa.train()
        qa.vehicle().clock = qa.vehicle().travel * 0.49
        qa.angle({ yaw: -1.24, pitch: 0.053 })
      }
      if (name === 'drive') qa.drive()
      if (name === 'ride') qa.train()
      if (name === 'inside') qa.angle({ yaw: -0.46, pitch: 0 })
      if (name === 'windscreen') qa.angle({ yaw: -0.18, pitch: -0.28 })
      if (name === 'hero') qa.angle({ dist: 306, pitch: 0.47, yaw: -0.48 })
      if (name === 'desk') qa.angle({ x: 23.4, z: 44.9, yaw: -0.27, pitch: -0.22 })
      if (name === 'walk') qa.angle({ x: 76, z: 37, yaw: -0.28, pitch: 0.025 })
      if (name === 'wide') qa.angle({ dist: 553, pitch: 0.76, yaw: 0.2 })
      if (name === 'h') document.querySelector('#ui').hidden = true
    }, name)
    await p.waitForTimeout(name === 'sun' ? 2400 : name === 'carview' ? 1050 : 450)
    await p.screenshot({ path: 'review/' + name + '.jpg', quality: 92, timeout: 10000 })
    console.log(name, await p.evaluate(() => qa.state()))
  }
} finally {
  await browser.close()
}
