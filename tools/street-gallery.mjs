// Capture the shipping renderer. Step its clock at a fixed cadence for matching poses in both locales.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { checkPanel } from './xr-panel.mjs'

mkdirSync('docs/images', { recursive: true })
const locale = process.env.TEST_LOCALE || 'ja-JP'
const lang = locale.slice(0, 2)
async function save(name, data) {
  const path = 'docs/images/' + lang + '-' + name + '.jpg'
  await sharp(Buffer.from(data.split(',')[1], 'base64'))
    .resize({ width: 1280, withoutEnlargement: true })
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(path)
  console.log(path)
}

await checkPanel(async ({ p, point }) => {
  await point(889, 51)
  assert.equal(await p.evaluate(() => qa.vr.aimStats().page), 26)
  await save('comfort', await p.evaluate(() => qa.vr.photoProps()[5].material.map.image.toDataURL()))
})

const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({ locale, viewport: { width: 1920, height: 1152 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    const queue = []
    let ms = 20
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.drawFrame = () => {
      ms += 1000 / 24
      for (const fn of queue.splice(0)) fn(ms)
    }
  })
  await p.goto(pathToFileURL(resolve('dist/Cityscale-VR.html')).href + '#review')
  await p.waitForFunction(
    () => {
      drawFrame()
      return window.qa?.state().frames > 3
    },
    null,
    { polling: 90 }
  )
  await p.evaluate(() => {
    qa.enter('hall')
    qa.pause(1)
    document.querySelector('#ui').hidden = true
    drawFrame()
  })
  // Follow the park path, then the crosswalk. Let the game advance each walk cycle.
  let frame = 0
  for (const [name, index, until, d, angle] of [
    ['residents', 1, 65, 1.94, -0.8],
    ['crosswalk', 0, 113, 2.0, 0.69]
  ]) {
    const data = await p.evaluate(
      ([index, count, d, angle]) => {
        for (let t = 0; t < count; t++) {
          const w = qa.pedestrians().walkers[index],
            yaw = w.yaw + angle
          qa.angle({ x: w.x + d * Math.sin(yaw), z: w.z + d * Math.cos(yaw), yaw, pitch: -0.627 / d })
          drawFrame()
        }
        return document.querySelector('#game').toDataURL()
      },
      [index, until - frame, d, angle]
    )
    frame = until
    assert(await p.evaluate(() => qa.pedestrians().close > 0))
    await save(name, data)
  }
  await save(
    'wheel-day',
    await p.evaluate(() => {
      qa.pause(0)
      qa.angle({ x: 260, z: 22, yaw: 1.214, pitch: 0.402 })
      drawFrame()
      return document.querySelector('#game').toDataURL()
    })
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
