import { tr, cash } from './i18n.js'
import { types, key, serviceRadii, now, land, limit } from './sim.js'
import { icon } from './icons.js'
import { lotNumber } from './letters.js'
import { publicCharter } from './public-services.js'
import { serviceOptions, serviceQuote } from './service-plan.js'

export const serviceTitle = () => tr('学校と病院')
export const serviceLegend = () => tr('緑 利用可　橙 定員待ち　赤 圏外　青 施設')
const school = () => tr('通学圏')
const care = () => tr('診療圏')
const tint = {
  served: '#56dfb3',
  outside: '#ff7973',
  full: '#ffb559',
  provider: '#4aaff9',
  selected: '#ffed94'
}
const pct = (value) => Math.floor(value * 1000 + 0.000001) / 10 + '%'
const rate = (r) => (r.demand ? pct(r.rate) : '—')
const percent = (q) => (q.demand ? Math.min(1, q.served / q.demand) : 0)
const planName = (a) => (a.kind === 'new' ? tr('新設') : a.kind === 'wing' ? tr('増築') : tr('増築済み'))
const level = (a) => (a.capacity ? a.used + ' / ' + a.capacity : tr('休止中'))
const space = (v) => v.toLocaleString('en-US')
const unit = (type) => (type === 'school' ? tr('通学できる児童') : tr('受診できる人数'))
const pressure = (m) => (!m.reachable ? tint.outside : m.need > m.served ? tint.full : tint.served)
export const serviceColor = (m, a, type) =>
  a.t === type ? (m.ok ? tint.provider : '#777f95') : m[type] ? pressure(m[type]) : null
export const charterTitle = () => tr('みんなのまち')
export const charterProgress = (c) =>
  c.charter?.won ? tr('認定都市') + '　' + now(c.charter.won) : (c.charter?.run || 0) + ' / 12' + tr('カ月')
const count = (u) => space(u.served) + ' / ' + space(u.demand)
const legend = [tint.served, tint.full, tint.outside, tint.provider]
const caption = (a, type) => planName(a) + '　' + types[type][0] + '　' + lotNumber(a)
const proposal = (p) => lotNumber(p) + '　' + (p.kind === 'new' ? tr('周辺の不足 ') + p.gap : level(p))
const enough = (q) => (q.enough ? tr('この計画で着工') + '　' + cash(q.price) : tr('資金が足りません'))
const warning = (q) =>
  q.report.supply < 1
    ? tr('工事後は電力か水道が不足します')
    : q.report.netCash < 0
      ? tr('工事後の月間収支は赤字です')
      : q.gain <= 0
        ? tr('今月の利用者は増えません。将来の需要も確認しましょう。')
        : tr('同じ月のうちは工事を取り消せます')
const help = () => tr('定員待ちには増築、圏外には新設。水道・電力不足で受け入れ人数が減ります。')
const mapAction = () => tr('場所を地図で見る')
const gain = (q) => (q.gain > 0 ? '+' : '') + q.gain + tr('人')
const info = (u) => tr('圏外') + ' ' + u.outside + '　' + tr('定員待ち') + ' ' + u.waiting
const modes = () => [school(), care(), charterTitle()]

