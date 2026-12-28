// Compare actual browser framebuffers with the city-space filter off/on.
// Freeze simulation, sunlight, wake, fountain, wheel and pose between samples.
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { denseCity } from './dense.mjs'
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({ locale: 'en-US', viewport: { width: 966, height: 594 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  await p.addInitScript({
    content:
      readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') +
      ';window.q=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});q.installRuntime({forceInstall:true});q.position.y=1.59'
  })
  await p.addInitScript((c) => localStorage.setItem('shiomi-v1-auto', JSON.stringify(c)), denseCity())
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 3)
  await p.evaluate(() => {
    qa.pause(0)
    qa.freeze(true)
    document.querySelector('#ui').hidden = true
  })
  async function sample(name, flag) {
    const frame = await p.evaluate((flag) => {
      qa.clipCity(flag)
      return qa.state().frames
    }, flag)
    // qa.freeze stops the world clock. The optional XR transition fade runs
    // on the headset clock, so compare both frames only at full brightness.
    await p.waitForFunction(
      (f) => qa.state().frames >= f + 4 && (!qa.state().xr || qa.vr.comfort().cover === 0),
      frame
    )
    // The mirror texture updates independently at most every 310 ms in XR.
    if (name.endsWith('windshield')) await p.waitForTimeout(430)
    const nameTag = name + (flag ? '-on' : '-off')
    const image = await p.screenshot({ path: 'review/clip-' + nameTag + '.png' })
    const pixels = await sharp(image).removeAlpha().raw().toBuffer()
    const tris = await p.evaluate(() => qa.state().tris)
    return { pixels, tris }
  }
  const summary = []
  async function compare(name) {
    const original = await sample(name, false)
    const after = await sample(name, true)
    const delta = [0, 0]
    for (let i = 0; i < after.pixels.length; i += 3) {
      if (
        after.pixels[i] !== original.pixels[i] ||
        after.pixels[i + 1] !== original.pixels[i + 1] ||
        after.pixels[i + 2] !== original.pixels[i + 2]
      )
        delta[+((i / 3) % 966 >= 483)]++
    }
    console.log(name, original.tris, after.tris, delta)
    summary.push({ name, delta, tris: original.tris - after.tris })
  }
  await compare('desktop')
  await p.evaluate(() => qa.angle({ x: -625, z: -45, yaw: 1.28, pitch: 0.81, dist: 423 }))
  await compare('west')
  await p.evaluate(() => qa.enter('hall'))
  await compare('street')
  // Desktop exercises the non-XR mobile detail check, including the rear camera.
  await p.evaluate(() => qa.drive())
  await compare('desktop-windshield')
  await p.evaluate(() => {
    qa.leave()
    document.querySelector('#ui').hidden = false
  })
  await p.click('#xr')
  await p.waitForFunction(() => qa.state().xr)
  await p.waitForTimeout(820)
  if (await p.evaluate(() => qa.vr.aimStats().show)) {
    await p.evaluate(() => q.controllers.left.updateButtonValue('x-button', 1))
    await p.waitForTimeout(330)
    await p.evaluate(() => q.controllers.left.updateButtonValue('x-button', 0))
  }
  await compare('model')
  await p.evaluate(() => qa.enter('hall'))
  await compare('entrance')
  await p.evaluate(() => qa.teleport(24, 28.3))
  await compare('fountain')
  for (const angle of [0.665, 1.69, 3.11, -1.22]) {
    await p.evaluate((a) => q.quaternion.set(0, Math.sin(a / 2), 0, Math.cos(a / 2)), angle)
    await compare('yaw' + angle)
  }
  await p.evaluate(() => {
    q.quaternion.set(0, 0, 0, 1)
    qa.enter('seat')
  })
  await compare('office')
  await p.evaluate(() => {
    qa.enter('hall')
    qa.drive()
  })
  await compare('windshield')
  await p.evaluate(() => {
    qa.enter('hall')
    qa.train()
  })
  await compare('rail')
  await p.evaluate(() => qa.quality())
  await compare('light-rail')
  await p.evaluate(() => {
    qa.enter('hall')
    qa.teleport(-48, 138.1)
  })
  await compare('light-housing')
  assert.deepEqual(errors, [])
  assert(summary.some((q) => q.tris > 10000))
  assert.deepEqual(
    summary.filter((q) => q.delta.some(Boolean)),
    []
  )
  console.log('Identical pixels at', summary.length, 'viewpoints.')
} finally {
  await browser.close()
}
