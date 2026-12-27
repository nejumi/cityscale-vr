import { checkPanel } from './xr-panel.mjs'
import assert from 'node:assert/strict'

await checkPanel(async ({ p, snap, point, press }) => {
  const stats = () => p.evaluate(() => qa.vr.aimStats())
  const city = () => p.evaluate(() => JSON.stringify(qa.c()))
  const initial = await city()
  await p.evaluate(() => qa.vr.resetCity(-375, 61))
  await p.waitForTimeout(520)
  const aim = async (x, z) => {
    await p.evaluate(
      ([x, z]) => {
        const localX = (x * 24 + 375) * 0.0054,
          localZ = (z * 24 - 61) * 0.0054,
          cos = Math.cos(-0.36),
          sin = Math.sin(-0.36)
        const targetX = 0.1 + localX * cos + localZ * sin,
          targetZ = -1.52 + localZ * cos - localX * sin
        const hand = q.controllers.right
        const u = -Math.atan2(0.6, -targetZ - 0.4) / 2
        hand.position.set(targetX, 1.49, -0.4)
        hand.quaternion.set(Math.sin(u), 0, 0, Math.cos(u))
      },
      [x, z]
    )
    await p.waitForTimeout(450)
    const status = await stats()
    console.log('aim', status)
    assert.equal(status.target, x)
    assert.equal(status.lotZ, z)
  }
  await point(610, 287)
  await snap('xr-plan-tool')
  await point(1051, 588)
  assert((await stats()).multi)
  assert(!(await stats()).show)
  await aim(-20, 1)
  await press('right', 'trigger')
  await aim(-12, 6)
  await snap('xr-plan-grid')
  assert.equal(await p.evaluate(() => qa.bid().zones), 36)
  assert.equal(await city(), initial)
  await press('right', 'trigger')
  assert.equal((await stats()).page, 13)
  await snap('xr-plan-summary')
  await point(473, 354)
  assert.equal(await p.evaluate(() => qa.bid().isolated), 45)
  await snap('xr-plan-bare')
  await point(150, 352)
  await point(1040, 655)
  assert.equal(await p.evaluate(() => qa.c().money), 8360)
  assert.equal(await p.evaluate(() => qa.s().bad), 0)
  assert.equal((await stats()).page, 0)
  await snap('xr-plan-built')
  await point(1113, 481)
  assert.equal(await city(), initial)
  await point(438, 286)
  await point(1045, 576)
  await aim(-18, 0)
  await press('right', 'trigger')
  await aim(-18, 3)
  await press('right', 'trigger')
  assert.equal((await stats()).page, 13)
  assert.equal(await p.evaluate(() => qa.bid().cost), 120)
  await press('right', 'b-button')
  assert.equal((await stats()).page, 0)
  assert(!(await p.evaluate(() => qa.bid())))
  assert.equal(await city(), initial)
})
