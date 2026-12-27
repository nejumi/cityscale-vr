// Resident cohorts are whole people. Demand and seats are fictional gameplay
// units. Each patient slot covers one monthly appointment.
export const services = {
  school: { base: 306, extra: 216, price: 650, upkeep: 43, power: 5, water: 4 },
  hospital: { base: 238, extra: 164, price: 820, upkeep: 57, power: 9, water: 6 }
}
export const needs = (lot, type) => Math.round(lot.n / (type === 'school' ? 6 : 9))
export const seats = (a) => services[a.t].base + (a.wing ? services[a.t].extra : 0)
const order = (a, b) => a.z - b.z || a.x - b.x
const id = (a) => a.x + ',' + a.z
const distance = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2

// A source feeds residential groups, then nearby providers feed a sink.
// Residual paths can move previously allocated places to a second facility,
// freeing the only place another street can reach. No per-person agents.
function assign(rows, sites) {
  const sink = rows.length + sites.length + 1
  const edges = Array.from({ length: sink + 1 }, () => [])
  function edge(a, b, cap) {
    const f = { to: b, left: cap, rev: edges[b].length }
    edges[a].push(f)
    edges[b].push({ to: a, left: 0, rev: edges[a].length - 1 })
    return f
  }
  const first = rows.length + 1
  for (const [i, r] of rows.entries()) {
    r.inlet = edge(0, i + 1, r.need)
    for (const j of r.options) edge(i + 1, first + j, r.need)
  }
  const ends = sites.map((p, i) => edge(first + i, sink, p.capacity))
  const level = new Int32Array(sink + 1),
    next = new Int32Array(sink + 1),
    q = new Int32Array(sink + 1)
  function augment(v, take) {
    if (v === sink) return take
    const es = edges[v]
    for (; next[v] < es.length; next[v]++) {
      const e = es[next[v]]
      if (!e.left || level[e.to] !== level[v] + 1) continue
      const n = augment(e.to, Math.min(take, e.left))
      if (!n) continue
      e.left -= n
      edges[e.to][e.rev].left += n
      return n
    }
    return 0
  }
  while (true) {
    level.fill(-1)
    level[0] = 0
    let n = 1
    for (let j = 0; j < n; j++) {
      const a = q[j]
      for (const e of edges[a]) {
        if (!e.left || level[e.to] !== -1) continue
        level[e.to] = level[a] + 1
        if (e.to !== sink) q[n++] = e.to
      }
    }
    if (level[sink] === -1) break
    next.fill(0)
    while (augment(0, Infinity)) {}
  }
  for (const [i, site] of sites.entries()) site.used = site.capacity - ends[i].left
  for (const r of rows) r.detail.served = r.need - r.inlet.left
}

export function allocation(homes, facilities, field, region, type, radius, supply = 1) {
  const places = facilities.slice().sort(order)
  const indexes = new Map()
  let capacity = 0
  const sites = places.map((a, i) => {
    indexes.set(a, i)
    const p = {
      id: id(a),
      x: a.x,
      z: a.z,
      wing: !!a.wing,
      nominal: seats(a),
      capacity: Math.floor(seats(a) * supply),
      used: 0,
      nearby: 0
    }
    capacity += p.capacity
    field(a).facility = p
    return p
  })
  const rows = []
  let demand = 0,
    outside = 0
  for (const a of homes) {
    const need = needs(a, type)
    if (!need) continue
    const options = []
    for (const b of region(a)[type]) {
      if (distance(a, b) > radius ** 2) continue
      const i = indexes.get(b)
      if (i === undefined) continue
      options.push(i)
      sites[i].nearby += need
    }
    demand += need
    const detail = { need, served: 0, reachable: options.length > 0 }
    field(a)[type] = detail
    if (!options.length) {
      outside += need
      continue
    }
    options.sort((i, j) => distance(a, sites[i]) - distance(a, sites[j]) || i - j)
    rows.push({ x: a.x, z: a.z, need, options, detail, d2: distance(a, sites[options[0]]) })
  }
  if (rows.length) {
    rows.sort((a, b) => a.options.length - b.options.length || a.d2 - b.d2 || order(a, b))
    assign(rows, sites)
  }
  const served = sites.reduce((n, p) => n + p.used, 0)
  return {
    demand,
    served,
    capacity,
    sites,
    outside,
    waiting: demand - served - outside,
    rate: demand ? served / demand : 1
  }
}

export const serviceGap = (m) => (m?.reachable ? 1 - m.served / m.need : 0)

export function publicCharter(s) {
  const population = s.pop >= 6000
  const school = s.provision.school.rate >= 0.95
  const hospital = s.provision.hospital.rate >= 0.95
  const utilities = s.supply === 1 && !s.bad
  const balance = s.netCash >= 0
  return {
    population,
    school,
    hospital,
    utilities,
    balance,
    met: population && school && hospital && utilities && balance
  }
}
