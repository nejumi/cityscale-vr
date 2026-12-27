// A single texture holds every board inside the town hall. Artwork is
// repainted only when it is visible and its data has changed.
import { medal } from './medal.js'
import * as T from 'three'
import { goals, now, land, key, xmin, zmin, xmax, zmax, L } from './sim.js'
import { lang, tr, cash, yen } from './i18n.js'
import { stampCount, stampIds, stamped } from './tour.js'
import { stampArt } from './stamp-art.js'

export const plaques = [
  // artwork, pixel bounds, physical centre, dimensions, facing in quarter turns
  ['budget', 4, 4, 800, 442, 0.39, 1.423, -4.981, 1.016, 0.561, 2],
  ['news', 813, 4, 800, 346, 0.08, 2.85, -0.403, 5.42, 2.34, 0],
  ['door', 1622, 4, 420, 83, -5.64, 3.69, -0.441, 3.4, 0.67, 0],
  ['exit', 1622, 97, 420, 153, -5.4, 2.08, 8.74, 3, 1.1, 2],
  ['seal', 1622, 260, 420, 82, 0.54, 0.493, -4.336, 1.17, 0.226, 0],
  ['crest', 1622, 351, 420, 75, 0.39, 1.423, -4.899, 0.408, 0.073, 0],
  ['rail', 4, 458, 723, 358, 5.72, 2.31, -0.864, 4.88, 2.42, 2],
  ['welcome', 4, 828, 723, 185, 0.36, 0.722, 2.226, 2.486, 0.64, 0],
  ['map', 741, 460, 703, 551, 9.128, 2.38, 3.52, 3.9, 3.054, -1],
  ['passport', 1457, 460, 583, 551, -2.156, 2.258, -0.948, 2.373, 2.242, 2]
]
const dark = '#102d3a',
  border = '#325363',
  cream = '#ffefc8',
  cyan = '#81ebcc',
  pale = '#a7c7d3',
  gold = '#f9c26b',
  red = '#ffad98',
  white = '#f6faf7'
