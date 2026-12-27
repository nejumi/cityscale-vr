import { tr } from './i18n.js'
const pi = Math.PI
const aqua = '#71f5d7',
  soft = '#a1c6db',
  white = '#fdfdff',
  amber = '#ffc277'
function arc(g, r, start, end, w, color) {
  g.lineWidth = w
  g.strokeStyle = color
  g.beginPath()
  g.arc(0, 0, r, start, end)
  g.stroke()
}
function label(g, str, x, y, size, color = white) {
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold ' + size + 'px Arial,JP,sans-serif'
  g.fillStyle = color
  g.fillText(str, x, y)
}
function dial(g, x) {
  g.save()
  g.translate(x, 151)
  const grad = g.createRadialGradient(0, 0, 50, 0, 0, 139)
  grad.addColorStop(0, '#0e1924')
  grad.addColorStop(0.76, '#1c3443')
  grad.addColorStop(1, '#060e19')
  g.beginPath()
  g.arc(0, 0, 141, 0, pi * 2)
  g.fillStyle = grad
  g.fill()
  arc(g, 139, 0, pi * 2, 2, '#3d5a69')
  arc(g, 134, 0, pi * 2, 3, '#83a2ac')
  arc(g, 130, 0, pi * 2, 1, '#354658')
}
function needle(g, yaw, color, length, width) {
  g.save()
  g.rotate(yaw)
  g.fillStyle = color
  g.beginPath()
  g.moveTo(0, -length)
  g.lineTo(-width, length * 0.12)
  g.lineTo(0, 0)
  g.lineTo(width, length * 0.12)
  g.closePath()
  g.fill()
  g.restore()
}
export function heading(yaw) {
  const n = Math.round((-yaw * 180) / pi)
  return ((n % 360) + 360) % 360
}
export function gauges(g, km, reverse, yaw, stopped) {
  const bg = g.createLinearGradient(0, 0, 0, 309)
  bg.addColorStop(0, '#121d28')
  bg.addColorStop(0.53, '#091321')
  bg.addColorStop(1, '#02060d')
  g.fillStyle = bg
  g.fillRect(0, 0, 768, 320)
  dial(g, 157)
  const base = 0.75 * pi,
    max = 1.5 * pi
  arc(g, 123, base, base + max, 9, '#2a4254')
  arc(g, 123, base, base + max * Math.min(1, km / 60), 9, aqua)
  arc(g, 123, base + (max * 5) / 6, base + max, 6, '#e26844')
  for (let j = 0; j <= 30; j++) {
    const a = base + (max * j) / 30
    g.save()
    g.rotate(a)
    g.fillStyle = j % 5 === 0 ? white : soft
    g.fillRect(j % 5 === 0 ? 96 : 104, -1.6, j % 5 === 0 ? 18 : 9, 3.2)
    g.restore()
    if (j % 5 === 0) label(g, String(j * 2), Math.cos(a) * 78, Math.sin(a) * 78, 26)
  }
  needle(g, base + max * Math.min(1, km / 60) + pi / 2, '#ffac67', 111, 7)
  g.beginPath()
  g.arc(0, 0, 12, 0, pi * 2)
  g.fillStyle = '#bccadb'
  g.fill()
  label(g, 'km/h', 0, 48, 21, soft)
  g.restore()
  dial(g, 611)
  // The compass rotates with the vehicle while type stays upright.
  for (let j = 0; j < 32; j++) {
    const a = (j * pi) / 16 + yaw
    g.save()
    g.rotate(a)
    g.fillStyle = j % 4 ? soft : aqua
    g.fillRect(-1.8, -123, 3.6, j % 4 ? 8 : 16)
    g.restore()
    if (j % 8 === 0)
      label(g, ['N', 'E', 'S', 'W'][j / 8], Math.sin(a) * 83, -Math.cos(a) * 83, 30, j ? white : amber)
  }
  needle(g, yaw, amber, 51, 10)
  needle(g, yaw + pi, '#719cae', 51, 10)
  g.restore()
  label(g, String(km), 384, 69, 96, stopped ? amber : white)
  label(g, 'km/h', 384, 131, 28, soft)
  g.strokeStyle = '#3f5a6a'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(306, 159)
  g.lineTo(462, 159)
  g.stroke()
  label(g, stopped ? tr('ストップ') : reverse ? 'R' : 'D', 384, 191, 43, stopped || reverse ? amber : aqua)
  label(g, 'CITYSCALE', 384, 263, 21, soft)
}

