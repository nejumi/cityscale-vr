import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const locale = process.env.TEST_LOCALE || 'ja-JP'
const lang = locale.slice(0, 2)
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
const size = { width: 1536, height: 900 }
const p = await browser.newPage({ locale, viewport: size })
const errors = []
p.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
p.on('console', (e) => {
  if (e.type() === 'error') {
    console.log(e.text().slice(-480))
    errors.push(e.text())
  }
})
const snap = async (name) => {
  await p.waitForTimeout(336)
  await p.screenshot({ path: 'review/' + lang + '-power-' + name + '.jpg', quality: 94 })
}
const ready = () => p.waitForFunction(() => qa.grid()?.result)
const action = async (k) => {
  await p.locator('aside [data-do="grid-' + k + '"]').click()
  if (!['close', 'map'].includes(k)) await ready()
}
try {
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  await p.keyboard.press('x')
  await ready()
  assert.equal(await p.evaluate(() => qa.grid().result.deficits), 1)
  await snap('old')
  await action('compact')
  assert.equal(await p.evaluate(() => qa.grid().result.deficits), 0)
  await snap('efficient')
  await action('wind')
  assert.equal(await p.evaluate(() => qa.grid().result.deficits), 2)
  await snap('plan')
  for (const width of [740, 390, 324]) {
    await p.setViewportSize({ width, height: 730 })
    await snap('plan' + width)
    assert(
      await p.evaluate(() => {
        const a = document.querySelector('aside')
        return a.scrollWidth <= a.clientWidth + 2
      })
    )
  }
  await p.setViewportSize(size)
  await action('approve')
  assert.equal(await p.evaluate(() => qa.c().map['-8,-2'].generator), 'wind')
  assert.equal(await p.evaluate(() => qa.c().money), 10870)
  assert(await p.evaluate(() => qa.rotors() > 0))
  await action('map')
  assert.equal(await p.evaluate(() => qa.state().layer), 4)
  await snap('map')
  await p.keyboard.press('z')
  assert.equal(await p.evaluate(() => qa.c().map['-8,-2'].generator), undefined)
  assert.equal(await p.evaluate(() => qa.c().money), 12500)
  assert.equal(await p.evaluate(() => qa.rotors()), 0)
  await p.evaluate(() => qa.action('layer0'))
  await p.keyboard.press('x')
  await action('compact')
  await action('approve')
  assert.equal(await p.evaluate(() => qa.s().power), 535)
  await p.keyboard.press('x')
  await p.evaluate(() => {
    document.querySelector('#ui').hidden = true
    qa.angle({ x: -191, z: -42, dist: 64, yaw: 0.54, pitch: 0.38 })
  })
  await snap('works')
  await p.evaluate(() => (document.querySelector('#ui').hidden = false))
  await p.keyboard.press('z')
  await p.keyboard.press('x')
  await action('wind')
  const plan = await p.evaluate(() => qa.grid().result)
  await action('approve')
  await p.keyboard.press('x')
  await p.evaluate(() => {
    document.querySelector('#ui').hidden = true
    qa.angle({ x: -191, z: -46, dist: 79, yaw: 1.01, pitch: 0.442 })
  })
  await snap('farm')
  await p.evaluate(() => {
    qa.enter('hall')
    qa.angle({ x: -170, z: -67, yaw: 2.32, pitch: 0.47 })
  })
  await snap('base')
  await p.evaluate(() => {
    qa.angle({ x: -171.7, z: -33.4, yaw: 0.98, pitch: 0.52 })
  })
  await snap('row')
  await p.evaluate(() => {
    qa.leave()
    qa.angle({ x: -184, z: -53, dist: 101, yaw: -0.97, pitch: 0.316 })
  })
  await snap('city')
  await p.evaluate(() => {
    qa.angle({ x: -192, z: -48, dist: 87, yaw: 1.937, pitch: 0.28 })
  })
  await snap('wind')
  await p.keyboard.press('t')
  await p.waitForFunction(() => qa.lights().dusk > 0.98)
  await snap('dusk')
  const actual = await p.evaluate(() => {
    const results = []
    for (let i = 0; i < 12; i++) {
      const { demand, output, released, after, shortage } = qa.s().grid
      qa.tickMonth()
      results.push([demand, output, released, after, shortage, qa.c().map['-8,-2'].charge])
    }
    return { results, money: qa.c().money }
  })
  assert.deepEqual(
    actual.results,
    plan.year.map((a) => [a.demand, a.output, a.released, a.after, a.shortage, a.after])
  )
  assert.equal(actual.money, plan.money)
  await p.reload()
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  assert.equal(await p.evaluate(() => qa.c().map['-8,-2'].charge), plan.year.at(-1).after)
  assert.deepEqual(errors, [])
  console.log(locale, 'both refits, undo, annual cash, monthly storage and reload OK')
} finally {
  await browser.close()
}
