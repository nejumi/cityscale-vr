// A station can have two platforms. East–west trains run at 7 m, north–south
// trains at 14 m. Changing level incurs a transfer, staying on the same line does not.
// Keep only numeric indices in the topology cache so no city can inherit another's loads.
const slot = (x, z) => x + 64 * z
let previous
const links = new WeakMap()
export function network(tracks) {
  const ready = links.get(tracks)
  if (ready) return ready
  const signature = tracks.map((t) => slot(t.a.x, t.a.z) + ':' + slot(t.b.x, t.b.z)).join('/')
  if (previous?.signature === signature) {
    links.set(tracks, previous)
    return previous
  }
  const nodes = [],
    ids = new Map(),
    adj = []
  function add({ x, z }) {
    const k = slot(x, z)
    if (!ids.has(k)) {
      ids.set(k, nodes.length)
      nodes.push({ x, z })
      adj.push([])
    }
    return ids.get(k)
  }
  const ends = tracks.map((t, i) => {
    const a = add(t.a),
      b = add(t.b),
      axis = t.dx ? 0 : 1
    adj[a].push({ to: b, i, axis, d: t.len })
    adj[b].push({ to: a, i, axis, d: t.len })
    return [a, b]
  })
  const nearby = new Map()
  function access(x, z) {
    const k = slot(x, z)
    if (nearby.has(k)) return nearby.get(k)
    const list = []
    if (nodes.length < 80) {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i],
          d = (n.x - x) ** 2 + (n.z - z) ** 2
        if (d < 4.6 ** 2) list.push({ i, d: Math.sqrt(d) })
      }
    } else {
      for (let u = -4; u <= 4; u++)
        for (let v = -4; v <= 4; v++) {
          if (u * u + v * v >= 4.6 ** 2) continue
          const i = ids.get(slot(x + u, z + v))
          if (i !== undefined) list.push({ i, d: Math.sqrt(u * u + v * v) })
        }
    }
    list.sort((a, b) => a.d - b.d || a.i - b.i)
    if (list.length > 5) list.length = 5
    nearby.set(k, list)
    return list
  }
  const trees = new Map()
  function from(start) {
    if (trees.has(start)) return trees.get(start)
    const tree = paths(adj, start)
    // Bound the cache even on maps where almost every street has a station.
    if (trees.size >= 64) trees.delete(trees.keys().next().value)
    trees.set(start, tree)
    return tree
  }
  function route(a, b) {
    if (a === b || a == null || b == null || !nodes[a] || !nodes[b]) return null
    const tree = from(a)
    let state = tree.best[b]
    if (state < 0) return null
    const stops = [b],
      segments = [],
      cost = tree.distance[state]
    let changes = 0,
      length = 0
    while (tree.via[state] >= 0) {
      const edge = tree.via[state],
        prev = tree.prev[state]
      segments.push(edge)
      length += tracksLength[edge]
      if (tree.via[prev] >= 0 && (state & 1) !== (prev & 1)) changes++
      state = prev
      stops.push(state >> 1)
    }
    return { stops: stops.reverse(), segments: segments.reverse(), changes, length, cost }
  }
  const tracksLength = tracks.map((t) => t.len)
  function commute(home, work) {
    let origin,
      destination,
      best = Infinity
    const fromStops = access(home.x, home.z),
      toStops = access(work.x, work.z)
    if (!fromStops.length || !toStops.length) return null
    for (const start of fromStops) {
      const tree = from(start.i)
      for (const target of toStops) {
        const state = tree.best[target.i]
        if (state < 0 || start.i === target.i) continue
        const cost = tree.distance[state] + (start.d + target.d) * 2.35
        if (cost < best) {
          best = cost
          origin = start.i
          destination = target.i
        }
      }
    }
    return route(origin, destination)
  }
  function destinations(start) {
    if (!nodes[start]) return []
    const tree = from(start)
    return nodes
      .map((_, i) => i)
      .filter((i) => i !== start && tree.best[i] >= 0)
      .sort((a, b) => tree.distance[tree.best[a]] - tree.distance[tree.best[b]] || a - b)
  }
  previous = { signature, nodes, ends, destinations, id: ({ x, z }) => ids.get(slot(x, z)), commute, route }
  links.set(tracks, previous)
  return previous
}

