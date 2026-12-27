import { dispatch, finishPower, plantExpense, emission } from './power.js'
import { allocation, services, publicCharter, serviceGap } from './public-services.js'
import { turnout, closeShow } from './harbor-fest.js'
import { settleCourse } from './assignments.js'
import { freight } from './freight.js'
import { distribute, upkeep } from './commute.js'
import { busNetwork, regularBuses } from './bus.js'
import { assignRail } from './transit.js'
import { tr, lang } from './i18n.js'
// Coordinates are city lots. Currency is in 10,000 yen.
export const L = 24,
  xmin = -39,
  xmax = 10,
  zmin = -25,
  zmax = 25
export const limit = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
export const key = (x, z) => x + ',' + z
export const coast = (z) => (z < -7 ? 10 : z < -4 ? 9 : z <= 3 ? 7 : z <= 6 ? 8 : z <= 8 ? 6 : 4)
export const land = (x, z) =>
  z >= zmin &&
  z <= zmax &&
  x >= xmin &&
  x <= coast(z) &&
  !(x < -32 && z > 19) &&
  !(x < -9 && x > -16 && z > 16)
export const dirs = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1]
]
export const gate = '-39,0'
function buildTypes() {
  const types = {
    look: [tr('調査'), 0, 0, '#6edee2', tr('区画の状態と地価を確認')],
    road: [tr('道路'), 40, 2, '#d2d6d9', tr('市外とつなぐ。ドラッグで延長')],
    r: [tr('住宅'), 95, 1, '#82d68a', tr('住民を呼び込む。職場と緑地が必要')],
    c: [tr('商業'), 145, 2, '#6dc5ff', tr('雇用と買い物の場。近隣人口が重要')],
    i: [tr('工業'), 180, 3, '#f4b859', tr('雇用と製品を供給。周囲の環境に影響')],
    park: [tr('公園'), 200, 14, '#a1dc76', tr('半径4区画の地価と住み心地を改善')],
    power: [tr('発電所'), 1100, 85, '#ffbc66', tr('電力を380供給。周辺に排煙')],
    water: [tr('浄水場'), 800, 55, '#63d8f5', tr('水道を360供給')],
    school: [tr('学校'), 980, 68, '#fcdf8e', tr('半径6区画で教育と住宅需要を改善')],
    hospital: [tr('病院'), 1200, 88, '#ff8885', tr('半径7区画の健康を改善')],
    bus: [tr('バス停'), 340, 22, '#bbacf8', tr('停留所を2か所以上接続して通勤を分散')],
    rail: [tr('高架駅'), 900, 35, '#69f1df', tr('同じ直線道路に2駅以上で自動開通')],
    up: [tr('高密度化'), 420, 0, '#f3cf88', tr('容積上限を上げる。需要と資材で建て替え')],
    del: [tr('撤去'), 35, 0, '#fc907e', tr('建物や道路を取り除く')]
  }
  types.hall = [tr('市庁舎'), 0, 0, '#ffd09d', tr('正面玄関からロビーと市長執務室へ')]
  return types
}
export let types = buildTypes()
export const tools = Object.keys(types).filter((t) => t !== 'hall')
export const zoned = (t) => ['r', 'c', 'i'].includes(t)
export const volume = { r: [0, 12, 60, 142, 264], c: [0, 10, 34, 80, 144], i: [0, 36, 70, 110, 168] }
export const cap = (b) => volume[b.t]?.[b.l] || 0
export const near = (c, x, z) => dirs.map(([a, b]) => c.map[key(x + a, z + b)]).filter(Boolean)
export const rand = (x, z, k = 0) => {
  let n = Math.sin(x * 132.76 + z * 78.31 + k * 46.52) * 43758.545
  return n - Math.floor(n)
}
export const at = (c, x, z) => c.map[key(x, z)]
export const now = (m) =>
  lang === 'ja'
    ? 2027 + Math.floor(m / 12) + tr('年') + ((m % 12) + 1) + tr('月')
    : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m % 12] +
      ' ' +
      (2027 + Math.floor(m / 12))