export function serviceFile(c, s, d) {
  if (d.source !== s) {
    d.source = s
    d.options = serviceOptions(c, s, d.type)
    d.paper = null
    d.image = null
    d.quote = d.point ? serviceQuote(c, s, d.type, d.point.x, d.point.z) : null
    if (!d.quote) d.point = null
    d.offset = limit(d.offset || 0, 0, Math.floor(Math.max(0, d.options.length - 1) / 4) * 4)
  }
  return d
}
function sketch(c, s, d) {
  if (d.image) return d.image
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')
  const w = (canvas.width = 920),
    h = (canvas.height = 426)
  g.fillStyle = '#132d42'
  g.fillRect(0, 0, w, h)
  const type = d.type
  const lots = Object.values(c.map).filter((a) => a.t !== 'road' || a.station)
  const p = d.quote
  const target = p || null
  if (target) lots.push(target)
  const x0 = Math.min(...lots.map((a) => a.x)),
    x1 = Math.max(...lots.map((a) => a.x))
  const z0 = Math.min(...lots.map((a) => a.z)),
    z1 = Math.max(...lots.map((a) => a.z))
  const cx = (x1 + x0) / 2,
    cz = (z1 + z0) / 2
  const step = Math.min(34, (h - 53) / (z1 - z0 + 1), (w - 65) / (x1 - x0 + 1))
  const X = (a) => w * 0.5 + (a.x - cx) * step
  const Z = (a) => h * 0.5 + (a.z - cz) * step
  const rect = (x, y, width, color) => {
    g.fillStyle = color
    g.beginPath()
    g.roundRect(x - width / 2, y - width / 2, width, width, Math.min(4, width * 0.23))
    g.fill()
  }
  function ring(x, y, r, col, width, fill) {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    g.strokeStyle = col
    g.lineWidth = width
    g.stroke()
  }
  for (let z = Math.floor(cz - (h / step) * 0.5) - 1; z <= cz + (h / step) * 0.5 + 1; z++)
    for (let x = Math.floor(cx - (w / step) * 0.5) - 1; x <= cx + (w / step) * 0.5 + 1; x++) {
      const a = { x, z }
      if (!land(x, z)) continue
      const lot = c.map[key(x, z)]
      g.fillStyle = lot?.t === 'road' ? '#43606f' : lot ? '#314955' : '#253d4d'
      g.fillRect(X(a) - step * 0.49, Z(a) - step * 0.49, step * 0.98, step * 0.98)
    }
  for (const site of s.provision[type].sites)
    ring(X(site), Z(site), step * serviceRadii[type], '#80b9f684', 2, '#5fc3fa10')
  if (target) ring(X(target), Z(target), step * serviceRadii[type], tint.selected, 3, '#ffcc6e16')
  for (const [id, a] of Object.entries(c.map)) {
    const m = s.info[id]
    if (!m[type] || !m.ok) continue
    rect(X(a), Z(a), step * 0.81, pressure(m[type]))
    const b = target?.report.info[id]?.[type]
    if (b && b.served > m[type].served) ring(X(a), Z(a), step * 0.34, '#ffffff', 2.5)
  }
  for (const site of s.provision[type].sites) {
    const x = X(site),
      z = Z(site),
      r = Math.max(17, step * 0.76)
    ring(x, z, r, '#dffaff', 3, tint.provider)
    g.strokeStyle = '#0e314c'
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(x - r * 0.59, z)
    g.lineTo(x + r * 0.59, z)
    if (type === 'hospital') {
      g.moveTo(x, z - r * 0.59)
      g.lineTo(x, z + r * 0.59)
    } else {
      g.moveTo(x - r * 0.58, z - 0.36 * r)
      g.lineTo(x, z - r * 0.71)
      g.lineTo(x + 0.58 * r, z - 0.36 * r)
      g.moveTo(x - r * 0.58, z + 0.4 * r)
      g.lineTo(x + 0.58 * r, z + 0.4 * r)
    }
    g.stroke()
  }
  if (target) {
    const x = X(target),
      z = Z(target)
    ring(x, z, Math.max(24, step), tint.selected, 6)
    if (target.kind === 'new') ring(x, z, 9, '#153049', 4, tint.selected)
  }
  g.textAlign = 'center'
  g.font = 'bold 21px Arial'
  g.fillStyle = '#deecf0'
  g.fillText('N', w - 30, 74)
  g.beginPath()
  g.moveTo(w - 30, 18)
  g.lineTo(w - 20, 49)
  g.lineTo(w - 30, 43)
  g.lineTo(w - 40, 49)
  g.fill()
  d.image = canvas
  return canvas
}
export function serviceOverlay(b, c, s, type, blocks, highlight) {
  for (const [k, a] of Object.entries(c.map)) {
    const color = serviceColor(s.info[k], a, type)
    if (!color) continue
    const y = Math.max(0.33, ...(blocks.get(k) || []).map((p) => p.h + 0.43))
    b.floor(a.x * 24, y, a.z * 24, 22, 22, parseInt(color.substring(1), 16))
  }
  if (highlight) {
    const { x, z } = highlight
    const y = Math.max(0.5, ...(blocks.get(key(x, z)) || []).map((p) => p.h + 0.71))
    for (const j of [-1, 1]) {
      b.floor(x * 24 + j * 10, y, z * 24, 3.7, 23, 0xffdc63)
      b.floor(x * 24, y, z * 24 + j * 10, 18, 3.7, 0xffdc63)
    }
  }
}
function rules(c, s) {
  const status = publicCharter(s)
  return [
    [tr('都市目標'), c.medal + ' / 4', c.medal === 4],
    [tr('人口') + '　6,000+', space(s.pop), status.population],
    [tr('学校') + '　95%+', rate(s.provision.school), status.school],
    [tr('病院') + '　95%+', rate(s.provision.hospital), status.hospital],
    [tr('供給と道路接続'), pct(s.supply) + '　' + tr('未接続') + ' ' + s.bad, status.utilities],
    [tr('月間収支'), cash(s.netCash, true), status.balance]
  ]
}
const awardNote = (c) =>
  c.charter?.won
    ? tr('市庁舎に金の市章が飾られました')
    : tr('都市目標を4つ達成後、すべての条件を12カ月連続で満たそう。')
