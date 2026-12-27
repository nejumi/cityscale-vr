// A complete playthrough uses the same purchases, road layouts and monthly
// steps exposed to players. Never seed extra funds, assets, population or medals.
import { create, assess, tick, build, cap, key, goals } from '../src/sim.js'
import { survey, applySurvey } from '../src/planning.js'
import { encodeCity, decodeCity } from '../src/save.js'
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
export function playCampaign() {
  let c = create(),
    s = assess(c),
    low = c.money,
    log = []
  function track() {
    low = Math.min(low, c.money)
    assert(c.money >= 0, 'insufficient funds after month ' + c.m)
    assert.equal(s.bad, 0)
  }
  function add(t, ...coords) {
    for (let [x, z] of coords)
      assert.equal(build(c, x, z, t), '', 'cannot purchase ' + t + ' at ' + [x, z] + ' in month ' + c.m)
    s = assess(c)
    track()
  }
  function zone(t, x, z, u, v) {
    let p = survey(c, t, { x, z }, { x: u, z: v })
    assert(applySurvey(c, p))
    s = assess(c)
    track()
  }
  function pass(n) {
    for (let i = 0; i < n; i++) {
      let prior = c.medal,
        report = s
      s = tick(c, s)
      track()
      if (c.medal !== prior) {
        assert(goals[prior][1](report))
        log.push({
          goal: c.medal,
          month: c.m,
          population: report.pop,
          net: report.netCash,
          satisfaction: report.happiness
        })
      }
    }
  }
  function policy(...rates) {
    c.tax = rates
    s = assess(c)
  }
  // Expand utilities first, increase the housing cap and bring jobs to the west.
  c.freq = 6
  policy(10, 12, 12)
  add('rail', [0, 3])
  add('power', [-12, -1])
  add('water', [-12, 1])
  add('up', [2, 2], [1, 4], [2, 4], [-2, 2], [-1, 2], [-2, 1], [-2, -2])
  pass(6)
  zone('i', -15, -1, -13, -1)
  zone('c', -15, 1, -13, 1)
  pass(6)
  add('up', [1, -2], [-1, -2], [1, 4])
  pass(6)
  add('up', [-1, 2], [2, 4], [2, 2], [-2, 1])
  pass(6)
  zone('i', -21, -1, -16, -3)
  add('up', [-1, -1])
  pass(6)
  add('rail', [-15, 0])
  add('up', [-4, 1], [-2, -4], [-5, 4], [-5, -2])
  pass(6)
  policy(8, 11, 11)
  add('school', [2, 5])
  add('bus', [-5, 2])
  add('park', [-4, 5])
  pass(10)
  add('power', [-22, -1])
  add('water', [-22, 1])
  add('hospital', [-5, 1])
  policy(9, 12, 12)
  pass(8)
  add('up', [-5, 4], [-4, 1], [-2, -4], [5, -2], [1, -5], [2, -5], [5, 2])
  pass(6)
  zone('c', -21, 1, -16, 6)
  zone('i', -31, -1, -24, -3)
  add('rail', [-21, 0], [-27, 0])
  pass(6)
  zone('r', -31, 1, -23, 6)
  add('power', [-23, -1])
  add('water', [-32, 1])
  // Save an extra quarter's receipts to cover the next wave of construction.
  pass(9)
  add('up', [5, 2], [2, -5], [5, -2], [1, -5], [-5, -2])
  pass(6)
  add('up', [2, -2], [-4, -2], [5, 2], [2, -5], [-1, 4])
  pass(14)
  add('up', [4, -5], [5, -5], [4, -2], [5, -1], [-4, -1], [-1, 1], [4, 1])
  add('power', [-33, -1])
  add('water', [-33, 1])
  pass(6)
  add('up', [4, -5], [5, -5], [4, -2], [5, -1], [-4, -1], [-1, 1], [4, 1])
  pass(6)
  // Finally concentrate growth where existing fabric and services are strongest.
  const raise = (t, n) => {
    let ts = Object.values(c.map)
      .filter((a) => a.t === t && (a.max || a.l) < 4 && a.n >= cap(a) * 0.58)
      .sort((a, b) => s.info[key(b.x, b.z)].score - s.info[key(a.x, a.z)].score)
    for (let a of ts.slice(0, n)) add('up', [a.x, a.z])
  }
  for (let i = 0; i < 8; i++) {
    raise('r', 7)
    raise('c', 3)
    raise('i', 3)
    pass(6)
  }

  assert.equal(c.medal, 4)
  assert(s.pop >= 6000 && s.netCash >= 1500)
  const output = encodeCity(c)
  assert.equal(assess(decodeCity(output)).pop, s.pop)
  return { log, low, output, state: s }
}
if (process.argv[1]?.endsWith('/campaign.mjs')) {
  const { log, low, output, state } = playCampaign()
  console.table(log)
  console.log(
    'Low balance',
    low,
    'population',
    state.pop,
    'monthly net',
    state.netCash,
    'satisfaction',
    state.happiness
  )
  mkdirSync('review', { recursive: true })
  writeFileSync('review/Cityscale-Grown-City.json', output)
}
