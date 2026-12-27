// Structural metrics only. Software WebGL frame time is not representative of Quest.
import { chromium } from 'playwright-core'
import { denseCity } from './dense.mjs'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
mkdirSync('review', { recursive: true })
const label = process.argv[2] || 'dense'
const save = denseCity()
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
const results = {}
try {
  const p = await browser.newPage({
    locale: 'en-US',
    viewport: { width: 1088, height: 648 },
    userAgent:
      'Mozilla/5.0 (Linux; Android; Quest) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile VR Safari/537.36'
  })
  p.setDefaultTimeout(60000)
  let errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 650))
  })
  await p.addInitScript({
    content:
      readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') +
      '; window.q=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});q.installRuntime({forceInstall:true});q.position.y=1.59'
  })
  await p.addInitScript((city) => localStorage.setItem('shiomi-v1-auto', JSON.stringify(city)), save)
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa && qa.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  assert.equal(await p.evaluate(() => Object.keys(qa.c().map).length), 2311)
  const snap = async (name) => {
    const frame = await p.evaluate(() => qa.state().frames)
    await p.waitForFunction((f) => qa.state().frames >= f + 5, frame)
    results[name] = await p.evaluate(() => {
      const { draw, tris, eco, xr } = qa.state()
      return { draw, tris, xr, eco, ...qa.meshInfo() }
    })
    console.log(name, JSON.stringify(results[name]))
    await p.screenshot({ path: 'review/' + label + '-' + name + '.jpg', quality: 92 })
  }
  if (process.argv.includes('--night')) {
    await p.keyboard.press('t')
    await p.keyboard.press('t')
    await p.waitForFunction(() => qa.lights().night > 0.994)
  }
  await snap('map')
  await p.click('#xr')
  await p.waitForFunction(() => qa.state().xr)
  await snap('overview')
  await p.evaluate(() => qa.enter('hall'))
  await snap('hall')
  await p.evaluate(() => qa.enter('lobby'))
  await snap('lobby')
  await p.evaluate(() => qa.enter('seat'))
  await snap('mayor')
  await p.evaluate(() => {
    qa.enter('hall')
    qa.drive()
  })
  await snap('car')
  await p.evaluate(() => qa.enter('hall'))
  await p.evaluate(() => qa.train())
  await snap('train')
  await p.evaluate(() => {
    qa.enter('hall')
    qa.teleport(-48, 138.1)
  })
  await snap('houses')
  await p.evaluate(() => qa.teleport(24, 28.1))
  await snap('park')
  await p.evaluate(() => qa.quality())
  await snap('light-park')
  await p.evaluate(() => qa.teleport(-48, 138.1))
  await snap('light-houses')
  await p.evaluate(() => {
    qa.enter('hall')
    qa.train()
  })
  await snap('light-train')
  await p.evaluate(() => qa.enter('hall'))
  await snap('light-hall')
  await p.evaluate(() => qa.leave())
  await snap('light-overview')
  // Keep the benchmark city's population constant for the new-build comparison.
  // Only the last training view bypasses the 100-unit milestone.
  await p.evaluate(() => qa.action('port-confirm'))
  assert(await p.evaluate(() => qa.s().cargo.loads > 0))
  await snap('light-port')
  await p.evaluate(() => qa.quality())
  await snap('port')
  await p.evaluate(() => qa.enter('wharf'))
  await snap('wharf')
  await p.evaluate(() => {
    qa.c().freight.shipped = 100
    qa.action('port-game')
    q.quaternion.set(Math.sin(-0.224), 0, 0, Math.cos(-0.224))
  })
  await snap('crane')
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'crane')
  assert.deepEqual(errors, [])
  for (const v of Object.values(results)) assert(v.tris > 1000)
  assert(results['light-overview'].tris < results.overview.tris)
  writeFileSync('review/' + label + '.json', JSON.stringify(results, null, 2))
} finally {
  await browser.close()
}
