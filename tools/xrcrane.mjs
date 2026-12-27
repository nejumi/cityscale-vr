import { checkPanel } from './xr-panel.mjs'
import { shift } from './lift-shift.mjs'
import assert from 'node:assert/strict'
await checkPanel(async ({ p, snap, press, point }) => {
  await press('right', 'a-button')
  await press('right', 'a-button')
  await point(468, 727)
  assert.equal(await p.evaluate(() => qa.vr.aimStats().page), 11)
  await point(964, 687)
  await point(982, 638)
  await p.evaluate(() => {
    for (let i = 0; i < 13; i++) qa.tickMonth()
  })
  await p.waitForTimeout(450)
  assert(await p.evaluate(() => qa.c().freight.shipped >= 100))
  await snap('xr-crane-menu')
  await point(1060, 727)
  await p.evaluate(() => q.quaternion.set(Math.sin(-0.226), 0, 0, Math.cos(-0.226)))
  const stick = async (n) => {
    await p.evaluate((n) => q.controllers.left.updateAxes('thumbstick', n, 0), n)
    await p.waitForTimeout(350)
    await p.evaluate(() => q.controllers.left.updateAxes('thumbstick', 0, 0))
    await p.waitForTimeout(310)
  }
  await shift(p, {
    snap: (k) => snap('xr-crane-' + k),
    hook: () => press('right', 'trigger'),
    left: () => stick(-1),
    right: () => stick(1),
    exit: () => press('right', 'a-button')
  })
  await press('right', 'a-button')
  assert.equal(await p.evaluate(() => qa.vehicle()?.kind), 'crane')
})
