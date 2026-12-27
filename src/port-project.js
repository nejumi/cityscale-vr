// Public works option. The sponsor can lay a straight extension south of
// Harbor Park, or reuse a player-built route into the dock station.
import { key, assess, types, forecast } from './sim.js'
import { portKey, port, buffers, license, openFreight } from './freight.js'
import { network } from './transit.js'
export function settings(c) {
  const { trains, reserve } = c.freight || openFreight()
  return { trains, reserve }
}
export function editSettings(draft, name, by) {
  if (name === 'trains') draft.trains = Math.max(0, Math.min(3, draft.trains + by))
  if (name === 'reserve')
    draft.reserve = buffers[Math.max(0, Math.min(buffers.length - 1, buffers.indexOf(draft.reserve) + by))]
}
export function portQuote(c, s, choice = settings(c), repair = false) {
  const { trains, reserve } = choice
  if (!Number.isInteger(trains) || trains < 0 || trains > 3 || !buffers.includes(reserve)) return null
  const q = {
    settings: { trains, reserve },
    month: c.m,
    money: c.money,
    initial: !c.freight,
    repair,
    roads: [],
    stations: [],
    spend: c.freight ? 0 : license
  }
  const map = { ...c.map }
  const line = network(s.tracks).id(port) != null
  if ((!c.freight || repair) && !line) {
    for (let z = 0; z <= port.z; z++) {
      const x = port.x,
        k = key(x, z)
      if (map[k] && map[k].t !== 'road') return { ...q, reason: 'blocked', at: { x, z } }
      if (!map[k]) {
        map[k] = { x, z, t: 'road', l: 1, n: 0, max: 1 }
        q.spend += types.road[1]
        q.roads.push(k)
      }
      if ((!z || z === port.z) && !map[k].station) {
        map[k] = { ...map[k], station: true }
        q.spend += types.rail[1]
        q.stations.push(k)
      }
    }
  }
  const freight = { ...(c.freight || openFreight()), trains, reserve }
  const next = { ...c, freight, money: c.money - q.spend, map }
  q.next = next
  q.report = assess(next)
  q.delta = q.report.netCash - s.netCash
  q.infrastructure = q.report.railCost - s.railCost + q.roads.length * types.road[2]
  if ((q.initial || repair) && !q.report.info[portKey]?.ok) q.reason = 'disconnected'
  else if (q.spend && q.spend > c.money) q.reason = 'money'
  return q
}
// Recalculate on confirmation. Never replace existing lots, even if a
// quote was left open while the player built in the proposed corridor.
export function commitPort(c, q) {
  if (!q || q.reason || q.month !== c.m || q.money !== c.money) return false
  const actual = portQuote(c, assess(c), q.settings, q.repair)
  if (
    !actual ||
    actual.reason ||
    actual.spend !== q.spend ||
    actual.initial !== q.initial ||
    actual.roads.join('|') !== q.roads.join('|') ||
    actual.stations.join('|') !== q.stations.join('|') ||
    actual.report.netCash !== q.report.netCash ||
    actual.report.cargo.loads !== q.report.cargo.loads
  )
    return false
  const { map, money, freight } = actual.next
  Object.assign(c, { map, money, freight })
  return true
}
export function portYear(c, q) {
  if (!q?.next) return null
  const a = forecast(c),
    b = forecast(q.next)
  return {
    shipments: b.shipped,
    net: b.freightNet,
    treasury: b.money,
    change: b.money - a.money,
    stock: b.stock,
    low: b.low
  }
}
