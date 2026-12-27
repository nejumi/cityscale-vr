import { services } from './public-services.js'
import { assess, build, key, land, near, types, serviceRadii, dirs } from './sim.js'

export const serviceType = (n) => (n === 10 ? 'school' : n === 11 ? 'hospital' : null)
export const serviceLayer = (type) => (type === 'school' ? 10 : 11)
const order = (a, b) => a.z - b.z || a.x - b.x
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
export function viable(c, s, x, z) {
  return (
    Number.isInteger(x) &&
    Number.isInteger(z) &&
    land(x, z) &&
    !c.map[key(x, z)] &&
    near(c, x, z).some((b) => b.t === 'road' && s.info[key(b.x, b.z)]?.ok)
  )
}

// Rank empty street frontages only when opening the service desk. This is
// an estimate of local need. Opening a quote reruns allocation citywide.
export function suggestions(c, s, type) {
  const result = new Map()
  const radius = serviceRadii[type]
  const homes = []
  for (const a of Object.values(c.map)) {
    const m = s.info[key(a.x, a.z)]
    if (a.t === 'r' && m[type]?.need)
      homes.push({ x: a.x, z: a.z, gap: m[type].need - m[type].served, outside: !m[type].reachable })
    if (a.t !== 'road' || !m.ok) continue
    for (const [u, v] of dirs) {
      const x = a.x + u,
        z = a.z + v,
        id = key(x, z)
      if (land(x, z) && !c.map[id] && !result.has(id))
        result.set(id, { id, x, z, gap: 0, outside: 0, weight: 0 })
    }
  }
  const list = []
  for (const p of result.values()) {
    for (const h of homes) {
      if (!h.gap) continue
      const d = d2(p, h)
      if (d > radius * radius) continue
      p.gap += h.gap
      if (h.outside) p.outside += h.gap
      p.weight += h.gap * (1 - d / (radius * radius))
    }
    if (p.gap) list.push(p)
  }
  list.sort(
    (a, b) =>
      Math.min(services[type].base, b.gap) - Math.min(services[type].base, a.gap) ||
      b.outside - a.outside ||
      b.weight - a.weight ||
      order(a, b)
  )
  const best = []
  for (const p of list) {
    if (!best.some((b) => d2(b, p) < 9)) best.push(p)
    if (best.length >= 3) break
  }
  return best
}
export function serviceOptions(c, s, type) {
  const current = s.provision[type]
  const sites = current.sites
    .slice()
    .sort((a, b) => Number(a.wing) - Number(b.wing) || b.used - a.used || order(a, b))
  const options = sites.map((a) => ({ ...a, kind: a.wing ? 'expanded' : 'wing' }))
  const lots = suggestions(c, s, type).map((a) => ({ ...a, kind: 'new' }))
  // Show a full facility and a vacant site together when both are available.
  if (lots.length) options.splice(options.length && current.waiting ? 1 : 0, 0, ...lots)
  return options
}
export function serviceQuote(c, s, type, x, z) {
  if (!Object.hasOwn(services, type) || !Number.isInteger(x) || !Number.isInteger(z)) return null
  const id = key(x, z),
    a = c.map[id]
  if (a ? a.t !== type || !s.info[id]?.ok || a.wing : !viable(c, s, x, z)) return null
  const spec = services[type]
  const price = a ? spec.price : types[type][1]
  const monthly = a ? spec.upkeep : types[type][2]
  const next = { ...c, map: { ...c.map }, money: c.money - price }
  if (a) next.map[id] = { ...a, wing: true }
  else next.map[id] = { x, z, t: type, l: 1, max: 1, n: 0 }
  const report = assess(next)
  const after = report.provision[type],
    before = s.provision[type]
  return {
    id,
    type,
    x,
    z,
    lot: a,
    kind: a ? 'wing' : 'new',
    price,
    monthly,
    month: c.m,
    report,
    site: report.info[id].facility,
    before,
    after,
    gain: after.served - before.served,
    enough: c.money >= price,
    balance: next.money,
    source: s
  }
}
export function approveService(c, s, q) {
  if (!q || q.month !== c.m || q.source !== s || c.money < q.price || q.lot !== c.map[q.id]) return false
  if (q.kind === 'new') {
    if (!viable(c, s, q.x, q.z) || q.price !== types[q.type][1]) return false
    return build(c, q.x, q.z, q.type) === ''
  }
  if (
    q.kind !== 'wing' ||
    !q.lot ||
    q.lot.t !== q.type ||
    q.lot.wing ||
    services[q.type].price !== q.price ||
    !s.info[q.id].ok
  )
    return false
  c.money -= q.price
  q.lot.wing = true
  return true
}
