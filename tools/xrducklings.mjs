import assert from 'node:assert/strict'
import { checkPanel } from './xr-panel.mjs'
import { nests } from '../src/ducklings.js'
await checkPanel(async ({ p, press, snap, point }) => {
  await press('right', 'a-button')
  await press('left', 'x-button')
  await point(1050, 648)
  await point(915, 353)
  await p.waitForFunction(() => qa.trail()?.id === 'park')
  const a = await p.evaluate(() => qa.nearbyPark())
  assert.equal(a.t, 'park')
  await p.evaluate(() => qa.teleport(24, 28.8))
  await p.waitForFunction(() => qa.c().stamps?.park === 0)
  await press('right', 'a-button')
  assert(!(await p.evaluate(() => qa.vr.aimStats().show)))
  await snap('pond-hint')
  for (const [i, nest] of nests(a).entries()) {
    const ok = await p.evaluate(({ x, y, z }) => {
      const hand = q.controllers.right
      const alpha = Math.atan2(y + 0.226 - 1.246, 2.26)
      hand.position.set(0, 1.246, -0.34)
      hand.quaternion.set(Math.sin(alpha / 2), 0, 0, Math.cos(alpha / 2))
      return qa.teleport(24 + x, 24 + z + 2.6)
    }, nest)
    assert(ok)
    await p.waitForFunction((i) => qa.modelTarget()?.i === i, i, { timeout: 4200 })
    await snap('pond-duck-' + i)
    await press('right', 'trigger')
    await p.waitForFunction((i) => qa.nearbyPark().ducks & (1 << i), i, { timeout: 3600 })
    assert(!(await p.evaluate(() => qa.vr.aimStats().show)))
  }
  await p.evaluate(() => qa.teleport(24, 27.84))
  await snap('pond-found')
  assert.equal(await p.evaluate(() => qa.nearbyPark().ducks), 7)
  console.log('All three controller rays found the correct birds and kept the menu closed.')
})
