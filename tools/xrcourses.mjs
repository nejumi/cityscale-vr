import { checkPanel } from './xr-panel.mjs'
import assert from 'node:assert/strict'
await checkPanel(async ({ p, snap, press, point }) => {
  const page = () => p.evaluate(() => qa.vr.aimStats().page)
  await point(1042, 682)
  assert.equal(await page(), 19)
  await snap('xr-courses')
  await point(1110, 358)
  assert.equal(await page(), 21)
  await snap('xr-course-preview')
  await point(291, 679)
  assert(!(await p.evaluate(() => qa.c().course)))
  await point(1121, 360)
  await point(939, 683)
  assert.equal(await page(), 20)
  await snap('xr-course-block')
  for (let [x, z] of [
    [-7, 0],
    [-12, -1],
    [-10, -1],
    [-11, 1],
    [-7, 1],
    [-7, -1]
  ]) {
    await point(268, 721)
    await p.evaluate(() => {
      const h = q.controllers.right
      const pitch = -0.5 * Math.atan(0.56 / 1.12)
      h.position.set(0.1, 1.45, -0.4)
      h.quaternion.set(Math.sin(pitch), 0, 0, Math.cos(pitch))
    })
    await p.waitForTimeout(506)
    if (x === -7 && !z) await snap('xr-course-aim')
    let a = await p.evaluate(() => qa.vr.aimStats())
    assert(a.target === x && a.lotZ === z, JSON.stringify(a))
    await press('right', 'trigger')
    assert.equal(await page(), 20)
  }
  await point(260, 724)
  await point(260, 724)
  assert.equal(await p.evaluate(() => qa.c().course.won), 2)
  await snap('xr-course-medal')
  await point(266, 721)
  assert(await p.evaluate(() => qa.state().desk))
  await p.evaluate(() => {
    const h = q.controllers.right
    h.position.set(-0.82, 1.225, -0.38)
    h.quaternion.set(0, 0, 0, 1)
  })
  await p.waitForFunction(() => qa.modelTarget()?.action === 'diary', null, { timeout: 4500 })
  await snap('xr-medal-desk')
  await press('right', 'trigger')
  assert.equal(await page(), 20)
  await point(913, 731)
  assert.equal(await page(), 19)
  await point(1143, 488)
  await point(922, 685)
  assert.equal(await page(), 20)
  await point(312, 724)
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'crane')
  await press('right', 'a-button')
  assert(!(await p.evaluate(() => qa.vehicle())))
  console.log(
    'Course preview, cancel, all six marked lots, advance, award, scenario change and crane passed.'
  )
})
