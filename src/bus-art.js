import { lang, yen } from './i18n.js'
import { busFare } from './bus.js'
// Reuse two unoccupied sign cells. The network and frequency change only
// after a decision, never on an animation frame.
export const boardKey = (c, s) =>
  c.busFreq +
  '|' +
  s.busLines.map((l) => [l.a, ...l.path, l.b].map((p) => p.x + ',' + p.z).join('/')).join('|')
export function busBoard(g, root, lines, freq) {
  const ja = lang === 'ja',
    ink = '#123947',
    teal = '#087176',
    amber = '#ffbe50',
    white = '#fffdf6'
  g.save()
  g.translate(512, 768)
  const rect = (x, y, w, h, ink, r = 0) => {
    g.fillStyle = ink
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  const dot = (x, y, r, ink) => {
    g.fillStyle = ink
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  const label = (s, x, y, size, color, width) => {
    g.font = 'bold ' + size + 'px JP, sans-serif'
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = color
    g.fillText(s, x, y, width)
  }
  rect(0, 0, 176, 256, teal)
  rect(0, 0, 176, 19, amber)
  rect(19, 35, 138, 152, white, 20)
  rect(41, 48, 94, 13, teal, 6)
  rect(27, 70, 122, 74, teal, 8)
  rect(85, 70, 5, 76, white)
  for (const x of [44, 132]) {
    dot(x, 164, 11, amber)
    rect(x - 12, 179, 24, 21, white, 4)
  }
  label(ja ? 'バス停' : 'BUS STOP', 88, 229, 28, white, 155)
  g.translate(176, 0)
  rect(0, 0, 336, 256, white)
  rect(0, 0, 336, 51, ink)
  label(ja ? root + 'バス 路線図' : root + ' · Bus map', 168, 26, 25, white, 302)
  rect(0, 51, 336, 6, amber)
  const points = lines.flatMap((a) => a.path)
  if (points.length) {
    const xs = points.map((p) => p.x),
      zs = points.map((p) => p.z)
    const lo = Math.min(...xs),
      hi = Math.max(...xs),
      top = Math.min(...zs),
      end = Math.max(...zs)
    const scale = Math.min(265 / Math.max(1, hi - lo), 100 / Math.max(1, end - top))
    const x = (p) => 168 + (p.x - (hi + lo) / 2) * scale
    const z = (p) => 127 + (p.z - (top + end) / 2) * scale
    for (const link of lines) {
      g.strokeStyle = teal
      g.lineWidth = 6
      g.lineJoin = 'round'
      g.beginPath()
      for (const p of link.path) g.lineTo(x(p), z(p))
      g.stroke()
    }
    for (const link of lines)
      for (const p of [link.path[0], link.path.at(-1)]) {
        dot(x(p), z(p), 9, ink)
        dot(x(p), z(p), 5, amber)
      }
    if (lines.length === 1)
      for (const [p, stop] of [
        [points[0], lines[0].a],
        [points.at(-1), lines[0].b]
      ]) {
        label(
          stop.x + 40 + '−' + (stop.z + 26),
          Math.max(44, Math.min(x(p), 292)),
          z(p) + (z(p) < 127 ? 22 : -22),
          18,
          ink,
          77
        )
      }
  } else label(ja ? '運休' : 'No service', 168, 130, 26, ink, 296)
  rect(0, 199, 336, 57, teal)
  label(
    ja ? '毎時 ' + freq + ' 本   均一 ' + yen(busFare) : freq + ' / hr   ·   ' + yen(busFare) + ' flat',
    168,
    228,
    23,
    white,
    295
  )
  g.restore()
}
