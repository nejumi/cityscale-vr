import { checkPanel } from './xr-panel.mjs'
import assert from 'node:assert/strict'
await checkPanel(async ({ p, snap, press, point }) => {
  const page = () => p.evaluate(() => qa.vr.aimStats().page)
  await press('right', 'a-button')
  await press('right', 'a-button')
  await point(635, 728)
  assert.equal(await page(), 11)
  await snap('xr-capacity')
  await point(313, 690)
  await point(313, 690)
  assert.equal(await p.evaluate(() => qa.c().freq), 6)
  assert.equal(await p.evaluate(() => qa.s().denied), 0)
  await point(586, 680)
  assert(!(await p.evaluate(() => qa.state().walk)))
  await snap('xr-network')
  await p.evaluate(() => {
    qa.action('layer0')
    qa.pick('rail')
    qa.act({ x: 0, z: 3 })
    qa.pick('look')
  })
  await press('right', 'a-button')
  await press('right', 'a-button')
  await point(771, 184)
  assert.equal(await page(), 2)
  await point(211, 643)
  assert.equal(await page(), 5)
  await point(719, 673)
  assert.equal(await page(), 12)
  await snap('xr-planner')
  const index = await p.evaluate(() => {
    const pos = qa.foot(),
      distance = (x, z) => Math.hypot(x * 24 - pos.x, z * 24 - pos.z)
    return [
      [-6, 0],
      [0, 0],
      [6, 0],
      [0, 3]
    ]
      .sort((a, b) => distance(...a) - distance(...b))
      .findIndex((p) => p[0] === -6)
  })
  await point(455, 339 + index * 84)
  await snap('xr-destination')
  await point(577, 510)
  assert.equal(await p.evaluate(() => qa.vehicle()?.a?.x), -6)
  assert.equal(await p.evaluate(() => qa.vehicle()?.change), true)
  await p.evaluate(() => (qa.vehicle().clock = 99))
  await p.waitForFunction(() => qa.vehicle()?.arrived)
  await press('left', 'x-button')
  await snap('xr-transfer')
  await point(203, 649)
  assert.equal(await p.evaluate(() => qa.vehicle()?.step), 1)
  assert.equal(await p.evaluate(() => qa.vehicle()?.y), 14.62)
  await p.evaluate(() => (qa.vehicle().clock = 99))
  await p.waitForFunction(() => qa.vehicle().door === 1)
  await press('right', 'a-button')
  assert.equal(await p.evaluate(() => qa.foot().z), 72)
  await snap('xr-uptown')
})