const money = (n) => cash(n, true)
const amount = (n) => n.toLocaleString(lang === 'ja' ? 'ja-JP' : 'en-US')
export function atlasGeometry() {
  const positions = [],
    uv = [],
    indices = []
  for (const [, px, py, pw, ph, x, y, z, w, h, q] of plaques) {
    const c = Math.cos((q * Math.PI) / 2),
      s = Math.sin((q * Math.PI) / 2)
    const i = positions.length / 3
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    ]) {
      positions.push(x + c * w * (u - 0.5), y + h * (v - 0.5), z - s * w * (u - 0.5))
      uv.push((px + u * pw) / 2048, 1 - (py + (1 - v) * ph) / 1024)
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}
function draw(g, mode, w, h, c, s, hall) {
  const fill = (col, x, y, a, b) => {
    g.fillStyle = col
    g.fillRect(x, y, a, b)
  }
  const label = (v, x, y, size, col = white, max = w - 2 * x, align = 'left', weight = 600) => {
    g.font = weight + ' ' + size + 'px ' + (lang === 'ja' ? 'JP, Arial, sans-serif' : 'Arial, JP, sans-serif')
    g.fillStyle = col
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillText(v, x, y, max)
  }
  const dot = (x, y, r, col) => {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fillStyle = col
    g.fill()
  }
  const mark = (x, y, d, col) => {
    g.save()
    g.translate(x, y)
    g.scale(d / 100, d / 100)
    for (const [u, b] of [
      [4, 38],
      [37, 77],
      [70, 58]
    ])
      fill(col, u, 82 - b, 22, b)
    fill(col, 0, 90, 98, 7)
    g.restore()
  }
  const center = (t, y, size, col) => label(t, w / 2, y, size, col, w - 36, 'center')
  const header = (t, m) => {
    fill('#1b4452', 0, 0, w, 72)
    fill(cyan, 0, 0, 9, 72)
    mark(27, 15, 39, cyan)
    label(t, 83, 38, 35, white, w - 280)
    label(m, w - 25, 39, 26, pale, 185, 'right')
  }
  // Carry the background a couple of pixels past each UV rectangle.
  fill(dark, -3, -3, w + 6, h + 6)
  if (mode === 'seal' || mode === 'crest' || mode === 'welcome') {
    if (mode === 'welcome') {
      fill(gold, 5, 5, w - 10, h - 10)
      fill(dark, 9, 9, w - 18, h - 18)
      mark(43, 39, 103, c.charter?.won ? gold : cyan)
      label(c.name, 185, 74, 68, cream, w - 215)
      label(
        c.charter?.won ? tr('認定都市') + '   ' + now(c.charter.won) : 'C I T Y    H A L L',
        185,
        135,
        30,
        c.charter?.won ? gold : pale,
        w - 205
      )
    } else {
      if (mode === 'seal') {
        fill(gold, 2, 2, w - 4, h - 4)
        fill(dark, 5, 5, w - 10, h - 10)
      }
      center(
        mode === 'seal' ? c.name : 'C I T Y S C A L E',
        h * 0.52,
        h * 0.59,
        mode === 'seal' ? cream : pale
      )
    }
  } else if (mode === 'door' || mode === 'exit') {
    fill(gold, 0, 0, w, 4)
    center(
      mode === 'door' ? tr('市 長 執 務 室') : (c.name.replace(/市$/, '') || c.name) + tr('市役所　正面玄関'),
      h * 0.44,
      h * 0.47,
      cream
    )
    center(
      mode === 'door' ? 'O F F I C E    O F    T H E    M A Y O R' : 'C I T Y   H A L L',
      h * 0.83,
      h * 0.16,
      pale
    )
  } else if (mode === 'budget') {
    header(tr('市長決裁　月次予算'), now(c.m))
    label(tr('資金'), 30, 119, 27, pale, 320)
    label(cash(c.money), 30, 175, 56, white, 350)
    label(tr('月間収支'), 412, 119, 27, pale, 320)
    label(money(s.netCash), 412, 175, 56, s.netCash >= 0 ? cyan : red, 356)
    fill(border, 31, 222, w - 62, 2)
    label(tr('税収　'), 31, 262, 28, pale, 168)
    label(cash(s.taxes), 348, 262, 33, white, 182, 'right')
    label(tr('歳出　'), 31, 313, 28, pale, 161)
    label(cash(s.expenses + s.debt), 348, 313, 33, cream, 182, 'right')
    const values = [...c.history.slice(-11).map((row) => row[1]), s.netCash]
    const max = Math.max(1, ...values.map(Math.abs))
    fill(border, 408, 291, 365, 2)
    values.forEach((v, i) => {
      const n = Math.round((51 * Math.abs(v)) / max),
        x = 749 - 30 * (values.length - 1 - i)
      fill(v < 0 ? red : cyan, x, v < 0 ? 293 : 291 - n, 21, Math.max(2, n))
    })
    fill('#193f4a', 0, 365, w, 78)
    label(c.name, 29, 405, 29, pale, 321)
    label(tr('市長席で政策を試算'), w - 28, 405, 29, cyan, 408, 'right')
  } else if (mode === 'news') {
    header(c.name + tr('　市政だより'), now(c.m))
    const items = [
      [tr('人口'), amount(s.pop)],
      [tr('満足度'), s.happiness + '%'],
      [tr('月間収支'), money(s.netCash)]
    ]
    items.forEach(([name, value], i) => {
      const x = 27 + i * 258
      label(name, x, 120, 29, pale, 231)
      label(value, x, 180, 50, i === 2 && s.netCash < 0 ? red : cyan, 232)
      if (i) fill(border, x - 20, 107, 2, 95)
    })
    fill(border, 26, 244, 748, 2)
    for (let i = 0; i < 4; i++) dot(44 + 36 * i, 292, 12, i < c.medal ? gold : '#466474')
    label(
      goals[c.medal]?.[0] ||
        (c.charter?.won
          ? tr('認定都市') + '　' + now(c.charter.won)
          : tr('みんなのまち') + '　' + (c.charter?.run || 0) + ' / 12'),
      194,
      291,
      34,
      c.charter?.won ? gold : cream,
      579
    )
  } else if (mode === 'rail') {
    header(tr('汐風線　運行報告'), now(c.m))
    const items = [
      [tr('鉄道通勤　'), amount(s.riders) + tr('人')],
      [tr('毎時の本数'), c.freq + tr(' 本') + '   ·   ' + yen(c.fare)],
      [tr('営業収支'), money(s.fareIncome - s.railCost)]
    ]
    items.forEach(([a, v], j) => {
      label(a, 31, 124 + j * 91, 34, pale, 315)
      label(v, w - 32, 124 + j * 91, 39, j === 2 && s.fareIncome < s.railCost ? red : cyan, 349, 'right')
      if (j !== 2) fill(border, 32, 166 + j * 91, w - 64, 2)
    })
  } else if (mode === 'passport') {
    fill('#f6e9ca', 0, 0, w, h)
    fill('#cbaf74', 9, 9, w - 18, h - 18)
    fill('#ffefd3', 13, 13, w - 26, h - 26)
    center(tr('スタンプ旅'), 62, 55, dark)
    center(c.name + '    ' + stampCount(c) + ' / 6', 123, 31, '#735334')
    stampIds.forEach((id, j) => {
      const x = 114 + (j % 3) * 177,
        y = 237 + 177 * Math.floor(j / 3)
      if (stamped(c, id)) {
        g.drawImage(stampArt(id), x - 72, y - 72, 144, 144)
        label(now(c.stamps[id]), x, y + 85, 20, '#574233', 155, 'center')
      } else {
        dot(x, y, 69, '#ceb78b')
        dot(x, y, 65, '#f6e7c8')
        label('0' + (j + 1), x, y, 38, '#9d8054', 98, 'center')
      }
    })
  } else if (mode === 'map') {
    const colors = {
      r: '#79c89f',
      i: '#ebae71',
      c: '#99cae4',
      park: '#427e60',
      hall: '#f3c17b',
      road: '#ebf0eb'
    }
    fill('#163d50', 0, 0, w, h)
    fill('#2d6981', 21, 22, 477, 506)
    const x0 = 35 - xmin * 9,
      y0 = 44 - zmin * 9
    for (let j = zmin; j <= zmax; j++)
      for (let i = xmin; i <= xmax; i++) {
        if (!land(i, j)) continue
        const a = c.map[key(i, j)]
        fill(a ? colors[a.t] || '#caa9a1' : '#648889', x0 + i * 9, y0 + j * 9, 8.5, 8.5)
      }
    for (const { a, dx, dz, len } of s.tracks)
      fill('#115162', x0 + a.x * 9 + 3, y0 + a.z * 9 + 3, dx * len * 9 + 3, dz * len * 9 + 3)
    dot(x0 + hall.x * 9 + 4, y0 + hall.z * 9 + 4, 15, '#f9ead1')
    dot(x0 + hall.x * 9 + 4, y0 + hall.z * 9 + 4, 10, '#d3552f')
    mark(517, 33, 47, cyan)
    label(c.name, 517, 124, 37, cream, w - 532)
    label(now(c.m), 517, 166, 24, pale, w - 533)
    for (const [i, [name, t]] of [
      [tr('市庁舎'), 'hall'],
      [tr('住宅'), 'r'],
      [tr('商業'), 'c'],
      [tr('工業'), 'i'],
      [tr('公園'), 'park']
    ].entries()) {
      dot(530, 229 + i * 51, 10, t === 'hall' ? '#d3552f' : colors[t])
      label(name, 554, 229 + i * 51, 25, white, w - 567)
    }
    label('N  ↑', 516, 503, 32, cyan, w - 542)
  }
}
export function civicBoards() {
  const can = document.createElement('canvas')
  can.width = 2048
  can.height = 1024
  const g = can.getContext('2d', { alpha: false })
  const tex = new T.CanvasTexture(can)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const mesh = new T.Mesh(atlasGeometry(), new T.MeshBasicMaterial({ map: tex }))
  mesh.name = 'City Hall signs'
  let previous = ''
  function paint(c, s, hall) {
    const id = [c.name, lang, stampCount(c), c.charter?.won].join('|')
    mesh.position.set(hall.x * L, 0, hall.z * L)
    for (const [mode, x, y, w, h] of plaques) {
      if (['seal', 'crest', 'welcome', 'door', 'exit'].includes(mode) && id === previous) continue
      g.save()
      g.translate(x, y)
      draw(g, mode, w, h, c, s, hall)
      g.restore()
    }
    previous = id
    tex.needsUpdate = true
  }
  return { mesh, paint }
}