export function serviceHTML(c, s, d, { row, pill, meter, badge }) {
  const { type, quote: q, options } = d
  const u = s.provision[type]
  let html =
    '<div class="tabs campusTabs">' +
    modes()
      .map(
        (t, i) =>
          '<button data-do="svc-' +
          i +
          '" class="' +
          ((d.award ? i === 2 : i === (type === 'school' ? 0 : 1)) ? 'sel' : '') +
          '">' +
          t +
          '</button>'
      )
      .join('') +
    '</div>'
  if (d.award) {
    return (
      html +
      '<h3>' +
      icon('Landmark') +
      ' ' +
      charterTitle() +
      '</h3><p>' +
      awardNote(c) +
      '</p>' +
      row(tr('達成月数'), charterProgress(c)) +
      meter((c.charter?.run || 0) / 12) +
      rules(c, s)
        .map(([k, v, b]) => row(k, badge((b ? '✓ ' : '') + v, b)))
        .join('') +
      (c.charter?.won
        ? pill('svc-hall', icon('Landmark') + tr('市庁舎で金の市章を見る'))
        : pill('svc-next', tr('1カ月進める')))
    )
  }
  d.paper ??= sketch(c, s, d).toDataURL()
  html += '<img class="serviceSketch" src="' + d.paper + '" alt="' + serviceLegend() + '">'
  html +=
    '<div class="keyline">' +
    [tr('利用可'), tr('定員待ち'), tr('圏外'), tr('施設')]
      .map((name, i) => '<span style="--color:' + legend[i] + '">' + name + '</span>')
      .join('') +
    '</div>'
  if (q) {
    html +=
      '<h3>' +
      caption(q, type) +
      '</h3>' +
      row(unit(type), rate(q.before) + ' → ' + rate(q.after)) +
      row(tr('利用者の増減'), badge(gain(q), q.gain > 0))
    html +=
      row(tr('建設費 / 毎月の維持費'), cash(q.price) + ' / ' + cash(q.monthly)) +
      row(tr('着工後の資金'), cash(q.balance)) +
      row(tr('月間収支'), badge(cash(q.report.netCash, true), q.report.netCash >= 0))
    html += '<p>' + warning(q) + '</p>'
    if (q.enough) html += pill('svc-approve', icon('Pickaxe') + enough(q))
    else html += '<p>' + enough(q) + '</p>'
    html += pill('svc-map', icon('MapPinned') + mapAction()) + pill('svc-back', tr('戻る'))
    html += row(tr('供給率'), pct(q.report.supply)) + row(tr('この施設の利用 / 定員'), level(q.site))
    return html
  }
  html +=
    row(unit(type), count(u) + '　' + rate(u)) +
    meter(percent(u)) +
    row(tr('圏外 / 定員待ち'), space(u.outside) + ' / ' + space(u.waiting))
  html += '<p>' + help() + '</p>'
  html += pill('svc-map', icon('MapPinned') + tr('地図で用地を選ぶ'))
  html += '<h3>' + tr('候補地と既存施設') + '</h3>'
  if (!options.length) html += '<p>' + tr('未利用の住宅の近くに道路と空き地を用意しましょう。') + '</p>'
  for (const [i, o] of options.entries()) html += pill('svc-site' + i, planName(o) + '　' + proposal(o))
  html +=
    '<p>' +
    tr('半径') +
    serviceRadii[type] +
    tr('区画。圏外と定員待ちの多い地域から新設候補を最大3件表示します。') +
    '</p>'
  return html
}

