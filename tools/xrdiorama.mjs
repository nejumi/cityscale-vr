import assert from 'node:assert/strict'
import { checkPanel } from './xr-panel.mjs'
await checkPanel(async ({ p, snap, press, point }) => {
  await press('right', 'a-button')
  await press('left', 'x-button')
  await point(953, 413)
  assert(await p.evaluate(() => qa.state().walk && Math.abs(qa.foot().x - 28.27) < 0.01))
  await p.evaluate(() => {
    const hand = q.controllers.right
    hand.position.set(0, 1.33, -0.35)
    hand.quaternion.set(Math.sin(-0.111), 0, 0, Math.cos(-0.111))
  })
  await p.waitForFunction(() => qa.modelTarget(), null, { timeout: 3800 })
  const target = await p.evaluate(() => qa.modelTarget())
  await snap('xr-diorama')
  await press('right', 'trigger')
  const after = await p.evaluate(() => ({ foot: qa.foot(), state: qa.state().walk }))
  console.log(target, after)
  assert(after.state)
  assert(Math.abs(after.foot.x - target.x * 24) < 12)
  assert(Math.abs(after.foot.z - target.z * 24) < 12)
  await press('left', 'x-button')
  await point(636, 307)
  assert(await p.evaluate(() => qa.state().desk))
  await snap('xr-mayor')
  const touch = async (x, y, k, page) => {
    await p.evaluate(
      ([x, y]) => {
        const hand = q.controllers.right
        hand.position.set(x, y, -0.38)
        hand.quaternion.set(0, 0, 0, 1)
      },
      [x, y]
    )
    await p.waitForFunction((k) => qa.modelTarget()?.action === k, k, { timeout: 4000 })
    await press('right', 'trigger')
    assert.equal(await p.evaluate(() => qa.vr.aimStats().page), page)
    await snap('xr-place-' + k)
  }
  await touch(0, 1.4, 'plan', 3)
  await press('left', 'x-button')
  await p.evaluate(() => qa.enter('lobby'))
  await p.waitForTimeout(460)
  await touch(0.36, 1.343, 'letters', 7)
})