export const area = Array.from({ length: zmax - zmin + 1 }, (_, i) =>
  Array.from({ length: xmax - xmin + 1 }, (_, j) => Number(land(j + xmin, i + zmin))).reduce((a, b) => a + b)
).reduce((a, b) => a + b)
export function cityName(s) {
  const str = String(s ?? '')
    .normalize('NFC')
    .trim()
  return /^[\p{L}\p{M}\p{N}ー・々 \u3000-]{1,10}$/u.test(str) ? str : ''
}
export function migrate(c) {
  c.busFreq ??= regularBuses
  c.name = cityName(c.name) || tr('潮見市')
  if (!c.expanded) {
    for (let x = xmin; x < -13; x++) c.map[key(x, 0)] = { x, z: 0, l: 1, n: 0, t: 'road', main: true }
    c.expanded = 1
  }
  return c
}
export function create(empty = false) {
  let c = {
    v: 1,
    m: 0,
    money: empty ? 21000 : 12500,
    fare: 180,
    freq: 4,
    stock: empty ? 16 : 30,
    tax: [9, 10, 10],
    loan: 0,
    map: {},
    history: [],
    news: '',
    medal: 0
  }
  const put = (x, z, t, l = 1) => {
    let b = { x, z, t, l, n: 0 }
    b.n = Math.round(cap(b) * (0.62 + 0.27 * rand(x, z)))
    c.map[key(x, z)] = b
  }
  for (let x = xmin; x <= (empty ? -8 : 6); x++) put(x, 0, 'road')
  if (empty) {
    put(-9, 1, 'hall')
    return migrate(c)
  }
  for (let z = -6; z <= 6; z++)
    for (let x = -9; x <= 6; x++) {
      if ((z < -3 && x < -6) || (z > 3 && x < -6) || (z > 3 && x > 3)) continue
      if (x % 3 === 0 || z % 3 === 0) {
        put(x, z, 'road')
        continue
      }
      const d = Math.hypot(x - 1, z + 1),
        n = rand(x, z, 5)
      if (d > 5 && n < 0.37) continue
      const t = x < -6 || (z === -5 && x < 0) ? 'i' : (d < 3.7 && n < 0.65) || n < 0.16 ? 'c' : 'r'
      let l = d < 2.1 ? 3 : d < 4.3 && n > 0.22 ? 2 : 1
      put(x, z, t, l)
    }
  for (let [x, z, t, l] of [
    [-8, -2, 'power'],
    [-8, -1, 'i', 2],
    [-7, 2, 'water'],
    [-8, 1, 'i', 2],
    [-7, -2, 'i', 2],
    [-4, -4, 'i', 2],
    [-2, -1, 'school'],
    [4, 2, 'hospital'],
    [1, 1, 'park'],
    [2, 1, 'park'],
    [-4, 2, 'park'],
    [4, -4, 'park'],
    [1, -4, 'park'],
    [5, 1, 'park'],
    [1, -1, 'c', 4],
    [-1, -2, 'c', 3],
    [2, -2, 'r', 3],
    [-1, 1, 'c', 2],
    [4, -1, 'c', 1],
    [5, -1, 'c', 2],
    [2, 2, 'r', 2],
    [-5, -1, 'bus'],
    [2, -1, 'bus'],
    [4, 1, 'c'],
    [5, -2, 'r', 2],
    [4, -2, 'c', 2],
    [-5, 4, 'r', 2],
    [-5, 5, 'r'],
    [-2, 2, 'r', 3],
    [-1, 2, 'r', 2],
    [2, 4, 'r', 2],
    [1, 4, 'r', 2],
    [-2, -2, 'r', 3],
    [-4, -2, 'r', 3],
    [-5, -2, 'r', 2],
    [-4, 4, 'r'],
    [-4, 1, 'r', 2]
  ])
    put(x, z, t, l)
  put(1, 2, 'hall')
  for (let x of [-6, 0, 6]) at(c, x, 0).station = true
  return migrate(c)
}
export function quote(c, x, z, t) {
  let b = at(c, x, z)
  if (!land(x, z)) return tr('海上・市域外です')
  if (t === 'look') return 0
  if (b?.t === 'hall') return tr('市庁舎は保護されています')
  if (key(x, z) === gate) return tr('市外への出入口は保護されています')
  if (t === 'del' && !b) return tr('空き地です')
  if (t === 'rail') {
    if (b?.t !== 'road' || b.station) return tr('駅のない道路を選んでください')
  } else if (t === 'up') {
    if (!b || !zoned(b.t)) return tr('住宅・商業・工業を選んでください')
    if ((b.max || b.l) >= 4) return tr('すでに最高密度です')
  } else if (t !== 'del' && b) return tr('既存の区画です。先に撤去してください')
  let price = types[t][1] * (t === 'up' ? b.max || b.l : 1)
  if (price > c.money && t !== 'del') return tr('資金が足りません')
  return price
}
export function build(c, x, z, t) {
  let cost = quote(c, x, z, t)
  if (typeof cost === 'string') return cost
  let k = key(x, z)
  if (t === 'look') return ''
  c.money -= cost
  if (t === 'del' && c.map[k]?.station) delete c.map[k].station
  else if (t === 'del') delete c.map[k]
  else if (t === 'rail') c.map[k].station = true
  else if (t === 'up') c.map[k].max = (c.map[k].max || c.map[k].l) + 1
  else c.map[k] = { x, z, t, l: zoned(t) ? 0 : 1, max: 1, n: 0 }
  return ''
}
const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2)
export const serviceRadii = { park: 4, school: 6, hospital: 7, bus: 5 }
export const reach = (a, b, r) => limit(1.2 - dist(a, b) / r)
const coverage = (b, group, r) => group.reduce((m, a) => Math.max(m, reach(a, b, r)), 0)
function roads(c, tiles) {
  const root = c.map[gate],
    q = [root],
    net = new Map([[root, []]])
  for (let i = 0; i < q.length; i++) {
    let a = q[i]
    for (let b of near(c, a.x, a.z))
      if (b.t === 'road') {
        if (!net.has(b)) {
          net.set(b, [])
          q.push(b)
        }
        net.get(a).push(b)
      }
  }
  let info = {}
  for (let a of tiles) {
    let street = a.t === 'road' ? (net.has(a) ? a : null) : near(c, a.x, a.z).find((b) => net.has(b))
    info[key(a.x, a.z)] = { street, flow: 0, ok: !!street }
  }
  return { net, info }
}
// Multi-destination commute assignment on the actual road graph. Each workplace has finite slots.
export function lines(c, info) {
  const stations = Object.values(c.map).filter((b) => b.station && info[key(b.x, b.z)].ok)
  let tracks = []
  for (let a of stations)
    for (let [dx, dz] of [
      [1, 0],
      [0, 1]
    ]) {
      for (let i = 1; ; i++) {
        let b = at(c, a.x + dx * i, a.z + dz * i)
        if (b?.t !== 'road') break
        if (b.station) {
          tracks.push({ a, b, dx, dz, len: i })
          break
        }
      }
    }
  return tracks
}
function journeys(net, get, res, work, tracks, c, service) {
  let routes = [],
    trips = 0,
    km = 0
  // Search outwards in road order, stopping when all slots or commuters
  // have been assigned. Preserves tie order without repeatedly sorting jobs.
  let jobs = new Map(),
    left = new Map(),
    open = 0
  for (let w of work)
    if (w.n) {
      let r = get(w).street
      if (!jobs.has(r)) jobs.set(r, [])
      jobs.get(r).push(w)
      left.set(w, w.n)
      open += w.n
    }
  const rail = assignRail(tracks, get, c.freq, c.fare)
  for (let a of res) {
    if (!open) break
    let need = Math.round(a.n * 0.52)
    if (!need) continue
    const start = get(a).street,
      q = [start],
      prev = new Map([[start, null]])
    for (let j = 0; j < q.length && need && open; j++) {
      let street = q[j]
      for (let w of jobs.get(street) || []) {
        if (!left.get(w)) continue
        const count = Math.min(left.get(w), need)
        left.set(w, left.get(w) - count)
        need -= count
        trips += count
        open -= count
        const train = rail.ride(a, w, count)
        const bus = service.ride(a, w, count - train)
        const traffic = count - train - bus
        let path = []
        for (let r = get(w).street; r; r = prev.get(r)) {
          get(r).flow += traffic
          km += count * L
          path.push(r)
        }
        if (path.length > 1) routes.push({ path: path.reverse(), traffic, bus })
        if (!need) break
      }
      if (need && open)
        for (let k of net.get(street))
          if (!prev.has(k)) {
            prev.set(k, street)
            q.push(k)
          }
    }
  }
  const { additional, ...roads } = distribute(net, get, routes)
  return {
    trips,
    routes,
    ...rail.totals,
    roads,
    commute: Math.round((km + L * additional) / Math.max(1, trips))
  }
}
// Monthly tourism, energy load and regional business cycle are shared by forecasts and gameplay.
export function economy(m) {
  const phase = m % 12
  const travel = [0.81, 0.74, 1.23, 1.38, 1.32, 0.87, 1.22, 1.56, 1.07, 1.16, 0.86, 1.13][phase]
  const demand = 1 + 0.14 * Math.sin((m * Math.PI) / 18) + 0.06 * Math.sin((m * Math.PI) / 8)
  const power = [1.11, 1.08, 1, 0.94, 0.98, 1.06, 1.17, 1.24, 1.07, 0.94, 0.96, 1.09][phase]
  return { travel, demand, power, water: phase === 7 ? 1.21 : phase === 6 ? 1.13 : 1, phase }
}
export function assess(c) {
  const climate = economy(c.m)
  const tiles = Object.values(c.map),
    { net, info } = roads(c, tiles)
  const fields = new Map()
  for (let a of tiles) fields.set(a, info[key(a.x, a.z)])
  const get = (b) => fields.get(b)
  const group = (t) => tiles.filter((b) => b.t === t && get(b).ok)
  const R = group('r'),
    C = group('c'),
    I = group('i'),
    parks = group('park'),
    schools = group('school'),
    hosp = group('hospital'),
    buses = group('bus'),
    plants = group('power')
  const total = (a, fn = (b) => b.n) => a.reduce((n, b) => n + fn(b), 0)
  const pop = total(R),
    shops = total(C),
    factory = total(I),
    jobs = shops + factory
  const water = 360 * group('water').length
  const wings = [...schools, ...hosp].filter((a) => a.wing)
  const electric = Math.ceil(
    climate.power *
      (pop * 0.095 +
        shops * 0.15 +
        factory * 0.23 +
        hosp.length * 16 +
        schools.length * 10 +
        parks.length +
        total(wings, (a) => services[a.t].power))
  )
  const aqua = Math.ceil(
    climate.water *
      (pop * 0.11 +
        shops * 0.075 +
        factory * 0.23 +
        hosp.length * 12 +
        schools.length * 8 +
        parks.length * 2 +
        total(wings, (a) => services[a.t].water))
  )
  const grid = dispatch(plants, c.m, electric)
  const power = grid.supply
  const supply = Math.min(1, power / Math.max(1, electric), water / Math.max(1, aqua))
  // Spatial hashing restricts each service, pollution and catchment calculation
  // to the 3x3 surrounding neighbourhood. Max service radius is seven lots.
  const bins = new Map(),
    bin = (a) => Math.floor(a.x / 7) + Math.floor(a.z / 7) * 32
  for (let a of tiles)
    if (get(a).ok) {
      let id = bin(a)
      if (!bins.has(id)) bins.set(id, { r: [], bus: [], sources: [], school: [], park: [], hospital: [] })
      let list = bins.get(id)
      if (a.t === 'power' || a.t === 'i') list.sources.push(a)
      else if (list[a.t]) list[a.t].push(a)
    }
  let regions = new Map()
  function region(a) {
    const id = bin(a)
    if (!regions.has(id)) {
      const parts = []
      for (let row = -32; row <= 32; row += 32)
        for (let col = -1; col <= 1; col++) {
          const k = bins.get(id + col + row)
          if (k) parts.push(k)
        }
      regions.set(
        id,
        Object.fromEntries(
          ['r', 'bus', 'sources', 'school', 'park', 'hospital'].map((n) => [n, parts.flatMap((p) => p[n])])
        )
      )
    }
    return regions.get(id)
  }
  const provision = {
    school: allocation(R, schools, get, region, 'school', serviceRadii.school, supply),
    hospital: allocation(R, hosp, get, region, 'hospital', serviceRadii.hospital, supply)
  }
  const serviceCost = total(wings, (a) => services[a.t].upkeep)
  const service = busNetwork(c, net, buses, get, c.busFreq)
  for (const a of tiles) {
    const m = get(a)
    m.bus = 0
    if (!service.active) continue
    for (const b of region(a).bus) {
      const access = reach(a, b, serviceRadii.bus)
      if (access > m.bus) {
        m.bus = access
        m.stop = b
      }
    }
  }
  const tracks = lines(c, info),
    stations = [...new Set(tracks.flatMap((t) => [t.a, t.b]))]
  const {
    trips,
    routes,
    riders,
    changing,
    denied,
    commute,
    roads: drive
  } = journeys(net, get, R, [...C, ...I], tracks, c, service)
  const busReport = service.finish()
  const tourists = Math.round(
    total(
      stations,
      (a) =>
        Math.max(0, 1 - dist(a, { x: 7, z: 0 }) / 5) *
        Math.min(135, shops * 0.3) *
        limit(c.freq / 4) *
        limit((450 - c.fare) / 260)
    ) *
      supply *
      climate.travel
  )
  const fareIncome = Math.round(((riders * 40 + tourists * 2) * c.fare) / 10000)
  const railCost =
    tiles.filter((a) => a.station).length * 35 + total(tracks, (t) => Math.round(t.len * c.freq * 0.85))
  const materials = Math.round(factory / 34) + 2
  const cargo = freight(c, tracks, I, materials, supply, climate)
  const { traffic } = drive
  const dR = limit(
    0.58 + ((jobs + 32 - pop * 0.54) / Math.max(80, pop * 0.55)) * 1.25 - (c.tax[0] - 9) * 0.055
  )
  const dC = limit(
    0.53 + (pop * 0.28 + 18 + tourists * 0.18 - shops) / Math.max(60, pop * 0.32) - (c.tax[1] - 10) * 0.058
  )
  const dI = limit(
    0.55 + (pop * 0.235 * climate.demand + 30 - factory) / Math.max(65, pop * 0.28) - (c.tax[2] - 10) * 0.058
  )
  let expenses = railCost + busReport.busRuns + cargo.cost + serviceCost,
    bad = 0
  for (let a of tiles) {
    let m = get(a)
    if (a.t === 'road' && a.arterial) expenses += upkeep
    if (a.t === 'power' && a.generator) expenses += plantExpense(a)
    if (!a.main) expenses += types[a.t][2] * a.l
    if (!m.ok) bad++
    const regionOf = region(a),
      green = coverage(a, regionOf.park, serviceRadii.park),
      edu = coverage(a, regionOf.school, serviceRadii.school),
      care = coverage(a, regionOf.hospital, serviceRadii.hospital)
    const pollution = limit(total(regionOf.sources, (p) => Math.max(0, 1 - dist(p, a) / 4.6) * emission(p)))
    const jam = m.street ? get(m.street).cong : 0
    const rail = coverage(a, stations, 4.6)
    // Distance still matters even if all the seats are taken, e.g. the
    // school grounds can be used by the neighborhood. Acute shortages erode
    // the additional residential benefit of the nearby service.
    const schoolGap = serviceGap(m.school)
    const clinicGap = serviceGap(m.hospital)
    const score = limit(
      0.51 +
        0.09 * rail +
        0.18 * green +
        (0.12 - 0.079 * schoolGap) * edu +
        (0.13 - 0.086 * clinicGap) * care +
        0.1 * m.bus +
        0.08 * (coast(a.z) - a.x <= 2) -
        0.34 * pollution -
        0.18 * jam -
        (c.tax[0] - 9) * 0.022
    )
    Object.assign(m, {
      rail,
      green,
      edu,
      care,
      pollution,
      jam,
      score: m.ok ? score * supply : 0,
      value: Math.round(5 + score * 54 * (m.ok ? 1 : 0.35) + Math.max(0, 12 - Math.hypot(a.x, a.z)))
    })
    let local = a.t === 'c' ? total(regionOf.r, (b) => b.n * Math.max(0, 1 - dist(a, b) / 6)) : 0
    const ratio =
      a.t === 'r'
        ? 0.06 + dR * 0.7 + score * 0.56
        : a.t === 'c'
          ? 0.02 +
            dC * 0.72 +
            rail * (0.09 + tourists / 1300) +
            0.19 * limit(local / 255) +
            0.18 * limit(factory / Math.max(1, shops * 0.5)) -
            0.13 * jam
          : 0.16 + 0.88 * dI + 0.11 * limit(pop / 400) - 0.15 * jam
    m.target = m.ok ? Math.round(cap(a) * limit(ratio) * supply) : 0
  }
  const happiness = pop ? Math.round((100 * total(R, (b) => b.n * get(b).score)) / pop) : 0
  const revenue = [pop, shops, factory].map((n, i) =>
    Math.round(
      n *
        c.tax[i] *
        [0.034, 0.065, 0.075][i] *
        (i ? 0.5 + (0.5 * trips) / Math.max(1, jobs) : 1) *
        (0.55 + 0.45 * supply) *
        (i === 2 ? climate.demand : i === 1 ? 0.94 + 0.06 * climate.travel : 1)
    )
  )
  const booking = c.festival?.booking
  const event =
    booking?.date === c.m
      ? turnout(
          c,
          { tracks, info, ...busReport, electric, power, water, aqua, tourists, happiness },
          booking.type
        )
      : null
  const taxes = total(revenue, (n) => n),
    income = taxes + fareIncome + busReport.busIncome + cargo.sales + (event?.sales || 0),
    debt = c.loan > 0 ? 180 : 0,
    netCash = income - expenses - debt
  const issues = []
  if (bad) issues.push(tr('道路未接続 ') + bad + tr(' 区画。西の市外道路につなぎましょう'))
  if (!power || electric > power) issues.push(tr('電力不足。発電所を道路沿いに増設しましょう'))
  if (!water || aqua > water) issues.push(tr('水不足。浄水場を道路沿いに増設しましょう'))
  if (traffic > 0.65) issues.push(tr('渋滞発生。住宅と職場の近くにバス停を設置'))
  if (netCash < 0) issues.push(tr('赤字です。税率と施設の維持費を確認しましょう'))
  if (jobs < pop * 0.43) issues.push(tr('雇用不足。商業・工業用地を増やしましょう'))
  if (!R.length) issues.push(tr('住宅を道路沿いに配置して住民を迎えましょう'))
  if (climate.phase === 5 && (electric > power * 0.84 || aqua > water * 0.82))
    issues.push(tr('夏の需要増に備え、電力と水道に余裕を'))
  if (!issues.length)
    issues.push(
      [tr('住宅'), tr('商業'), tr('工業')][[dR, dC, dI].indexOf(Math.max(dR, dC, dI))] +
        tr('の需要が最大です。道路沿いの空き地を活用できます')
    )
  return {
    routes,
    grid,
    climate,
    provision,
    serviceCost,
    event,
    tracks,
    materials,
    riders,
    changing,
    denied,
    ...busReport,
    busCost: busReport.busRuns + tiles.filter((a) => a.t === 'bus').length * types.bus[2],
    tourists,
    fareIncome,
    railCost,
    pop,
    jobs,
    shops,
    factory,
    happiness,
    revenue,
    taxes,
    cargo,
    income,
    expenses,
    netCash,
    debt,
    power,
    water,
    electric,
    aqua,
    supply,
    info,
    bad,
    ...drive,
    commute,
    trips,
    issues,
    demand: [dR, dC, dI],
    counts: [R.length, C.length, I.length],
    free: total(R, cap) - pop
  }
}
const buildGoals = () => [
  [tr('人口 2,500人'), (s) => s.pop >= 2500],
  [tr('満足度 75%以上で黒字'), (s) => s.happiness >= 75 && s.netCash > 0],
  [tr('人口 4,000人・供給充足'), (s) => s.pop >= 4000 && s.supply === 1],
  [tr('人口 6,000人・月収支 +1,500万'), (s) => s.pop >= 6000 && s.netCash >= 1500]
]
export let goals = buildGoals()
export function refreshLabels() {
  types = buildTypes()
  goals = buildGoals()
}
export function tick(c, s = assess(c)) {
  finishPower(c, s.grid)
  c.money += s.netCash
  c.m++
  if (c.loan) c.loan--
  c.news = ''
  if (c.medal === 4 && c.charter?.won === undefined) {
    if (publicCharter(s).met) {
      const run = (c.charter?.run || 0) + 1
      c.charter = { run }
      if (run === 12) {
        c.charter.won = c.m
        c.news = tr('みんなのまち認定　市庁舎に金の市章が届きました')
      }
    } else delete c.charter
  }
  if (goals[c.medal]?.[1](s)) {
    c.news = tr('目標達成　') + goals[c.medal][0] + tr('　補助金 +1,000万')
    c.medal++
    c.money += 1000
  }
  c.history.push([s.pop, s.netCash, s.happiness])
  if (c.history.length > 24) c.history.shift()
  c.stock = Math.min(120, c.stock + s.materials - s.cargo.loads)
  if (c.freight) {
    c.freight.shipped += s.cargo.loads
    c.freight.profit += s.cargo.net
  }
  for (let [k, b] of Object.entries(c.map))
    if (zoned(b.t)) {
      const m = s.info[k],
        demand = s.demand[['r', 'c', 'i'].indexOf(b.t)]
      if (
        m.ok &&
        s.supply > 0.6 &&
        b.l < (b.max || b.l) &&
        c.stock >= 2 + b.l * 3 &&
        (!b.l || (b.n >= cap(b) * 0.56 && demand > 0.22))
      ) {
        c.stock -= 2 + b.l * 3
        b.l++
      }
      let delta = s.info[k].target - b.n
      if (delta) b.n += Math.sign(delta) * Math.ceil(Math.abs(delta) * 0.195)
    }
  if (closeShow(c, s.event)) c.news = tr('港の花火大会　来場者 ') + s.event.guests + tr('人')
  const next = assess(c)
  if (c.course) settleCourse(c, s, next)
  return next
}
export function forecast(city, changes = {}, months = 12) {
  const c = structuredClone(city)
  const baseline = c.money
  c.tax = changes.tax?.slice() || c.tax
  c.busFreq = changes.busFreq ?? c.busFreq
  c.freq = changes.freq ?? c.freq
  c.fare = changes.fare ?? c.fare
  if (c.freight && changes.freight) {
    c.freight.trains = changes.freight.trains ?? c.freight.trains
    c.freight.reserve = changes.freight.reserve ?? c.freight.reserve
  }
  let shipped = 0,
    freightNet = 0
  let s = assess(c),
    peak = s.traffic,
    wait = 0,
    low = c.money,
    supply = s.supply
  for (let i = 0; i < months; i++) {
    shipped += s.cargo.loads
    freightNet += s.cargo.net
    s = tick(c, s)
    wait += s.delayMinutes
    supply = Math.min(supply, s.supply)
    peak = Math.max(s.traffic, peak)
    low = Math.min(low, c.money)
  }
  return {
    money: c.money,
    cash: c.money - baseline,
    shipped,
    freightNet,
    stock: c.stock,
    pop: s.pop,
    jobs: s.jobs,
    sat: s.happiness,
    rail: s.fareIncome - s.railCost,
    riders: s.riders,
    bus: s.busIncome - s.busCost,
    byBus: s.byBus,
    peak,
    avgDelay: months > 0 ? Math.round(wait / months) : s.delayMinutes,
    low,
    supply
  }
}
export function district(c, s, x, z) {
  let residents = 0,
    work = 0,
    jam = 0,
    homes = 0,
    value = 0,
    sat = 0,
    pollution = 0
  for (let b of Object.values(c.map)) {
    if (Math.hypot(b.x - x, b.z - z) > 3.01) continue
    let m = s.info[key(b.x, b.z)]
    if (b.t === 'road') {
      jam = Math.max(jam, m.cong)
      continue
    }
    if (!m.ok) continue
    if (b.t === 'r') residents += b.n
    else if (zoned(b.t)) work += b.n
    homes++
    value += m.value
    sat += m.score
    pollution += m.pollution
  }
  return [
    residents,
    work,
    Math.round(jam * 100),
    Math.round(value / Math.max(1, homes)),
    Math.round((100 * sat) / Math.max(1, homes)),
    Math.round((100 * pollution) / Math.max(1, homes))
  ]
}
