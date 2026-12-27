import { tr, cash } from './i18n.js'
import { plantType, plants } from './power.js'
import { lotNumber } from './letters.js'
import { icon } from './icons.js'

export const gridTitle = () => tr('電力計画')
const name = (type) =>
  ({ thermal: tr('火力'), compact: tr('高効率'), wind: tr('風力・蓄電'), current: tr('現状') })[type]
const legend = () => tr('緑 発電　青 放電　赤 不足　白 需要')
const printing = () => tr('12カ月を試算中…')
const empty = () => tr('道路沿いに発電所を建てると年間の電力計画を比較できます。')
const modes = ['current', 'compact', 'wind']
const aqua = '#64ecd3',
  ice = '#8fd0ff',
  gold = '#ffd180',
  white = '#f1f6ff',
  red = '#ff846c'
function paper(d) {
  if (!d.result) return
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 310
  const g = canvas.getContext('2d')
  chart(g, d, 0, 0, 768, 310)
  return canvas.toDataURL()
}
function chart(g, d, x, y, w, h) {
  g.save()
  g.translate(x, y)
  g.scale(w / 768, h / 310)
  g.fillStyle = '#081b2d'
  g.fillRect(0, 0, 768, 310)
  if (!d.result) {
    g.restore()
    return
  }
  const data = d.result.year
  const top = Math.max(100, ...data.map((t) => Math.max(t.demand, t.output + t.released)))
  const max = Math.ceil(top / 100) * 100
  const height = 234 / max
  g.textAlign = 'right'
  g.textBaseline = 'middle'
  g.font = '550 24px system-ui'
  for (const k of [0, 0.5, 1]) {
    const Y = 260 - k * 234
    g.fillStyle = '#294158'
    g.fillRect(83, Y - 1, 668, 2)
    g.fillStyle = '#c8dbea'
    g.fillText(k * max, 72, Y, 66)
  }
  g.textAlign = 'center'
  const X = (i) => 112 + i * 55.2
  data.forEach((m, i) => {
    const x = X(i)
    g.fillStyle = m.shortage ? red : '#bbd7e9'
    g.fillText((m.m % 12) + 1, x, 287)
    let y = 260
    for (const [amt, tint] of [
      [m.output, aqua],
      [m.released, '#4b9fea'],
      [m.shortage, red]
    ]) {
      g.fillStyle = tint
      g.fillRect(x - 15.5, y - amt * height, 31, amt * height)
      y -= amt * height
    }
  })
  g.beginPath()
  for (const [i, m] of data.entries()) g.lineTo(X(i), 260 - height * m.demand)
  g.strokeStyle = '#152b3d99'
  g.lineWidth = 9
  g.stroke()
  g.strokeStyle = white
  g.lineWidth = 4.5
  g.stroke()
  data.forEach((m, i) => {
    const y = 260 - height * m.demand
    g.fillStyle = m.shortage ? red : white
    g.beginPath()
    g.arc(X(i), y, 6, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#152b3d'
    g.lineWidth = 2
    g.stroke()
  })
  g.restore()
}
function fact(d) {
  const mode = d.bid?.type || plantType(d.site)
  if (!d.connected) return tr('道路に接続すると送電が始まります。')
  if (mode === 'wind') return tr('季節で出力が変化。余剰を蓄電し、不足時は月80まで放電。')
  if (mode === 'compact') return tr('毎月535を発電。排煙を従来比69%削減。')
  return tr('毎月380を発電。周辺に排煙が広がります。')
}
const projectTitle = (d) => name(plantType(d.site)) + '　' + lotNumber(d.site)
const months = (d) => (d.result ? d.result.deficits + tr(' カ月 / 12') : '…')
const bank = (d) => (d.result ? cash(d.result.money) : '…')
const balance = (d) => (d.bid ? cash(-d.bid.monthly, true) : cash(-plants[plantType(d.site)].upkeep, true))
const summary = (d) => {
  const grid = d.result?.year[0]
  if (!grid) return printing()
  return tr('今月の発電 / 需要') + '　' + grid.output + ' / ' + grid.demand
}
const charge = (d) => {
  const m = d.result?.year[0]
  return m ? m.after + ' / ' + m.capacity : '…'
}
const approve = (d) =>
  !d.bid ? tr('現在の設備') : d.bid.after < 0 ? tr('資金不足') : tr('改修する') + '　' + cash(d.bid.price)
const nextStep = (d) => (d.bid ? tr('月の収支差') : tr('月の維持費'))
const label = (d, mode) =>
  mode === 'current' ? name(mode) : name(mode) + (mode === plantType(d.site) ? ' ✓' : '')
export function gridHTML(d, { pill, row, badge }) {
  if (!d.site) return '<p>' + empty() + '</p>' + pill('grid-close', tr('戻る'))
  const prev = d.list.length > 1
  const choose = (k, v, active = false) =>
    '<button data-do="grid-' + k + '" class="' + (active ? 'active' : '') + '">' + v + '</button>'
  let html =
    '<div class="powerTabs">' +
    (prev ? choose('prev', '‹') : '') +
    '<b>' +
    projectTitle(d) +
    '　' +
    (d.index + 1) +
    ' / ' +
    d.list.length +
    '</b>' +
    (prev ? choose('next', '›') : '') +
    '</div>'
  if (d.connected)
    html +=
      '<div class="powerTabs">' + modes.map((k) => choose(k, label(d, k), d.mode === k)).join('') + '</div>'
  if (d.result) d.image ??= paper(d)
  html +=
    '<div class="powerStats"><b>' +
    summary(d) +
    '</b>' +
    (d.result
      ? '<img class="serviceSketch" alt="' + legend() + '" src="' + d.image + '">'
      : '<div class="powerWait"></div>') +
    '<small>' +
    legend() +
    '</small></div>'
  html +=
    row(tr('電力不足'), badge(months(d), !d.result?.deficits)) +
    row(tr('月末の蓄電量'), charge(d)) +
    row(nextStep(d), balance(d)) +
    row(tr('1年後の資金'), bank(d)) +
    '<p>' +
    fact(d) +
    '</p>'
  if (d.bid)
    html +=
      d.bid.after < 0
        ? '<p>' + tr('資金不足') + '</p>'
        : d.result
          ? pill('grid-approve', icon('Zap') + approve(d))
          : ''
  return html + pill('grid-map', icon('MapPinned') + tr('公害マップで見る')) + pill('grid-close', tr('戻る'))
}
export function gridVR(d, { g, btn, text, choose }) {
  const button = (x, y, w, h, label, cmd, hot = false) => btn(x, y, w, h, label, () => choose(cmd), hot)
  if (!d.site) {
    text(39, 381, empty(), 37, white, 1193)
    button(35, 672, 1183, 83, tr('戻る'), 'close')
    return
  }
  button(36, 254, 111, 76, '‹', 'prev')
  text(174, 296, projectTitle(d) + '   ' + (d.index + 1) + ' / ' + d.list.length, 35, white, 373)
  button(563, 254, 109, 76, '›', 'next')
  if (d.connected) modes.forEach((k, i) => button(697 + 184 * i, 254, 178, 76, label(d, k), k, d.mode === k))
  chart(g, d, 36, 349, 662, 267)
  text(47, 649, legend(), 29, ice, 650)
  const line = (y, l, v, color = white) => {
    text(727, y, l, 30, '#bbd7ea', 263)
    text(1008, y, v, 31, color, 218)
  }
  text(730, 371, summary(d), 34, aqua, 493)
  line(424, tr('電力不足'), months(d), d.result?.deficits ? red : aqua)
  line(471, tr('月末の蓄電量'), charge(d))
  line(519, nextStep(d), balance(d))
  line(566, tr('1年後の資金'), bank(d), gold)
  text(726, 635, fact(d), 28, ice, 501)
  if (d.bid && d.bid.after >= 0 && d.result) button(35, 685, 485, 81, approve(d), 'approve', true)
  else text(58, 728, d.result ? approve(d) : printing(), 34, gold, 452)
  button(536, 685, 392, 81, tr('公害マップで見る'), 'map')
  button(947, 685, 285, 81, tr('戻る'), 'close')
}
