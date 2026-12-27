import { tr, cash } from './i18n.js'
import { key } from './sim.js'
import { lotNumber } from './letters.js'
import { roadPage } from './roadworks.js'

export const percent = (v) => Math.round(100 * (v || 0)) + '%'
export const roadLabel = (a) => lotNumber(a) + (a.arterial ? '　' + tr('改良済み') : '')
export const roadName = (q) => (q.restore ? tr('通常の道路に戻す') : tr('道路を改良する'))
export const roadHint = () => tr('交差点や車線の誘導を改良し、混み始める目安を45台から81台に引き上げます。')
export const delayLabel = (v) => v + tr('分')
export function spillLine(q) {
  return Math.round(q.spill * 100) > 0
    ? tr('混雑が増える地点　') + lotNumber(q.worst) + '  +' + Math.round(q.spill * 100) + tr('ポイント')
    : tr('他の道路への大きな影響はありません。')
}
export function streetColor(m) {
  return !m?.ok
    ? '#526476'
    : m.cong > 0.65
      ? '#fb6a5e'
      : m.cong > 0.4
        ? '#ffac60'
        : m.cong > 0.2
          ? '#ffdb75'
          : m.cong > 0.05
            ? '#a5dd90'
            : '#4cd5b4'
}
export function roadRows(s, q) {
  return [
    [tr('通勤車両'), q.now.flow, q.next.flow, tr(' 台')],
    [tr('この区画の混雑度'), percent(q.now.cong), percent(q.next.cong), ''],
    [tr('市全体の最大混雑度'), percent(s.traffic), percent(q.future.traffic), ''],
    [tr('全市の渋滞損失'), s.delayMinutes, q.future.delayMinutes, tr('分')],
    [tr('市の月間収支'), cash(s.netCash, true), cash(q.future.netCash, true), '']
  ]
}
function localMap(c, q) {
  let zones = '',
    strokes = ''
  const { x, z } = q.lot
  for (let j = -2; j <= 2; j++)
    for (let i = -5; i <= 5; i++) {
      const id = key(x + i, z + j),
        lot = c.map[id],
        m = q.future.info[id]
      if (!lot) continue
      const px = 154 + 27 * i,
        py = 72 + 27 * j
      if (lot.t === 'road') {
        zones +=
          '<rect x="' +
          (px - 12) +
          '" y="' +
          (py - 12) +
          '" width="24" height="24" rx="4" fill="' +
          streetColor(m) +
          '"/>'
        if (id === q.id)
          strokes +=
            '<rect x="' +
            (px - 14) +
            '" y="' +
            (py - 14) +
            '" width="28" height="28" rx="6" stroke="#fff" stroke-width="3" fill="none"/><circle cx="' +
            px +
            '" cy="' +
            py +
            '" r="5" fill="#182d3d"/>'
        else if (lot.arterial) strokes += '<circle cx="' + px + '" cy="' + py + '" r="4" fill="#105686"/>'
      } else
        zones +=
          '<rect x="' + (px - 10) + '" y="' + (py - 10) + '" width="20" height="20" rx="4" fill="#30495a"/>'
    }
  return (
    '<svg viewBox="0 0 308 144" width="100%" style="display:block;background:#112433;border-radius:12px">' +
    zones +
    strokes +
    '</svg>'
  )
}
export function streetReport(c, s, { row, meter, pill }, offset, improved) {
  const page = roadPage(c, s, offset, improved)
  let html =
    row(tr('朝の車通勤'), s.trips - s.riders - s.byBus + tr('人')) +
    row(tr('迂回した車'), s.detours + tr(' 台')) +
    row(tr('全市の渋滞損失'), delayLabel(s.delayMinutes)) +
    '<p>' +
    tr('通勤者全員の渋滞による遅れを、朝1回分で合計しています。') +
    '</p>' +
    pill('layer2', tr('道路混雑を地図で見る')) +
    (page.count
      ? pill(
          'filterRoads',
          page.active
            ? tr('遅れの大きい道路')
            : tr('改良済み') +
                ' ' +
                page.count +
                '　<small>' +
                tr('維持費') +
                ' ' +
                cash(page.cost) +
                '</small>'
        )
      : '') +
    '<h3>' +
    (page.active ? tr('改良済み') : tr('遅れの大きい道路')) +
    '　' +
    (page.start + 1) +
    '–' +
    (page.start + page.rows.length) +
    ' / ' +
    page.total +
    '</h3>'
  for (const { lot, m } of page.rows) {
    html +=
      pill(
        'road@' + key(lot.x, lot.z),
        roadLabel(lot) + ' <small>' + m.flow + tr(' 台') + '　' + percent(m.cong) + '</small>'
      ) + meter(m.cong || 0, streetColor(m))
  }
  html += row(
    page.previous ? '<button data-do="prevRoads">←</button>' : '',
    page.next ? '<button data-do="nextRoads">→</button>' : ''
  )
  return html + '<p>' + tr('「調査」でほかの道路を選んでも、工事の効果を試算できます。') + '</p>'
}
export function proposalHTML(c, s, q, { row, pill }) {
  let html =
    '<h3>' +
    tr('工事後の混雑予測') +
    '</h3>' +
    localMap(c, q) +
    '<p>' +
    tr('白枠が工事場所。緑は空いている道、赤は渋滞です。') +
    '</p>'
  html += row(tr('工事費'), cash(q.cost)) + row(tr('月々の維持費の変化'), cash(q.maintenance, true))
  for (const [title, a, b, u] of roadRows(s, q)) html += row(title, a + ' → ' + b + u)
  html += '<p>' + spillLine(q) + '</p>'
  if (!q.restore) html += '<p>' + roadHint() + '</p>'
  return (
    html +
    (q.cost > c.money && !q.restore
      ? '<div class="banner">' + tr('資金が足りません') + '</div>'
      : pill('commitRoad', roadName(q) + '　' + cash(q.cost))) +
    pill('roadMap', tr('地図で場所を確認')) +
    pill('traffic', tr('道路一覧に戻る'))
  )
}
