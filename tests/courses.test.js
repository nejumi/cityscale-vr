import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, build, tick, forecast, create, key } from '../src/sim.js'
import { startCourse, journal } from '../src/courses.js'
import { courseIds, awardPort } from '../src/assignments.js'
import { encodeCity, decodeCity } from '../src/save.js'
import { addStamp } from '../src/tour.js'
import { accept, codeFor, offers, meet, project } from '../src/letters.js'
const copy = (c) => decodeCity(encodeCity(c))
test('normal cities and existing saves have no course attached', () => {
  const c = copy(create())
  assert.equal(journal(c, assess(c)), null)
  assert.equal(startCourse('unknown'), null)
  for (const id of courseIds) assert.equal(copy(startCourse(id)).course.id, id)
})
test('the first block grows through actual paid construction and ordinary monthly ticks', () => {
  const c = startCourse('block')
  let s = assess(c)
  for (let i = 0; i < 6; i++) {
    const q = journal(c, s)
    assert.equal(q.done, i)
    const { x, z, tool } = q.next.site
    const funds = c.money
    assert.equal(build(c, x, z, tool), '')
    s = assess(c)
    assert(funds > c.money && s.info[key(x, z)].ok)
  }
  assert.equal(c.money, 18585)
  s = tick(c, s)
  assert(!journal(c, s).complete)
  assert.equal(s.pop, 0)
  s = tick(c, s)
  assert.equal(s.pop, 3)
  assert.equal(copy(c).course.won, 2)
  assert.equal(build(c, -7, -1, 'del'), '')
  assert(journal(c, assess(c)).complete)
})
test('a player can build out of order and use alternatives without a forced demolition', () => {
  const c = startCourse('block')
  assert.equal(build(c, -7, 0, 'park'), '')
  let q = journal(c, assess(c))
  assert.equal(q.done, 1)
  assert(!c.map[key(q.next.site.x, q.next.site.z)])
  for (let i = 0; i < 5; i++) {
    const { x, z, tool } = q.next.site
    assert(!c.map[key(x, z)])
    assert.equal(build(c, x, z, tool), '')
    q = journal(c, assess(c))
  }
  assert.equal(q.done, 6)
  assert.equal(c.map['-7,0'].t, 'park')
  tick(c)
  tick(c)
  assert.equal(c.course.won, 2)
})
test('rush hour measures completed months, forecasts stay private, one miss resets the run', () => {
  const c = startCourse('rush')
  assert.equal(assess(c).delayMinutes, 84)
  assert.equal(assess(c).riders, 0)
  assert.equal(build(c, 0, 0, 'rail'), '')
  c.freq = 7
  const start = structuredClone(c)
  forecast(c)
  assert.deepEqual(start, c)
  tick(c)
  assert.equal(c.course.streak, 1)
  const restored = copy(c)
  tick(restored)
  tick(restored)
  assert.equal(restored.course.won, 3)
  restored.freq = 1
  tick(restored)
  assert.equal(copy(restored).course.won, 3)
  c.freq = 1
  tick(c)
  assert.equal(c.course.streak, 0)
})
test('the harbor trip can finish without advancing time or changing the budget for a medal', () => {
  const c = startCourse('port')
  assert.equal(c.m, 13)
  assert.equal(c.freight.shipped, 103)
  const s = assess(c)
  const letter = offers(c, s).find((o) => o.type === 'park')
  assert(accept(c, s, codeFor(letter)))
  const site = project(c, s).sites[0]
  assert.equal(build(c, site.x, site.z, letter.type), '')
  assert(meet(c, assess(c), letter))
  for (let id of ['hall', 'desk', 'car', 'bay']) assert(addStamp(c, id))
  assert(!awardPort(c))
  const money = c.money
  c.freight.shifts = 1
  assert(awardPort(c))
  assert(!awardPort(c))
  assert.equal(c.money, money)
  assert.equal(copy(c).course.won, 13)
  assert(journal(c, assess(c)).complete)
})
test('malformed progress and dangling port courses are refused before import', () => {
  for (const data of [
    { id: 'invalid', start: 0 },
    { id: 'port', start: 0 },
    { id: 'rush', start: 0, streak: 3, won: 0 },
    { id: 'block', start: 45 },
    { id: 'block', start: 0, won: -1 }
  ]) {
    const c = create()
    c.course = data
    assert.throws(() => encodeCity(c), /Invalid city/)
  }
})
