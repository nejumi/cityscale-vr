import { assess, key, gate } from './sim.js'
import { roadCost, upkeep } from './commute.js'

// Road improvements preserve station, bus, grid and commuter graph identities.
// Quotes are only valid for the city state against which they were computed.
export function roadList(c, s) {
  return Object.values(c.map)
    .filter((b) => b.t === 'road' && key(b.x, b.z) !== gate)
    .map((b) => ({ lot: b, m: s.info[key(b.x, b.z)] }))
    .filter(({ lot, m }) => m.ok || lot.arterial)
    .sort((a, b) => b.m.delay - a.m.delay || b.m.flow - a.m.flow || a.lot.z - b.lot.z || a.lot.x - b.lot.x)
}
export function roadQuote(c, s, id) {
  const lot = c.map[id],
    now = s.info[id]
  if (lot?.t !== 'road' || id === gate || (!now.ok && !lot.arterial)) return null
  const restore = !!lot.arterial
  const cost = restore ? 0 : roadCost
  const map = { ...c.map, [id]: { ...lot } }
  if (restore) delete map[id].arterial
  else map[id].arterial = true
  const future = assess({ ...c, map, money: c.money - cost })
  let spill = 0,
    worst = null
  for (const k in map) {
    if (k === id || map[k].t !== 'road') continue
    const change = (future.info[k].cong || 0) - (s.info[k].cong || 0)
    if (change > spill) {
      spill = change
      worst = map[k]
    }
  }
  return {
    id,
    lot,
    restore,
    cost,
    maintenance: restore ? -upkeep : upkeep,
    now,
    next: future.info[id],
    future,
    spill,
    worst,
    month: c.m
  }
}
export function commitRoad(c, quote) {
  if (!quote || c.m !== quote.month || (c.money < quote.cost && !quote.restore)) return false
  const lot = c.map[quote.id]
  if (!lot || lot !== quote.lot || lot.t !== 'road' || quote.id === gate || !!lot.arterial !== quote.restore)
    return false
  c.money -= quote.cost
  if (quote.restore) delete lot.arterial
  else lot.arterial = true
  return true
}
export function roadPage(c, s, offset, improved) {
  const all = roadList(c, s)
  const kept = all.filter(({ lot }) => lot.arterial)
  const active = improved && kept.length > 0
  const rows = active ? kept : all
  const start = Math.max(0, Math.min(offset, 6 * Math.max(0, Math.ceil(rows.length / 6) - 1)))
  const count = kept.length
  return {
    active,
    start,
    count,
    cost: count * upkeep,
    previous: start > 0,
    next: start + 6 < rows.length,
    total: rows.length,
    rows: rows.slice(start, start + 6)
  }
}
