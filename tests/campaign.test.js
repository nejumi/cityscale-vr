import test from 'node:test'
import assert from 'node:assert/strict'
import { playCampaign } from '../tools/campaign.mjs'
import { decodeCity } from '../src/save.js'

test('all four civic goals are reachable on the starting budget without borrowing or granting resources', () => {
  const { output, log, low, state: s } = playCampaign()
  const c = decodeCity(output)
  assert.equal(c.loan, 0)
  assert(low >= 0 && s.pop >= 6000)
  assert.deepEqual(
    log.map((e) => e.goal),
    [1, 2, 3, 4]
  )
  assert(!c.stamps && !c.request)
})
