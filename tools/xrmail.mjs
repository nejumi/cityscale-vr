import { checkPanel } from './xr-panel.mjs'
import assert from 'node:assert/strict'
await checkPanel(async ({ p, snap, press, point }) => {
  await press('right', 'a-button')
  await press('right', 'a-button')
  await snap('xr-mail-manage')
  await point(1055, 728)
  await snap('xr-mail-inbox')
  await point(458, 345)
  await snap('xr-mail-sites')
  assert.equal(await p.evaluate(() => qa.c().request?.type), 'park')
  await p.evaluate(() => {
    const hand = q.controllers.right
    const x = 0.1 - 0.432 * Math.cos(0.16),
      z = -1.52 - 0.432 * Math.sin(0.16)
    const a = -Math.atan2(0.6, -z - 0.4) / 2
    hand.position.set(x, 1.49, -0.4)
    hand.quaternion.set(Math.sin(a), 0, 0, Math.cos(a))
  })
  await p.waitForTimeout(600)
  console.log('ground', await p.evaluate(() => qa.vr.aimStats()))
  await press('right', 'trigger')
  await snap('xr-mail-built')
  assert.equal(await p.evaluate(() => qa.c().map['-7,-4']?.t), 'park')
  assert.equal(await p.evaluate(() => qa.c().money), 12300)
  await point(340, 653)
  await snap('xr-mail-thanks')
  assert.equal(await p.evaluate(() => qa.c().letters?.length), 1)
  assert(await p.evaluate(() => qa.state().walk))
})