import { L, dirs, at, land } from './sim.js'
import { nextTurn, routeTitle } from './guidance.js'
const colors = {
  r: '#345562',
  c: '#43597c',
  i: '#69604e',
  park: '#447b60',
  hall: '#e6b571',
  school: '#a98056',
  water: '#397b88',
  hospital: '#9a5b65',
  bus: '#786a8d'
}
export function navigatorScreen(ctx, c, v, km) {
  const tx = Math.round(v.x / L),
    tz = Math.round(v.z / L)
  ctx.fillStyle = '#225578'
  ctx.fillRect(0, 0, 768, 516)
  ctx.save()
  ctx.translate(384, 300)
  ctx.rotate(v.yaw)
  const spots = [],
    streets = []
  for (let z = tz - 11; z <= tz + 11; z++)
    for (let x = tx - 11; x <= tx + 11; x++) {
      if (!land(x, z)) continue
      const a = at(c, x, z),
        u = (x * L - v.x) * 2,
        w = (z * L - v.z) * 2
      ctx.fillStyle = '#172e3e'
      ctx.fillRect(u - 24.5, w - 24.5, 49, 49)
      if (a?.t === 'road') {
        streets.push({ u, w, a })
        if (a.station) spots.push([u, w, a])
      } else if (a) {
        ctx.fillStyle = colors[a.t] || '#3c4e5a'
        ctx.fillRect(u - 21, w - 21, 42, 42)
        ctx.fillStyle = 'rgba(255,255,255,.07)'
        ctx.fillRect(u - 16, w - 14, 17, 29)
        if (a.t === 'hall' || a.t === 'hospital') spots.push([u, w, a])
      }
    }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const { u, w, a } of streets) {
    ctx.strokeStyle = a.arterial ? '#8baacc' : '#8298a8'
    ctx.lineWidth = a.arterial ? 21 : 14
    ctx.beginPath()
    for (const [dx, dz] of dirs)
      if (at(c, a.x + dx, a.z + dz)?.t === 'road') {
        ctx.moveTo(u, w)
        ctx.lineTo(u + 25 * dx, w + 25 * dz)
      }
    ctx.stroke()
  }
  if (v.guide) {
    const i = Math.floor(v.distance / L)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let j = i + 1; j < Math.min(v.nodes.length, i + 14); j++) {
      const n = v.nodes[j]
      ctx.lineTo((n.x * L - v.x) * 2, (n.z * L - v.z) * 2)
    }
    ctx.lineWidth = 22
    ctx.strokeStyle = '#11384a'
    ctx.stroke()
    ctx.lineWidth = 12
    ctx.strokeStyle = aqua
    ctx.stroke()
  }
  for (const [x, z, a] of spots) {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(-v.yaw)
    ctx.fillStyle = a.station ? '#f2b960' : a.t === 'hall' ? '#f4d49f' : '#fda9a0'
    ctx.beginPath()
    ctx.arc(0, 0, 18, 0, pi * 2)
    ctx.fill()
    if (a.station) {
      ctx.fillStyle = '#15283d'
      ctx.fillRect(-8, -10, 16, 18)
      ctx.fillStyle = white
      ctx.fillRect(-6, -7, 12, 7)
      ctx.fillRect(-5, 3, 3, 3)
      ctx.fillRect(2, 3, 3, 3)
    } else if (a.t === 'hospital') label(ctx, '+', 0, 0, 29, '#712e37')
    else {
      ctx.fillStyle = '#3a434d'
      for (let j = -1; j <= 1; j++) ctx.fillRect(j * 7 - 2, -6, 4, 13)
      ctx.fillRect(-10, 7, 20, 3)
      ctx.beginPath()
      ctx.moveTo(-11, -6)
      ctx.lineTo(0, -13)
      ctx.lineTo(11, -6)
      ctx.fill()
    }
    ctx.restore()
  }
  if (v.guide) {
    const end = v.nodes.at(-1)
    ctx.save()
    ctx.translate((end.x * L - v.x) * 2, (end.z * L - v.z) * 2)
    ctx.rotate(-v.yaw)
    ctx.fillStyle = '#fe7846'
    ctx.beginPath()
    ctx.arc(0, 0, 22, 0, pi * 2)
    ctx.fill()
    arc(ctx, 22, 0, 2 * pi, 4, white)
    ctx.fillStyle = white
    ctx.fillRect(-7, -10, 3, 22)
    ctx.fillRect(-4, -10, 13, 11)
    ctx.restore()
  }
  ctx.restore()
  ctx.fillStyle = '#156d7a'
  ctx.strokeStyle = white
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(384, 269)
  ctx.lineTo(363, 319)
  ctx.lineTo(384, 310)
  ctx.lineTo(405, 319)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#132739'
  ctx.fillRect(0, 0, 768, 78)
  ctx.fillStyle = aqua
  ctx.fillRect(0, 77, 768, 4)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = white
  ctx.font = 'bold 36px JP'
  ctx.fillText(
    v.guide ? routeTitle(v.guide.goal) : c.name + '　' + (tx + 40) + '−' + (tz + 26) + tr(' 地区'),
    30,
    39,
    501
  )
  label(ctx, v.guide ? Math.ceil(v.guide.end - v.distance) + ' m' : km + ' km/h', 648, 40, 39, aqua)
  if (v.guide) {
    const { turn, metres } = nextTurn(v)
    ctx.fillStyle = '#103744'
    ctx.fillRect(0, 431, 768, 85)
    if (v.waiting || v.arrived)
      label(
        ctx,
        v.arrived ? tr('到着！') : tr('信号・前の車を待っています'),
        384,
        476,
        36,
        v.arrived ? aqua : amber
      )
    else {
      ctx.strokeStyle = aqua
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      ctx.save()
      ctx.translate(246, 474)
      if (turn < 0) ctx.scale(-1, 1)
      ctx.beginPath()
      ctx.moveTo(0, 21)
      if (turn) {
        ctx.lineTo(0, -6)
        ctx.quadraticCurveTo(0, -16, 10, -16)
        ctx.lineTo(36, -16)
        ctx.moveTo(23, -28)
        ctx.lineTo(36, -16)
        ctx.lineTo(23, -4)
      } else {
        ctx.lineTo(0, -24)
        ctx.moveTo(-15, -10)
        ctx.lineTo(0, -24)
        ctx.lineTo(15, -10)
      }
      ctx.stroke()
      ctx.restore()
      label(ctx, metres + ' m', 433, 475, 52)
    }
  }
}
