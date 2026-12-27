// These optional scenarios use ordinary city data. Only the date of the
// award and (for rush hour) an unbroken run of months are extra save state.
export const courseIds = ['block', 'port', 'rush']
export const starterSites = [
  ['road', -7, 0],
  ['power', -12, -1],
  ['water', -10, -1],
  ['i', -11, 1],
  ['r', -7, 1],
  ['park', -7, -1]
]
export function firstBlock(c, s) {
  const linked = new Set()
  for (const [k, a] of Object.entries(c.map)) {
    if (!s.info[k]?.ok) continue
    if (a.t === 'road' && a.z === 0 && a.x <= -8) continue
    linked.add(a.t)
  }
  return [...starterSites.map(([t]) => linked.has(t)), s.pop > 0 && s.supply === 1]
}
export const morningGoals = (c, s) => [
  s.pop >= 1000,
  s.riders >= 270,
  s.delayMinutes <= 15,
  s.netCash > 0 && c.money >= 0
]
export const portGoals = (c) => [
  (c.freight?.shifts || 0) > 0,
  Object.keys(c.stamps || {}).length >= 4,
  !!c.letters?.length
]
// Call only once per settled month. The comparison at closing uses the
// commuting and fiscal figures that actually generated the month's cash.
export function settleCourse(c, report, next) {
  const a = c.course
  if (!a || a.won !== undefined) return
  if (a.id === 'rush') {
    a.streak = morningGoals(c, report).every(Boolean) ? a.streak + 1 : 0
    if (a.streak === 3) a.won = c.m
  }
  if (a.id === 'block' && firstBlock(c, next).every(Boolean)) a.won = c.m
  awardPort(c)
}
// A field trip can be completed with the clock paused.
export function awardPort(c) {
  const a = c.course
  if (a?.id === 'port' && a.won === undefined && portGoals(c).every(Boolean)) {
    a.won = c.m
    return true
  }
  return false
}
