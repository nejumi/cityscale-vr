// The terminal uses the same connected rail topology as passenger trains.
// All quantities are material units per simulated month. One reserved train
// path on the dispatch board represents space for six of those units.
import { network } from './transit.js'

export const port = { x: 6, z: 8 }
export const portKey = '6,8'
export const trainPayload = 6,
  pathLimit = 10,
  depotRange = 4.6,
  license = 1650
export const buffers = [0, 12, 24, 48, 96, 120]
export const targetUnits = 100
export function openFreight() {
  return { trains: 2, reserve: 24, shipped: 0, profit: 0 }
}

export function freight(c, tracks, factories, materials, supply, climate) {
  const book = c.freight
  const market = Math.round(46 * climate.demand)
  const f = {
    market,
    sales: 0,
    cost: 0,
    net: 0,
    loads: 0,
    room: 0,
    output: 0,
    available: 0,
    handling: 0,
    paths: 0,
    depots: [],
    status: 'closed'
  }
  if (!book) return f
  const graph = network(tracks),
    dock = graph.id(port)
  f.paths = Math.min(book.trains, pathLimit - c.freq)
  f.room = trainPayload * f.paths
  f.available = Math.max(0, c.stock + materials - book.reserve)
  f.cost = book.trains ? 28 + 12 * book.trains : 0
  f.net = -f.cost
  f.status = book.trains ? 'network' : 'off'
  if (dock === undefined) return f
  // Search from the port once. Factories can use a station within the
  // same radius passengers can walk. Never count the same plant twice.
  const accessible = new Map()
  for (const i of graph.destinations(dock)) {
    const point = graph.nodes[i]
    accessible.set(point.x + point.z * 64, { point, i, workers: 0 })
  }
  const depots = []
  for (const a of factories) {
    if (!a.n) continue
    let best = depotRange ** 2,
      pick
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const d = i * i + j * j
        if (d >= best) continue
        const stop = accessible.get(a.x + i + (a.z + j) * 64)
        if (stop) {
          best = d
          pick = stop
        }
      }
    if (!pick) continue
    if (!pick.workers) depots.push(pick)
    pick.workers += a.n
  }
  for (const depot of depots) {
    const route = graph.route(dock, depot.i)
    depot.route = route
    depot.output = Math.floor((depot.workers * supply) / 30)
    depot.unitCost = 4 + Math.round(route.length * 0.4) + route.changes * 3
    depot.stops = route.stops.map((i) => graph.nodes[i]).reverse()
    f.output += depot.output
  }
  depots.sort((a, b) => a.unitCost - b.unitCost || a.i - b.i)
  for (const depot of depots) {
    // This is one municipal export contract, shared by the whole network.
    // Shorter hauls load first. Each shipped unit also uses its onward links.
    const load = Math.min(depot.output, Math.min(f.room, f.available) - f.loads)
    depot.load = load
    f.loads += load
    f.handling += load * depot.unitCost
    for (const segment of depot.route.segments) {
      const t = tracks[segment]
      t.freight = (t.freight || 0) + load
    }
  }
  f.depots = depots
  f.sales = f.loads * market
  f.cost += f.handling
  f.net = f.sales - f.cost
  if (book.trains) f.status = !f.paths ? 'slots' : !f.output ? 'factory' : !f.available ? 'reserve' : 'active'
  return f
}
