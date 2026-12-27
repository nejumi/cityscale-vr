// A sanctioned event settles once, at the end of its scheduled month. All
// figures are in 10,000 yen. The production is paid for up front, including
// insurance and the evening transit allowance. No admission is charged twice.
import { network } from './transit.js'
export const programs = [
  { seats: 600, price: 186, min: 350 },
  { seats: 1600, price: 559, min: 1600 },
  { seats: 3600, price: 1298, min: 4700 }
]
export const guestIncome = (n) => Math.floor((n * 435) / 1000)
export const cover = (type) => Math.ceil((programs[type].price * 1000) / 435)
export const festivalDate = (c, summer = false) => c.m + 2 + (summer ? (7 - ((c.m + 2) % 12) + 12) % 12 : 0)
export const untilBooking = (c, date = festivalDate(c)) =>
  Math.max(0, (c.festival?.last?.date ?? -12) + 12 - date)
export function authorize(c, s, type, summer = false) {
  const date = festivalDate(c, summer)
  const plan = programs[type]
  if (
    !Number.isInteger(type) ||
    !plan ||
    c.festival?.booking ||
    untilBooking(c, date) ||
    s.pop < plan.min ||
    c.money < plan.price
  )
    return false
  c.festival ??= {}
  c.festival.booking = { type, date }
  c.money -= plan.price
  return true
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const venue = { x: 7, z: 0 }
const key = (a) => a.x + ',' + a.z
const access = 3.1
// Reserve part of each link for ordinary evening passengers using its
// measured morning flow. Every arrival consumes a seat on every leg of the
// journey, with one pass from the destination through the railway network.
export function arrivalRoutes(c, s) {
  const graph = network(s.tracks)
  const terminals = graph.nodes.map((loc, id) => ({ id, d: dist(loc, venue) })).filter((a) => a.d <= access)
  terminals.sort((a, b) => a.d - b.d || a.id - b.id)
  const bay = terminals[0]?.id
  const entry = new Map()
  if (bay !== undefined) {
    for (const id of graph.destinations(bay)) {
      const n = graph.nodes[id]
      entry.set(key(n), { id, people: 0 })
    }
  }
  const reserve = (t) => Math.max(0, t.capacity - Math.ceil(t.load * 0.55)) * 3
  const seats = s.tracks.map(reserve)
  let walk = 0,
    residents = 0,
    rail = 0,
    possible = 0
  const interest = 0.31 + s.happiness * 0.0035
  for (const a of Object.values(c.map)) {
    if (a.t !== 'r' || !a.n || !s.info[key(a)]?.ok) continue
    const demand = Math.round(a.n * interest)
    residents += demand
    if (dist(a, venue) < 5.65) {
      walk += demand
      continue
    }
    if (!entry.size) continue
    let best = 4.6 * 4.6,
      chosen
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const d = i * i + j * j
        if (d >= best) continue
        const candidate = entry.get(a.x + i + ',' + (a.z + j))
        if (candidate) {
          best = d
          chosen = candidate
        }
      }
    if (chosen) chosen.people += demand
  }
  for (const point of entry.values()) {
    if (!point.people) continue
    const path = graph.route(bay, point.id)
    let count = point.people
    possible += count
    for (const i of path.segments) count = Math.min(count, seats[i])
    for (const i of path.segments) seats[i] -= count
    rail += count
  }
  let shuttles = 0
  for (const line of s.busLines) {
    if (dist(line.a, venue) <= access !== dist(line.b, venue) <= access) shuttles += reserve(line)
  }
  const bus = Math.min(residents - walk - rail, shuttles)
  let lanes = 0
  for (const a of Object.values(c.map)) {
    if (a.t !== 'road' || !s.info[key(a)]?.ok || dist(a, venue) > 2.35) continue
    const m = s.info[key(a)]
    lanes = Math.max(lanes, Math.round((a.arterial ? 619 : 342) * (1 - 0.62 * m.cong)))
  }
  const coach = Math.min(lanes, residents - walk - rail - bus)
  return { residents, walk, rail, bus, coach, missing: possible - rail }
}
export function turnout(c, s, type, route = arrivalRoutes(c, s)) {
  const spec = programs[type]
  // Regional publicity attracts visitors arriving directly by sea.
  const outside = Math.round(s.tourists * [2.3, 3.8, 7.4][type])
  const demand = route.residents + outside
  const arrival = route.walk + route.rail + route.bus + route.coach + outside
  // Public utilities cover their existing customers first. The base booking
  // includes facilities for 160 guests, larger crowds need more headroom.
  const power = 160 + Math.max(0, s.power - s.electric) * 23
  const water = 160 + Math.max(0, s.water - s.aqua) * 24
  const guests = Math.min(spec.seats, arrival, power, water)
  const sales = guestIncome(guests)
  return {
    type,
    date: c.m,
    demand,
    ...route,
    outside,
    arrival,
    power,
    water,
    guests,
    sales,
    net: sales - spec.price
  }
}
export function closeShow(c, result) {
  const book = c.festival?.booking
  if (!book || !result || book.date !== result.date || book.type !== result.type || c.m !== book.date + 1)
    return false
  const f = c.festival
  f.last = { type: book.type, date: book.date, guests: result.guests }
  f.record = Math.max(f.record || 0, result.guests)
  f.editions = (f.editions || 0) + 1
  delete f.booking
  return true
}