// Dijkstra on directional arrivals. The two states at each station distinguish
// a through train from an interchange. Costs are expressed in equivalent lots.
function paths(adjacency, start) {
  const n = adjacency.length
  const distance = new Float64Array(n * 2).fill(Infinity)
  const via = new Int32Array(n * 2).fill(-1),
    prev = new Int32Array(n * 2).fill(-1)
  const best = new Int32Array(n).fill(-1)
  const queue = []
  const push = (at, d) => {
    let i = queue.length
    while (i) {
      const parent = (i - 1) >> 1
      if (queue[parent].d <= d) break
      queue[i] = queue[parent]
      i = parent
    }
    queue[i] = { at, d }
  }
  for (const state of [2 * start, 2 * start + 1]) {
    distance[state] = 0
    push(state, 0)
  }
  while (queue.length) {
    const { at, d } = queue[0],
      tail = queue.pop()
    if (queue.length) {
      let i = 0
      while (2 * i + 1 < queue.length) {
        let child = 2 * i + 1
        if (child + 1 < queue.length && queue[child + 1].d < queue[child].d) child++
        if (tail.d <= queue[child].d) break
        queue[i] = queue[child]
        i = child
      }
      queue[i] = tail
    }
    if (d !== distance[at]) continue
    const here = at >> 1
    if (best[here] === -1) best[here] = at
    for (const e of adjacency[here]) {
      const state = 2 * e.to + e.axis,
        cost = d + e.d + 0.65 + ((at & 1) !== e.axis ? 4 : 0)
      if (distance[state] <= cost) continue
      distance[state] = cost
      via[state] = e.i
      prev[state] = at
      push(state, cost)
    }
  }
  return { best, distance, via, prev }
}

export function assignRail(tracks, get, freq, fare) {
  const graph = network(tracks)
  for (const t of tracks) {
    t.capacity = freq * 34
    t.load = 0
    t.denied = 0
  }
  const totals = { riders: 0, changing: 0, denied: 0 }
  function ride(home, work, count) {
    if (!tracks.length) return 0
    const route = graph.commute(home, work)
    if (!route) return 0
    const preferred = Math.round(
      count * Math.max(0.06, Math.min(0.96, 0.56 + 0.065 * freq - (fare - 150) / 500 - 0.105 * route.changes))
    )
    if (!preferred) return 0
    let n = preferred
    for (const i of route.segments) n = Math.min(n, tracks[i].capacity - tracks[i].load)
    for (const [j, i] of route.segments.entries()) {
      const t = tracks[i]
      t.load += n
      if (t.load === t.capacity) t.denied += preferred - n
      const [entry, exit] = route.stops[j] === graph.ends[i][0] ? [t.a, t.b] : [t.b, t.a]
      if (j === 0) get(entry).riders = (get(entry).riders || 0) + n
      if (j === route.segments.length - 1) get(exit).riders = (get(exit).riders || 0) + n
      else if (t.dx !== tracks[route.segments[j + 1]].dx) get(exit).transfers = (get(exit).transfers || 0) + n
    }
    totals.riders += n
    if (route.changes) totals.changing += n
    totals.denied += preferred - n
    return n
  }
  return { ride, totals }
}

// The same service reports feed the desktop dispatch desk and the XR panel.
export const occupancy = (t) => t.load / t.capacity
export const sectionTint = (t) =>
  occupancy(t) >= 1 ? '#fa8274' : occupancy(t) >= 0.65 ? '#ffca6f' : '#5ce8c2'
export const busyFirst = (tracks) =>
  tracks.slice().sort((a, b) => b.denied - a.denied || occupancy(b) - occupancy(a) || b.len - a.len)

// A visual train runs the whole length of a straight line in either direction.
// These times are in view seconds, independent of the municipal month.
export function runningTime(distance) {
  return Math.max(Math.sqrt(distance * 5.1), (distance * Math.PI) / 31)
}
export function corridors(tracks, unit) {
  const graph = network(tracks)
  const starts = new Map(),
    ends = new Set()
  for (const [i, t] of tracks.entries()) {
    const [a, b] = graph.ends[i]
    starts.set(2 * a + t.dx, i)
    ends.add(2 * b + t.dx)
  }
  const result = []
  const owner = new Int32Array(tracks.length)
  const buffers = new Int8Array(tracks.length)
  for (const [key, first] of starts) {
    if (ends.has(key)) continue
    const { a, dx, dz } = tracks[first]
    const stops = []
    let index = first,
      total = 0,
      seconds = 0,
      last
    while (index !== undefined) {
      owner[index] = result.length
      const length = tracks[index].len * unit
      const travel = runningTime(length)
      stops.push({ index, start: total, length, travel, seconds })
      seconds += travel + 4
      total += length
      last = index
      index = starts.get(2 * graph.ends[index][1] + dx)
    }
    buffers[first] |= 1
    buffers[last] |= 2
    result.push({ x: a.x * unit, z: a.z * unit, dx, dz, total, seconds, stops })
  }
  return { lines: result, owner, buffers }
}
export function trainOffset(line, time) {
  const cycle = time % (2 * line.seconds)
  const cursor = cycle > line.seconds ? 2 * line.seconds - cycle : cycle
  // The first and last 2 s of each direction form the terminal dwell.
  const stops = line.stops
  let lo = 0,
    hi = stops.length
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1
    if (stops[mid].seconds <= cursor) lo = mid
    else hi = mid
  }
  const leg = stops[lo]
  const f = Math.max(0, Math.min(1, (cursor - leg.seconds - 2) / leg.travel))
  return leg.start + leg.length * (0.5 - 0.5 * Math.cos(Math.PI * f))
}
