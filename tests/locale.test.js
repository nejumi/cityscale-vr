import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'
import { language } from '../src/locale.js'
import { tr, cash, yen } from '../src/i18n.js'
import { now, create, types, goals, assess, forecast, refreshLabels, quote } from '../src/sim.js'
import { station, stationNames } from '../src/vehicles.js'

for (const dir of ['src', 'tools/quest']) {
  test('interface translation coverage in ' + dir, () => {
    const catalog = JSON.parse(readFileSync(dir + '/en.json', 'utf8'))
    const literals = []
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
      const js = readFileSync(dir + '/' + f, 'utf8')
      for (const m of js.matchAll(/\btr\((["'])([^"']+)\1\)/g)) literals.push(m[2])
    }
    const missing = [...new Set(literals)].filter((text) => !Object.hasOwn(catalog, text))
    assert.deepEqual(missing, [])
    for (const text of Object.values(catalog))
      assert(!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text), text)
  })
}

test('changing language changes labels, never a city, its finances or projections', () => {
  const c = create()
  c.name = '星ノ浦市'
  const initial = JSON.stringify(c),
    baseline = forecast(c),
    pop = assess(c).pop
  try {
    assert.equal(cash(12500), '12,500万')
    language('en')
    refreshLabels()
    assert.equal(tr('市庁舎'), 'City Hall')
    assert.equal(types.r[0], 'Housing')
    assert.equal(goals[0][0], 'Reach 2,500 residents')
    assert.equal(now(13), 'Feb 2028')
    assert.equal(cash(12500), '¥125M')
    assert.equal(cash(23, true), '+¥230k')
    assert.equal(cash(-175, true), '-¥1.75M')
    assert.equal(yen(180), '¥180')
    assert.equal(quote(c, 1, 2, 'del'), 'City Hall is protected.')
    stationNames('Bayview')
    assert.equal(station({ x: 0, z: 0 }), 'Bayview Central')
    assert.equal(assess(c).pop, pop)
    assert.deepEqual(forecast(c), baseline)
    assert.equal(JSON.stringify(c), initial)
  } finally {
    language('ja')
    refreshLabels()
  }
  assert.equal(types.r[0], '住宅')
  assert.equal(now(13), '2028年2月')
})
