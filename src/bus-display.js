import { busFare, seats } from './bus.js'
import { cash, tr, yen } from './i18n.js'
import { busyFirst, occupancy, sectionTint } from './transit.js'
import { assess, key, L } from './sim.js'
import { lotNumber } from './letters.js'
import { icon } from './icons.js'

export const busTitle = (t) =>
  'B' + String(t.id).padStart(2, '0') + '　' + lotNumber(t.a) + ' ↔ ' + lotNumber(t.b)
export const busHint = () => tr('道路沿いの別々の場所にバス停を2つ建てると自動で開通します。')
export function busDashboard(c, s, { stepper, row, meter, badge, pill }) {
  const balance = s.busIncome - s.busCost
  let html = '<h3>' + tr('市営バス') + '　' + tr('均一運賃 ') + yen(busFare) + '</h3>'
  html += stepper('B', tr('バス・毎時'), c.busFreq + tr('本'))
  html += row(tr('朝の通勤 / 乗り継ぎ'), s.byBus + ' / ' + s.busChanges + tr('人'))
  html += row(tr('満員で乗れなかった人'), s.busDenied + tr('人'))
  html += row(tr('月間運賃収入'), cash(s.busIncome))
  html += row(tr('維持・運行費'), cash(-s.busCost))
  html += row(tr('営業収支'), badge(cash(balance, true), balance >= 0))
  if (!s.busLines.length) return html + '<p>' + busHint() + '</p>'
  html += pill('layer8', icon('BusFront') + tr('バス路線を地図に表示'))
  html += '<h3>' + tr('停留所の地区番号と乗車率') + '</h3>'
  for (const t of busyFirst(s.busLines)) {
    html +=
      '<div class="sectionFlow"><b>' +
      busTitle(t) +
      '</b><span>' +
      t.load +
      ' / ' +
      t.capacity +
      '　' +
      Math.round(100 * occupancy(t)) +
      '%</span></div>'
    html += meter(occupancy(t), sectionTint(t))
  }
  html +=
    '<p>' +
    tr('朝の定員は1区間あたり毎時の本数 × ') +
    seats +
    tr('人。乗り継いでも運賃は1回分です。') +
    '</p>'
  html += '<p>' + tr('停留所に近いほど利用者が増えます。長い路線や増便は運行費がかかります。') + '</p>'
  return html
}
export function busOverlay(b, c, s) {
  const link = (a, r, col, w) => {
    b.floor(
      ((a.x + r.x) * L) / 2,
      1.2,
      ((a.z + r.z) * L) / 2,
      a.x === r.x ? w : L + w,
      a.z === r.z ? w : L + w,
      col
    )
  }
  for (const line of busyFirst(s.busLines).reverse()) {
    const color = parseInt(sectionTint(line).slice(1), 16)
    for (let j = 1; j < line.path.length; j++) link(line.path[j - 1], line.path[j], color, 6.5)
  }
  for (const a of Object.values(c.map)) {
    if (a.t !== 'bus') continue
    const m = s.info[key(a.x, a.z)],
      color = m.bus > 0 ? 0xfff7c0 : 0xfb6969
    if (m.curb) link(m.curb, a, color, 3)
    b.floor(a.x * L, 1.2, a.z * L, 15, 15, color)
    b.floor(a.x * L, 1.2, a.z * L, 9, 9, 0x175967)
  }
}
// The line tree may change with each alternative. Estimate actual network
// costs for the selected site, without touching the live city or its clock.
const estimates = new WeakMap()
export function busRunChange(c, s, p) {
  if (estimates.has(p)) return estimates.get(p)
  const k = key(p.x, p.z)
  const next = assess({ ...c, map: { ...c.map, [k]: { x: p.x, z: p.z, t: 'bus', l: 1, n: 0, max: 1 } } })
  const change = next.busRuns - s.busRuns
  estimates.set(p, change)
  return change
}
