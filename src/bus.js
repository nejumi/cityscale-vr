// A connected bus stop can use a curb on any side of its lot. Prefer a
// straight segment with room to pull up, then a street running east-west.
export function busCurb(city, stop, net) {
  const street = (x, z) => {
    const b = city.map[x + ',' + z]
    return b?.t === 'road' && (!net || net.has(b)) ? b : null
  }
  for (const [i, j] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0]
  ]) {
    const x = stop.x + i,
      z = stop.z + j
    const r = street(x, z)
    if (r && street(x + j, z + i) && street(x - j, z - i)) return r
  }
  return (
    street(stop.x + 1, stop.z) ||
    street(stop.x, stop.z + 1) ||
    street(stop.x - 1, stop.z) ||
    street(stop.x, stop.z - 1)
  )
}

export const busFare = 160,
  seats = 18,
  regularBuses = 3
// Grow one search frontier from every stop over the live road graph. Joining
// the closest frontiers first gives the minimum-length tree without a dense
// all-pairs table. Two stops facing the same curb share one interchange.
export function busNetwork(city, net, stops, get, frequency = regularBuses) {
  const nodes = [],
    served = new Map(),
    wave = new Map(),
    q = []
  const report = { byBus: 0, busChanges: 0, busDenied: 0, busRuns: 0 }
  for (const stop of stops) {
    const road = busCurb(city, stop, net)
    if (!road) continue
    get(stop).curb = road
    let v = wave.get(road)
    if (!v) {
      const id = nodes.length
      nodes.push({ stop, edges: [], parent: null, depth: 0 })
      v = { id, d: 0, prev: null }
      wave.set(road, v)
      q.push(road)
    }
    served.set(stop, v.id)
  }
  const lines = [],
    edges = []
  if (nodes.length > 1) {
    for (let h = 0; h < q.length; h++) {
      const a = q[h],
        from = wave.get(a)
      for (const b of net.get(a)) {
        const to = wave.get(b)
        if (!to) {
          wave.set(b, { id: from.id, d: from.d + 1, prev: a })
          q.push(b)
        } else if (from.id < to.id) {
          edges.push({ a, b, i: from.id, j: to.id, length: from.d + to.d + 1 })
        }
      }
    }
    edges.sort((a, b) => a.length - b.length || a.i - b.i || a.j - b.j)
    const sets = nodes.map((_, i) => i)
    const root = (i) => {
      while (sets[i] !== i) {
        sets[i] = sets[sets[i]]
        i = sets[i]
      }
      return i
    }
    const trace = (a) => {
      const seq = []
      for (let b = a; b; b = wave.get(b).prev) seq.push(b)
      return seq
    }
    for (const { a, b, i, j, length } of edges) {
      const u = root(i),
        v = root(j)
      if (u === v) continue
      sets[u] = v
      const path = trace(a).reverse().concat(trace(b))
      const line = {
        a: nodes[i].stop,
        b: nodes[j].stop,
        path,
        len: length,
        load: 0,
        denied: 0,
        capacity: frequency * seats,
        id: lines.length + 1
      }
      lines.push(line)
      nodes[i].edges.push({ node: nodes[j], line })
      nodes[j].edges.push({ node: nodes[i], line })
      report.busRuns += Math.round((1 + length * 0.39) * frequency)
      if (lines.length === nodes.length - 1) break
    }
    const todo = [nodes[0]]
    for (let i = 0; i < todo.length; i++) {
      const v = todo[i]
      for (const e of v.edges)
        if (e.node !== v.parent) {
          e.node.parent = v
          e.node.line = e.line
          e.node.depth = v.depth + 1
          todo.push(e.node)
        }
    }
  }
  function ride(home, work, count) {
    if (!lines.length || !count) return 0
    const a = get(home),
      b = get(work)
    const access = Math.min(a.bus, b.bus)
    if (!access) return 0
    let u = nodes[served.get(a.stop)],
      v = nodes[served.get(b.stop)]
    if (!u || !v || u === v) return 0
    const legs = []
    while (u !== v) {
      if (u.depth >= v.depth) {
        legs.push(u.line)
        u = u.parent
      } else {
        legs.push(v.line)
        v = v.parent
      }
    }
    const changes = legs.length - 1
    let distance = 0
    for (const leg of legs) distance += leg.len
    const direct = Math.abs(home.x - work.x) + Math.abs(home.z - work.z)
    const penalty = Math.max(0, distance - direct - 2) * 0.026 + changes * 0.085
    const preference = Math.max(0.04, Math.min(0.94, 0.49 + frequency * 0.079) - penalty)
    const want = Math.round(count * access * preference)
    if (!want) return 0
    let carried = want
    for (const leg of legs) carried = Math.min(carried, leg.capacity - leg.load)
    for (const leg of legs) {
      leg.load += carried
      if (leg.load === leg.capacity) leg.denied += want - carried
    }
    for (const stop of [a.stop, b.stop]) get(stop).busUsers = (get(stop).busUsers || 0) + carried
    report.byBus += carried
    if (changes > 0) report.busChanges += carried
    report.busDenied += want - carried
    return carried
  }
  function finish() {
    for (const line of lines) {
      for (const b of line.path) {
        const m = get(b)
        m.busFlow = (m.busFlow || 0) + line.load
        m.busRatio = Math.max(m.busRatio || 0, line.load / line.capacity)
      }
    }
    return { busLines: lines, ...report, busIncome: Math.round((report.byBus * 40 * busFare) / 10000) }
  }
  return { ride, finish, active: lines.length > 0 }
}
