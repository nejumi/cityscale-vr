// Capture the playable build itself. Use the same physical camera for both languages.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const lang = process.env.TEST_LOCALE || 'en-US'
const names = process.argv.slice(2)
mkdirSync('review', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const p = await browser.newPage({ locale: lang, viewport: { width: 1600, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await p.goto('file://' + resolve('dist/Cityscale-VR.html') + '#review')
  await p.waitForFunction(() => window.qa?.state().frames > 2)
  await p.evaluate(() => qa.pause(0))
  for (let name of names) {
    let [shot, mode] = name.split('-')
    await p.evaluate(
      ([name, mode]) => {
        if (qa.c().request) qa.action('revoke')
        qa.action('layer0')
        delete qa.c().stamps
        if (qa.state().walk) qa.leave()
        if (qa.state().tab) document.querySelector('#close')?.click()
        document.querySelector('#ui').hidden = mode !== 'ui'
        const night = name.startsWith('night')
        if (night) name = name.slice(5)
        const wanted = night ? 2 : Number(['glow', 'gondola', 'gold', 'evening', 'sunset'].includes(name))
        for (let i = 0; i < 2 && qa.lights().mode !== wanted; i++) document.querySelector('#light').click()
        if (qa.lights().mode !== wanted) throw Error('Failed to set time of day')
        qa.angle({ x: 13, z: -13, dist: 362, yaw: -0.59, pitch: 0.502 })
        const sites = {
          harbor: { dist: 282, x: 35, z: -12, pitch: 0.411, yaw: -0.901 },
          lower: { dist: 268, x: 39, z: 1, pitch: 0.395, yaw: -0.63 },
          day: { dist: 283, x: 24, z: -1, pitch: 0.443, yaw: -0.537 },
          panorama: { dist: 290, x: 43, z: -18, pitch: 0.398, yaw: -1.104 },
          bay: { dist: 200, x: 112, z: 2, pitch: 0.336, yaw: -0.955 },
          sky: { dist: 299, x: 34, z: -6, pitch: 0.424, yaw: -0.58 },
          gold: { dist: 283, x: 24, z: -1, pitch: 0.443, yaw: -0.537 },
          sunset: { dist: 241, x: 46, z: -19, pitch: 0.28, yaw: -0.989 },
          evening: { dist: 316, x: 40, z: -12, pitch: 0.48, yaw: -0.19 },
          shore: { dist: 275, x: 26, z: 9, pitch: 0.271, yaw: 0.917 },
          port: { dist: 233, x: 70, z: -21, pitch: 0.314, yaw: -1.319 },
          high: { dist: 309, x: 17, z: 9, pitch: 0.536, yaw: -0.99 }
        }
        if (
          [
            'terminal',
            'corridor',
            'motors',
            'cargo',
            'freighter',
            'wharf',
            'ships',
            'crane',
            'control',
            'quay',
            'exports',
            'route'
          ].includes(name)
        ) {
          if (!qa.c().freight) qa.action('port-confirm')
          if (name === 'wharf' || name === 'quay') qa.enter('wharf')
          if (name === 'quay') qa.angle({ x: 186.32, z: 264, yaw: -0.98, pitch: 0.265 })
          if (name === 'terminal') qa.angle({ x: 209, z: 233, dist: 112, pitch: 0.37, yaw: 2.44 })
          if (name === 'freighter') qa.angle({ x: 204, z: 231, dist: 125, pitch: 0.289, yaw: 0.62 })
          if (name === 'ships') qa.angle({ x: 208, z: 228, dist: 105, pitch: 0.42, yaw: -2.275 })
          if (name === 'exports' || name === 'route') {
            qa.action('freight')
            if (name === 'route') qa.action('port-map')
            else qa.angle({ x: 222, z: 245, dist: 129, pitch: 0.41, yaw: 1.15 })
          }
        }
        if (['corridor', 'motors', 'cargo'].includes(name)) {
          qa.enter('wharf')
          qa.angle(
            name === 'motors'
              ? { x: 158.72, z: 194.56, yaw: 0.65, pitch: 0.695 }
              : name === 'cargo'
                ? { x: -76, z: 12.37, yaw: 1.09, pitch: 0.28 }
                : { x: -81.6, z: 13.72, yaw: 0.88, pitch: 0.384 }
          )
        }
        if (name === 'crane' || name === 'control') {
          for (let i = 0; i < 15 && qa.c().freight.shipped < 100; i++) qa.tickMonth()
          qa.action('port-game')
          if (name === 'control') qa.angle({ pitch: -0.61 })
        }
        if (sites[name]) qa.angle(sites[name])
        if (['hall', 'office', 'lobby', 'seat', 'miniature', 'shops'].includes(name)) qa.enter(name)
        if (name === 'moon') {
          qa.enter('bay')
          qa.angle({ x: 219.52, z: 0.34, yaw: -1.233, pitch: 0.157 })
        }
        if (name === 'streets') {
          qa.enter('hall')
          qa.angle({ x: 76, z: 37, yaw: -0.28, pitch: 0.025 })
        }
        if (name === 'homes' || name === 'porch' || name === 'corner') {
          qa.enter('hall')
          qa.angle(
            name === 'porch'
              ? { x: -57.5, z: 137.381, yaw: -0.588, pitch: 0.134 }
              : name === 'corner'
                ? { x: -63.4, z: 135.49, yaw: -1.06, pitch: 0.12 }
                : { x: -50, z: 139.2, yaw: 0.095, pitch: 0.179 }
          )
        }
        if (['pond', 'duckling', 'garden', 'flock'].includes(name)) {
          qa.enter({ x: 1, z: 1 })
          if (name !== 'duckling' && name !== 'garden') qa.nearbyPark().ducks = 7
          qa.angle(
            name === 'flock'
              ? { x: 23.93, z: 27.48, yaw: -0.04, pitch: -0.335 }
              : name === 'pond'
                ? { x: 23.705, z: 28.32, yaw: -0.109, pitch: -0.157 }
                : name === 'garden'
                  ? { x: 23.83, z: 33.46, yaw: -0.038, pitch: -0.102 }
                  : { x: 19.22, z: 30.965, yaw: -0.239, pitch: -0.511 }
          )
        }
        if (name === 'junction' || name === 'crossing') {
          qa.enter('hall')
          qa.angle(
            name === 'junction'
              ? { x: 64.7, z: 87, yaw: -0.43, pitch: 0.092 }
              : { x: 65.3, z: 11.8, yaw: -0.58, pitch: 0.115 }
          )
        }
        if (['car', 'front', 'door', 'rear', 'map', 'ring', 'controls'].includes(name)) {
          qa.enter('hall')
          qa.drive()
          qa.vehicle().speed = 7.8
          const seatViews = {
            front: [0, -0.18],
            door: [-1.22, -0.29],
            rear: [2.83, -0.185],
            map: [0.72, -0.38],
            ring: [0.083, -0.515],
            controls: [1.57, -0.35]
          }
          if (seatViews[name]) qa.angle({ yaw: seatViews[name][0], pitch: seatViews[name][1] })
        }
        if (name === 'guided' || name === 'steering' || name === 'guide') {
          qa.enter('hall')
          qa.drive()
          if (name === 'guide') qa.action('navigator')
          else {
            qa.action('driveTo@waterfront')
            qa.angle({ yaw: name === 'steering' ? 0.52 : 0.147, pitch: name === 'steering' ? -0.42 : -0.26 })
          }
        }
        if (['coach', 'station', 'porthole', 'aisle'].includes(name)) {
          qa.train()
          if (name !== 'station') qa.vehicle().clock = qa.vehicle().travel * 0.55
          qa.angle({
            yaw: { coach: -0.74, station: -1.08, porthole: -1.55, aisle: -0.18 }[name],
            pitch: 0.012
          })
        }
        if (name === 'artery' || name === 'project') {
          qa.action('road@0,0')
          qa.action('roadMap')
          qa.angle({ yaw: -0.48, dist: 259, pitch: 0.71 })
          if (name === 'project') {
            qa.action('layer0')
            qa.angle({ x: 11, z: 12, yaw: 0.41, dist: 199, pitch: 0.43 })
            qa.action('road@0,1')
          }
        }
        if (name === 'loads') qa.action('layer7')
        if (name === 'busfleet') {
          qa.action('layer8')
          qa.angle({ x: 24, z: 0, dist: 265, yaw: -0.31, pitch: 0.749 })
          qa.action('buses')
        }
        if (name === 'dispatch') {
          qa.action('rail')
          document.querySelector('.sectionFlow').scrollIntoView({ block: 'center' })
        }
        if (name === 'train' || name === 'line') {
          qa.train()
          qa.vehicle().clock = qa.vehicle().travel * (name === 'line' ? 0.67 : 0.485)
          qa.angle({ yaw: name === 'line' ? -1.795 : -1.035, pitch: 0.033 })
        }
        if (name === 'policy') {
          qa.enter('seat')
          qa.action('plan')
        }
        if (name === 'gondola' || name === 'wheel' || name === 'album') {
          qa.c().stamps = { hall: 0, desk: 0, park: 0, bay: 0 }
          if (name === 'album') {
            qa.enter('hall')
            qa.angle({ x: 183, z: -18.4, yaw: -2.3, pitch: 0.08 })
            qa.action('album')
          } else {
            qa.action('wheel')
            qa.vehicle().clock = 46
            qa.vehicle().hold = true
            qa.angle({ yaw: -0.18, pitch: -0.224 })
          }
        }
        const legs = {
          glow: [54, 0.98, 0.115],
          dock: [0, 0, -0.1],
          span: [33, 0.17, 0.08],
          beacon: [47, 0.58, 0.1],
          bayview: [91, 0.78, 0.014],
          cruise: [104, 0.04, 0.027],
          moorings: [136, -0.12, 0.02]
        }
        if (legs[name]) {
          qa.c().stamps = { hall: 0, desk: 0, park: 0, bay: 0, rail: 0, car: 0 }
          qa.action('cruise')
          const [clock, yaw, pitch] = legs[name]
          Object.assign(qa.vehicle(), { clock, hold: true })
          qa.angle({ yaw, pitch })
        }
        if (name === 'school' || name === 'clinic') {
          qa.enter('hall')
          qa.angle(
            name === 'school'
              ? { x: -40, z: -2, yaw: 0.346, pitch: 0.34 }
              : { x: 110, z: 76, yaw: 0.433, pitch: 0.392 }
          )
        }
        if (name === 'service') {
          qa.action('services')
          qa.action('svc-1')
          qa.action('svc-site0')
        }
        if (name === 'fest') qa.action('festival')
        if (name === 'fireworks') {
          for (const event of [
            'festival',
            'fest-check',
            'fest-approve',
            'fest-step',
            'fest-step',
            'fest-step',
            'fest-watch'
          ])
            qa.action(event)
          if (!qa.showClock()) throw Error('The event did not open')
        }
        if (name === 'courses') qa.action('diary')
        if (name === 'medal') {
          qa.action('start-block')
          document.querySelector('#naming').requestSubmit()
          qa.action('yes')
          for (const [x, z] of [
            [-7, 0],
            [-12, -1],
            [-10, -1],
            [-11, 1],
            [-7, 1],
            [-7, -1]
          ]) {
            qa.action('diary-next')
            qa.act({ x, z })
          }
          qa.action('diary-next')
          qa.action('diary-next')
          if (qa.c().course.won !== 2) throw Error('Missing medal')
          qa.enter('seat')
          qa.angle({ yaw: 3.32, pitch: -0.147 })
        }
        if (name === 'stamp') qa.action('tour-park')
        if (name === 'mail') qa.action('letters')
        if (name === 'proposal') {
          qa.action('letters')
          document.querySelector('[data-do^="accept-park"]').click()
        }
        if (name === 'finance') qa.action('budget')
        // Last in the sequence, so the budget bars include simulated months.
        if (name === 'mayor') {
          qa.c().stamps = { hall: 0, desk: 1, bay: 4, car: 7, park: 8, rail: 10 }
          for (let i = 0; i < 11; i++) qa.tickMonth()
          qa.enter('seat')
        }
      },
      [shot, mode]
    )
    if (shot.startsWith('night')) await p.waitForFunction(() => qa.lights().night > 0.995)
    await p.waitForTimeout(['glow', 'gold', 'gondola', 'evening', 'sunset'].includes(shot) ? 1650 : 780)
    if (shot === 'fireworks') {
      await p.waitForTimeout(1060)
      await p.evaluate(() => {
        qa.freeze(true)
        qa.showClock().clock = 43.102
      })
      await p.waitForTimeout(389)
    } else if (shot === 'flock' || shot === 'pond') {
      await p.waitForFunction(
        () => {
          const a = (qa.sceneTime() * 0.296) % (2 * Math.PI)
          return a > 0.497 && a < 0.711
        },
        null,
        { timeout: 55000 }
      )
      await p.evaluate(() => qa.freeze(true))
    } else await p.evaluate(() => qa.freeze(false))
    const path = 'review/' + lang.slice(0, 2) + '-' + name + '.jpg'
    await p.screenshot({ path, quality: 94, timeout: 12000 })
    console.log(path, await p.evaluate(() => qa.state().draw))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