export function serviceVR(c, s, d, { g, btn, text, choose }) {
  const { type, options, quote: q } = d
  const u = s.provision[type]
  const cyan = '#9aedda',
    ice = '#b8d8ef',
    gold = '#fbd486'
  const button = (x, y, w, h, label, k, on = false) => btn(x, y, w, h, label, () => choose(k), on)
  modes().forEach((a, i) =>
    button(34 + i * 402, 246, 388, 70, a, String(i), d.award ? i === 2 : i === (type === 'school' ? 0 : 1))
  )
  if (d.award) {
    text(35, 371, charterTitle() + '　' + charterProgress(c), 39, gold)
    text(35, 424, awardNote(c), 32, ice)
    rules(c, s).forEach(([label, value, ok], i) => {
      const x = 38 + (i % 2) * 606,
        y = 494 + Math.floor(i / 2) * 62
      text(x, y, (ok ? '✓ ' : '○ ') + label + '　' + value, 32, ok ? cyan : '#ffae99', 579)
    })
    if (c.charter?.won) button(35, 677, 584, 82, tr('市庁舎で金の市章を見る'), 'hall', true)
    else button(35, 677, 584, 82, tr('1カ月進める'), 'next', true)
    button(640, 677, 585, 82, tr('市政に戻る'), 'close')
    return
  }
  g.drawImage(sketch(c, s, d), 35, 332, 519, 240)
  text(35, 616, serviceLegend(), 29, ice, 519)
  if (q) {
    text(576, 373, caption(q, type), 36, gold, 642)
    text(576, 423, unit(type) + '　' + rate(q.before) + ' → ' + rate(q.after), 32, cyan, 646)
    text(
      576,
      470,
      tr('利用者の増減') + '　' + gain(q) + '　' + tr('供給率') + ' ' + pct(q.report.supply),
      32,
      cyan,
      644
    )
    text(576, 519, tr('建設費 / 毎月の維持費') + '　' + cash(q.price) + ' / ' + cash(q.monthly), 31, ice, 644)
    text(576, 567, tr('着工後の資金') + ' ' + cash(q.balance), 32, ice, 644)
    text(576, 614, tr('月間収支') + ' ' + cash(q.report.netCash, true), 32, ice, 644)
    text(36, 664, warning(q), 31, gold)
    button(35, 688, 494, 75, enough(q), q.enough ? 'approve' : 'back', q.enough)
    button(543, 688, 448, 75, mapAction(), 'map')
    button(1005, 688, 221, 75, tr('戻る'), 'back')
    return
  }
  text(36, 661, count(u) + '　' + rate(u), 34, cyan, 506)
  text(36, 706, info(u), 31, ice, 505)
  button(565, 330, 662, 73, tr('地図で用地を選ぶ'), 'map', true)
  options
    .slice(d.offset, d.offset + 4)
    .forEach((o, i) =>
      button(565, 414 + i * 70, 662, 61, planName(o) + '　' + proposal(o), 'site' + (d.offset + i))
    )
  if (!options.length) text(569, 482, tr('未利用の住宅の近くに道路と空き地を用意しましょう。'), 31, ice, 654)
  text(36, 752, tr('水道・電力不足で定員が減ります'), 28, gold, 504)
  button(565, 695, 203, 65, tr('前へ'), 'prev', d.offset > 0)
  button(781, 695, 203, 65, tr('次へ'), 'more', d.offset + 4 < options.length)
  button(996, 695, 231, 65, tr('市政に戻る'), 'close')
}