const badge = new T.Sphere(new T.Vector3(), 0.173)
const bell = new T.Sphere(new T.Vector3(), 0.21),
  spot = new T.Vector3()
const touch = { budget: 'plan', passport: 'album', rail: 'rail', welcome: 'letters', news: 'charter' }
export function hallTouch(rc, mesh, hall, foot, awarded = false) {
  const x = hall.x * L,
    z = hall.z * L
  const behind = foot.z < z - 0.55
  if (awarded && behind && foot.z < z + medal.z - 0.13) {
    badge.center.set(x + medal.x, medal.y, z + medal.z)
    if (rc.ray.intersectSphere(badge, spot))
      return {
        action: 'diary',
        wx: badge.center.x,
        roof: medal.y,
        wz: badge.center.z - 0.031,
        wall: true,
        scale: 1.5,
        distance: rc.ray.origin.distanceTo(spot)
      }
  }
  if (!behind && foot.z >= z + 2.5 && Math.abs(foot.x - x) < 4.3) {
    bell.center.set(x + 0.36, 1.342, z + 1.962)
    if (rc.ray.intersectSphere(bell, spot))
      return {
        action: 'letters',
        wx: bell.center.x,
        roof: 1.293,
        wz: bell.center.z,
        distance: rc.ray.origin.distanceTo(spot),
        scale: 2.42
      }
  }
  const hit = rc.intersectObject(mesh, false)[0]
  if (!hit || hit.distance > 10) return
  const number = Math.floor(hit.faceIndex / 2)
  const [mode] = plaques[number],
    action = touch[mode]
  if (!action || behind !== (mode !== 'welcome' && mode !== 'news')) return
  return {
    action,
    wx: hit.point.x,
    roof: hit.point.y,
    wz: hit.point.z,
    distance: hit.distance,
    wall: true,
    scale: hit.distance * 0.3 + 0.33
  }
}
let resonance
// A short inharmonic impact, synthesized only on demand. The sound button
// also silences the bell. A blocked audio context cannot block the mailbox.
export function ringBell() {
  try {
    resonance ??= new AudioContext()
    if (resonance.state === 'suspended') resonance.resume().catch(() => {})
    const now = resonance.currentTime
    for (const [hz, volume, tail] of [
      [1234, 0.054, 0.558],
      [2086, 0.035, 0.25],
      [3305, 0.018, 0.087],
      [4925, 0.007, 0.064]
    ]) {
      const source = resonance.createOscillator(),
        gain = resonance.createGain()
      source.frequency.value = hz
      source.connect(gain).connect(resonance.destination)
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(volume, now + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + tail)
      source.start(now)
      source.stop(now + tail + 0.01)
    }
  } catch {}
}
