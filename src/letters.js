import { busCurb } from './bus.js'
// Resident letters are tied to a real occupied home and a gap in today's service area.
// Keep only coordinates and numbers in saves. Localization can change during a project.
import { key, near, land, reach, serviceRadii, at } from './sim.js'

export const accessField = { park: 'green', school: 'edu', hospital: 'care', bus: 'bus' }
export const serviceGoal = 0.55
export const lotNumber = (b) => b.x + 40 + '−' + (b.z + 26)
const id = (b) => b.type + '@' + key(b.x, b.z)
const served = (s, b) => !!s.info[key(b.x, b.z)]?.ok
const cache = new WeakMap()
const home = (c, s, b) => {
  const lot = at(c, b.x, b.z)
  return lot?.t === 'r' && lot.n > 0 && served(s, lot)
}
function connectedBuses(c, s) {
  return Object.values(c.map).filter((b) => b.t === 'bus' && served(s, b))
}
function vacant(c, s, x, z) {
  return land(x, z) && !at(c, x, z) && near(c, x, z).some((b) => b.t === 'road' && served(s, b))
}
// Walking distance follows the very same service curve as the monthly model.
function candidates(c, s, b, firstOnly = false) {
  const r = serviceRadii[b.type]
  const checkCurb = b.type === 'bus' && !s.busLines.length
  const first = checkCurb ? connectedBuses(c, s)[0] : null
  const curb = first ? s.info[key(first.x, first.z)].curb : null
  const live = { has: (street) => served(s, street) }
  const extent = Math.floor((1.2 - serviceGoal) * r + 1e-8)
  const result = []
  for (let z = b.z - extent; z <= b.z + extent; z++)
    for (let x = b.x - extent; x <= b.x + extent; x++) {
      const p = { x, z }
      const access = reach(p, b, r)
      if (access + 1e-9 < serviceGoal || !vacant(c, s, x, z)) continue
      if (curb && busCurb(c, p, live) === curb) continue
      result.push({ ...p, access })
      if (firstOnly) return result
    }
  return result
}
export function offers(c, s) {
  if (c.request) return []
  const cached = cache.get(s)
  if (cached?.city === c && cached?.count === (c.letters?.length || 0)) return cached.list
  const homes = Object.values(c.map).filter((b) => home(c, s, b))
  const delivered = new Set((c.letters || []).map(id)),
    chosen = new Set()
  const list = []
  for (const [type, field] of Object.entries(accessField)) {
    if (type === 'bus' && !connectedBuses(c, s).length) continue
    const rank = (b) => s.info[key(b.x, b.z)][field] - 0.06 * Math.log2(1 + b.n)
    const queue = homes
      .filter((b) => {
        const k = key(b.x, b.z)
        return !chosen.has(k) && !delivered.has(id({ ...b, type })) && s.info[k][field] < 0.43
      })
      .sort((a, b) => rank(a) - rank(b) || a.x - b.x || a.z - b.z)
    for (const b of queue) {
      const { x, z } = b
      const o = { type, x, z, before: s.info[key(x, z)][field], month: c.m }
      if (!candidates(c, s, o, true).length) continue
      chosen.add(key(x, z))
      list.push(o)
      break
    }
  }
  cache.set(s, { city: c, count: c.letters?.length || 0, list })
  return list
}
export function accept(c, s, code) {
  if (c.request) return false
  const offer = offers(c, s).find((o) => id(o) === code)
  if (!offer) return false
  c.request = { ...offer }
  return true
}
export const codeFor = id
function benefits(c, s, letter, sites, buses) {
  const field = accessField[letter.type],
    r = serviceRadii[letter.type]
  // A second stop can activate the catchment of the first one as well.
  const opened = letter.type === 'bus' && !s.busLines.length ? buses : []
  const otherAccess = (b) => opened.reduce((best, k) => Math.max(best, reach(k, b, r)), 0)
  const residents = Object.values(c.map)
    .filter((b) => home(c, s, b))
    .map((b) => ({
      x: b.x,
      z: b.z,
      n: b.n,
      old: s.info[key(b.x, b.z)][field],
      other: otherAccess(b)
    }))
  for (const site of sites) {
    let people = 0,
      gain = 0
    for (const b of residents) {
      const delta = Math.max(b.other, reach(site, b, r)) - b.old
      if (delta > 1e-8) {
        people += b.n
        gain += b.n * delta
      }
    }
    site.people = people
    site.gain = gain
    if (opened.length) site.access = Math.max(site.access, otherAccess(letter))
  }
  sites.sort((a, b) => b.gain - a.gain || b.access - a.access || a.x - b.x || a.z - b.z)
}
const plans = new WeakMap()
export function project(c, s) {
  const b = c.request
  if (!b || !Object.hasOwn(accessField, b.type)) return null
  const cached = plans.get(s)
  if (cached?.request === b) return cached
  const valid = home(c, s, b),
    current = valid ? s.info[key(b.x, b.z)][accessField[b.type]] : 0
  const ready = valid && current + 1e-9 >= serviceGoal
  const buses = b.type === 'bus' ? connectedBuses(c, s) : []
  const sites = ready || !valid ? [] : candidates(c, s, b)
  if (sites.length) benefits(c, s, b, sites, buses)
  const result = { request: b, current, ready, valid, sites, needPair: b.type === 'bus' && !buses.length }
  plans.set(s, result)
  return result
}
export function meet(c, s, location) {
  const p = project(c, s)
  if (!p?.ready || !location || location.x !== p.request.x || location.z !== p.request.z) return false
  c.letters ??= []
  if (c.letters.some((l) => id(l) === id(p.request))) return false
  c.letters.push({ ...p.request, after: p.current, done: c.m })
  delete c.request
  return true
}
