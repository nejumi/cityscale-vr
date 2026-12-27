import { storage } from './power.js'
import { programs } from './harbor-fest.js'
import { courseIds } from './assignments.js'
import { buffers, targetUnits } from './freight.js'
import { regularBuses } from './bus.js'
// A portable city is plain game data. No markup, asset URLs or device settings.
import { area, cap, cityName, gate, key, land, L, zoned } from './sim.js'
import { stampIds } from './tour.js'
import { accessField, codeFor } from './letters.js'

const format = 'cityscale-vr',
  schema = 1
export const maxSaveBytes = 2 * 1024 * 1024
const types = new Set(['hall', 'road', 'r', 'c', 'i', 'park', 'power', 'water', 'school', 'hospital', 'bus'])
const amount = Number.MAX_SAFE_INTEGER
function check(ok) {
  if (!ok) throw new Error('Invalid city file')
}
function number(x, min = 0, max = amount) {
  check(Number.isFinite(x) && x >= min && x <= max)
  return x
}
function int(x, min = 0, max = amount) {
  check(Number.isSafeInteger(x))
  return number(x, min, max)
}
function record(x) {
  check(!!x && typeof x === 'object' && !Array.isArray(x))
  return x
}
function list(x, max) {
  check(Array.isArray(x) && x.length <= max)
  return x
}
function coordinate(v) {
  const x = int(v.x, -39, 10),
    z = int(v.z, -25, 25)
  check(land(x, z))
  return { x, z }
}
function mapData(map) {
  const entries = Object.entries(record(map))
  check(entries.length <= area)
  let halls = 0
  const lots = {}
  for (const [k, b] of entries) {
    const { x, z } = coordinate(record(b))
    check(k === key(x, z) && types.has(b.t))
    const t = b.t,
      zone = zoned(t)
    const lot = { x, z, t, l: int(b.l, zone ? 0 : 1, zone ? 4 : 1), n: int(b.n, 0, cap(b)) }
    if (b.max !== undefined) lot.max = int(b.max, Math.max(1, lot.l), zone ? 4 : 1)
    if (b.main !== undefined) {
      check(t === 'road' && typeof b.main === 'boolean' && z === 0 && x < -13)
      lot.main = b.main
    }
    if (b.arterial !== undefined) {
      check(t === 'road' && typeof b.arterial === 'boolean' && k !== gate)
      lot.arterial = b.arterial
    }
    if (b.station !== undefined) {
      check(t === 'road' && typeof b.station === 'boolean')
      lot.station = b.station
    }
    if (b.generator !== undefined) {
      check(t === 'power' && ['wind', 'compact'].includes(b.generator))
      lot.generator = b.generator
      if (b.generator === 'wind') lot.charge = int(b.charge, 0, storage)
    }
    if (b.charge !== undefined) check(lot.generator === 'wind')
    if (b.wing !== undefined) {
      check((t === 'school' || t === 'hospital') && b.wing === true)
      lot.wing = true
    }
    if (b.ducks !== undefined) {
      check(t === 'park')
      lot.ducks = int(b.ducks, 1, 7)
    }
    if (t === 'hall') halls++
    lots[k] = lot
  }
  check(halls === 1 && lots[gate]?.t === 'road')
  return lots
}
function pin(v, month) {
  const p = record(v.pose)
  const pose = {
    x: number(p.x, -960, 223),
    z: number(p.z, -612, 612),
    yaw: number(p.yaw, -1e7, 1e7),
    pitch: number(p.pitch, -1.6, 1.6)
  }
  const x = Math.round(pose.x / L),
    z = Math.round(pose.z / L)
  check(v.x === x && v.z === z)
  check(list(v.d, 6).length === 6)
  return { x, z, pose, m: int(v.m, 0, month), d: v.d.map((n) => int(n)) }
}
function letter(v, month, done) {
  const l = coordinate(record(v))
  check(typeof v.type === 'string' && Object.hasOwn(accessField, v.type))
  l.type = v.type
  l.before = number(v.before, 0, 1)
  l.month = int(v.month, 0, month)
  if (done) {
    l.after = number(v.after, 0, 1)
    l.done = int(v.done, l.month, month)
  }
  return l
}
export function cityData(raw) {
  const v = record(raw)
  check(
    v.v === 1 &&
      v.expanded === 1 &&
      typeof v.name === 'string' &&
      cityName(v.name) === v.name &&
      v.name.length
  )
  check(list(v.tax, 3).length === 3)
  const m = int(v.m, 0, 12000000)
  const city = {
    v: 1,
    name: v.name,
    expanded: 1,
    m,
    money: int(v.money, -amount, amount),
    fare: int(v.fare, 80, 400),
    freq: int(v.freq, 1, 10),
    busFreq: v.busFreq === undefined ? regularBuses : int(v.busFreq, 1, 8),
    stock: int(v.stock, 0, 120),
    tax: v.tax.map((n) => int(n, 5, 18)),
    loan: int(v.loan, 0, 24),
    medal: int(v.medal, 0, 4),
    map: mapData(v.map),
    news: '',
    history: list(v.history, 24).map((h) => {
      check(list(h, 3).length === 3)
      return [int(h[0]), int(h[1], -amount, amount), int(h[2], 0, 100)]
    })
  }
  if (v.charter !== undefined) {
    const u = record(v.charter)
    check(city.medal === 4)
    const run = int(u.run, 1, Math.min(m - 4, 12))
    city.charter = { run }
    if (run === 12) city.charter.won = int(u.won, 16, m)
    else check(u.won === undefined)
  }
  if (v.freight !== undefined) {
    const f = record(v.freight)
    check(buffers.includes(f.reserve))
    city.freight = {
      trains: int(f.trains, 0, 3),
      reserve: f.reserve,
      shipped: int(f.shipped, 0, m * 18),
      profit: int(f.profit, -amount, amount)
    }
    if (f.shifts !== undefined) {
      check(f.shipped >= targetUnits)
      city.freight.shifts = int(f.shifts, 1, 99999)
    }
  }
  if (v.festival !== undefined) {
    const f = record(v.festival)
    const out = {}
    if (f.last !== undefined) {
      const last = record(f.last)
      const type = int(last.type, 0, programs.length - 1)
      const date = int(last.date, 2, m - 1)
      const guests = int(last.guests, 0, programs[type].seats)
      out.last = { type, date, guests }
      out.editions = int(f.editions, 1, Math.floor((date - 2) / 12) + 1)
      out.record = int(f.record, guests, Math.max(...programs.map((p) => p.seats)))
      if (out.editions === 1) check(out.record === guests)
    }
    if (f.booking !== undefined) {
      const b = record(f.booking)
      out.booking = {
        type: int(b.type, 0, programs.length - 1),
        date: int(b.date, Math.max(2, m, (out.last?.date ?? -12) + 12), m + 13)
      }
    }
    check(out.last || out.booking)
    city.festival = out
  }
  if (v.course !== undefined) {
    const q = record(v.course)
    check(courseIds.includes(q.id))
    const start = int(q.start, 0, m)
    city.course = { id: q.id, start }
    if (q.won !== undefined) city.course.won = int(q.won, start, m)
    if (q.id === 'port') check(city.freight?.shipped >= targetUnits)
    if (q.id === 'rush') {
      city.course.streak = int(q.streak, 0, Math.min(m - start, 3))
      check((q.streak === 3) === (q.won !== undefined))
      if (q.won !== undefined) check(q.won - start >= 3)
    }
  }
  if (v.pins !== undefined) city.pins = list(v.pins, 3).map((p) => pin(p, m))
  if (v.stamps !== undefined) {
    city.stamps = {}
    for (const [id, date] of Object.entries(record(v.stamps))) {
      check(stampIds.includes(id))
      city.stamps[id] = int(date, 0, m)
    }
  }
  const ids = new Set()
  if (v.letters !== undefined) {
    city.letters = list(v.letters, area * 4).map((a) => {
      const mail = letter(a, m, true),
        id = codeFor(mail)
      check(!ids.has(id))
      ids.add(id)
      return mail
    })
  }
  if (v.request !== undefined) {
    city.request = letter(v.request, m, false)
    check(!ids.has(codeFor(city.request)))
  }
  return city
}
export function encodeCity(city) {
  const text = JSON.stringify({ format, schema, city: cityData(city) })
  check(new TextEncoder().encode(text).length <= maxSaveBytes)
  return text
}
export function decodeCity(text) {
  check(
    typeof text === 'string' &&
      text.length <= maxSaveBytes &&
      new TextEncoder().encode(text).length <= maxSaveBytes
  )
  const data = record(JSON.parse(text))
  check(data.format === format && data.schema === schema)
  return cityData(data.city)
}
export function replaceSave(store, prefix, current, incoming) {
  // Cache both strings before modifying storage. A failed autosave leaves the
  // current in-memory city intact and an additional copy in the backup slot.
  const backup = JSON.stringify(current),
    next = JSON.stringify(incoming)
  store.setItem(prefix + 'backup', backup)
  store.setItem(prefix + 'auto', next)
}
