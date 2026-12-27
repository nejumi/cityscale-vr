import { assess, tick } from './sim.js'
import { plantType, plants } from './power.js'

export function powerSites(c) {
  return Object.entries(c.map)
    .filter(([, a]) => a.t === 'power')
    .sort(([, a], [, b]) => a.z - b.z || a.x - b.x)
}
export function proposal(c, s, id, type) {
  const a = c.map[id]
  if (a?.t !== 'power' || !s.info[id]?.ok || !['compact', 'wind'].includes(type) || plantType(a) === type)
    return null
  const price = plants[type].cost
  return {
    id,
    site: a,
    from: plantType(a),
    type,
    month: c.m,
    source: s,
    price,
    after: c.money - price,
    monthly: plants[type].upkeep - plants[plantType(a)].upkeep
  }
}
export function refit(c, s, bid) {
  if (!bid || bid.site !== c.map[bid.id] || bid.source !== s || bid.month !== c.m) return false
  const q = proposal(c, s, bid.id, bid.type)
  if (!q || q.from !== bid.from || q.price !== bid.price || q.after < 0) return false
  replaceUnit(c, q)
  return true
}

function replaceUnit(c, q) {
  c.money -= q.price
  const a = c.map[q.id]
  a.generator = q.type
  if (q.type === 'wind') a.charge = 0
  else delete a.charge
}

// A UI can advance this generator at most one simulated month per frame.
// The preview follows the real city including new housing, rail demand,
// battery carryover and any events already on the calendar.
export function* powerOutlook(source, bid = null) {
  const c = structuredClone(source)
  if (bid) replaceUnit(c, bid)
  let s = assess(c)
  const year = []
  for (let i = 0; i < 12; i++) {
    const { demand, output, released, after, shortage, kept, renewable, capacity } = s.grid
    year.push({ m: c.m, demand, output, released, after, shortage, kept, renewable, capacity })
    yield i
    s = tick(c, s)
  }
  return {
    year,
    money: c.money,
    pop: s.pop,
    happiness: s.happiness,
    deficits: year.filter((a) => a.shortage > 0).length
  }
}

export function gridSession(c, s, id, mode = 'current') {
  const list = powerSites(c)
  const index = Math.max(
    0,
    list.findIndex(([k]) => k === id)
  )
  const [selected, site] = list[index] || []
  const connected = !!s.info[selected]?.ok
  const bid = proposal(c, s, selected, mode)
  const selectedMode = bid ? mode : 'current'
  const run = powerOutlook(c, bid)
  const d = { list, index, id: selected, site, connected, bid, mode: selectedMode, source: s, result: null }
  // Create the isolated city now, even if the player changes their mind on
  // the next frame. Omit all work for empty cities.
  let step = site ? run.next() : { done: true }
  d.advance = () => {
    if (step.done) return false
    step = run.next()
    if (step.done) d.result = step.value
    return !step.done
  }
  return d
}
