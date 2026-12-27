import { tr, cash } from './i18n.js'
import { now } from './sim.js'
import { guestIncome, programs, cover } from './harbor-fest.js'
import { projectFestival } from './festival-plan.js'
import { icon } from './icons.js'

export const festivalTitle = () => tr('港の花火大会')
const options = () => [tr('町内の夕べ'), tr('市民まつり'), tr('広域大会')]
const watch = () => tr('海辺で花火を見る')
const profit = (n) => cash(n, true)
const num = (n) => Math.round(n).toLocaleString('en-US')
const people = (n) => num(n) + tr('人')
let picture, url
function poster() {
  if (picture) return picture
  const canvas = document.createElement('canvas')
  canvas.width = 852
  canvas.height = 264
  const g = canvas.getContext('2d')
  const glow = g.createLinearGradient(0, 0, 0, 232)
  glow.addColorStop(0, '#12213d')
  glow.addColorStop(0.72, '#544474')
  glow.addColorStop(1, '#de7867')
  g.fillStyle = glow
  g.fillRect(0, 0, 852, 264)
  const random = (i) => {
    const a = Math.sin(i * 77.13) * 4915.25
    return a - Math.floor(a)
  }
  for (let i = 0; i < 120; i++) {
    g.fillStyle = '#fff9de88'
    g.fillRect(852 * random(i), 170 * random(i + 135), 1.6, 1.6)
  }
  for (const [x, y, r, c] of [
    [167, 88, 117, '#ffcd80'],
    [577, 63, 70, '#89ecd7'],
    [713, 109, 99, '#ff918b'],
    [386, 112, 52, '#ffbcd8']
  ]) {
    g.shadowColor = c
    g.shadowBlur = 5
    for (let i = 0; i < 130; i++) {
      const a = 2.4 * i,
        scale = 0.24 + random(i + x) * 0.76
      const dx = Math.cos(a) * r * scale,
        dy = Math.sin(a) * r * scale
      g.strokeStyle = i % 3 ? c : '#fff7c4'
      g.lineWidth = i % 2 ? 2.3 : 1
      g.beginPath()
      g.moveTo(x + dx * 0.69, y + dy * 0.69)
      g.quadraticCurveTo(x + dx * 0.87, y + dy * 0.87, x + dx, y + dy + scale * scale * 26)
      g.stroke()
    }
  }
  g.shadowBlur = 0
  for (let i = 0; i < 52; i++) {
    const x = i * 17,
      h = 47 * random(i + 6)
    g.fillStyle = '#18243a'
    g.fillRect(x, 211 - h, 19, h + 10)
    g.fillStyle = '#ffc577'
    for (let j = 6; j < h; j += 8) g.fillRect(x + 4, 211 - h + j, 3, 3)
  }
  const line = (x, z, X, Z) => {
    g.beginPath()
    g.moveTo(x, z)
    g.lineTo(X, Z)
    g.stroke()
  }
  g.strokeStyle = '#18243a'
  g.lineWidth = 7
  for (let u of [-1, 1]) line(283, 154, 283 + u * 24, 213)
  g.lineWidth = 3.6
  g.beginPath()
  g.arc(283, 154, 52, 0, Math.PI * 2)
  g.stroke()
  for (let i = 0; i < 18; i++) {
    const x = 283 + Math.sin((i * Math.PI) / 9) * 52,
      y = 154 + Math.cos((i * Math.PI) / 9) * 52
    line(283, 154, x, y)
    g.fillStyle = i % 2 ? '#ffc768' : '#83e5d5'
    g.fillRect(x - 4, y, 8, 8)
  }
  g.fillStyle = '#16334f'
  g.fillRect(0, 210, 852, 54)
  for (let i = 0; i < 220; i++) {
    g.fillStyle = ['#82cecf88', '#fdb16d66', '#e6878d77'][i % 3]
    g.fillRect(random(i + 8) * 852, 211 + random(i + 15) * 54, 3 + random(i + 81) * 18, 2.1)
  }
  picture = canvas
  return canvas
}

export function proposal(c, s, desk) {
  const paid = c.festival?.booking
  if (paid) desk.type = paid.type
  if (desk.base !== s || !desk.projection) {
    desk.base = s
    desk.confirm = false
    desk.projection = projectFestival(c, desk.summer)
  }
  const p = desk.projection,
    type = desk.type,
    spec = programs[type],
    r = p.reports[type]
  const last = c.festival?.last
  const blocked = paid
    ? ''
    : p.wait
      ? tr('次の開催は') + now(last.date + 12) + tr('以降です')
      : s.pop < spec.min
        ? tr('必要な人口　') + people(spec.min)
        : c.money < spec.price
          ? tr('資金が足りません')
          : ''
  const room = p.low - (paid ? 0 : spec.price)
  const balance = p.balance + r.sales - (paid ? 0 : spec.price)
  const issue =
    r.guests === spec.seats
      ? tr('満員の見込みです')
      : r.power === r.guests
        ? tr('電力の余裕が足りません')
        : r.water === r.guests
          ? tr('水道の余裕が足りません')
          : r.arrival < r.demand
            ? tr('海辺の駅・バス停・道路を見直そう')
            : p.date % 12 === 7
              ? tr('お店を増やし、海辺に駅を整備しよう')
              : tr('観光客の多い8月も比べてみよう')
  const main = paid
    ? tr('1カ月進める')
    : desk.confirm
      ? tr('前払いを決裁　') + cash(spec.price)
      : tr('開催を検討する')
  const cmd = paid ? 'step' : desk.confirm ? 'approve' : 'check'
  const note =
    blocked ||
    (desk.confirm
      ? tr('開催費は今支払います。開催後も花火を見られます。')
      : room < 0
        ? tr('開幕前に資金がマイナスになる見込みです')
        : issue)
  return { p, type, spec, r, last, blocked, room, balance, issue, note, paid, main, cmd }
}
export function festivalHTML(c, s, desk, { row, meter, pill, badge }) {
  const { p, type, spec, r, last, blocked, room, balance, note, paid, main, cmd } = proposal(c, s, desk)
  const f = c.festival
  const choice = (name, i) =>
    '<button data-do="fest-' + i + '" class="' + (type === i ? 'chosen' : '') + '">' + name + '</button>'
  url ??= poster().toDataURL()
  let html = '<img class="festPoster" alt="" src="' + url + '">'
  if (last) {
    html += pill('fest-watch', icon('Sunset') + watch())
    html += row(
      now(last.date) + '　' + options()[last.type],
      people(last.guests) + '　' + profit(guestIncome(last.guests) - programs[last.type].price)
    )
    html += row(tr('開催回数・最多来場者'), f.editions + tr('回') + '　' + people(f.record))
  }
  html += '<h3>' + now(p.date) + '　' + (paid ? tr('開催決定') : tr('開催の試算')) + '</h3>'
  if (!paid) {
    html += '<div class="festOptions">' + options().map(choice).join('') + '</div>'
    if ((c.m + 2) % 12 !== 7)
      html += pill(
        'fest-date',
        icon('RotateCw') + (desk.summer ? tr('準備2カ月で開催') : tr('次の8月に合わせる'))
      )
  } else html += row(options()[type], tr('開幕まで') + (p.date - c.m + 1) + tr('カ月'))
  html += row(tr('来場見込み'), people(r.guests) + ' / ' + num(spec.seats)) + meter(r.guests / spec.seats)
  html += row(paid ? tr('支払済みの開催費') : tr('開催費・前払い'), cash(spec.price))
  html += row(tr('協賛・出店収入'), cash(r.sales)) + row(tr('大会収支'), badge(profit(r.net), r.net >= 0))
  html += '<p>' + note + '</p>'
  if (!blocked) html += pill('fest-' + cmd, icon(paid ? 'Play' : 'Flag') + main)
  if (desk.confirm) html += pill('fest-cancel', tr('戻る'))
  html +=
    '<h3>' +
    tr('市全体の見通し') +
    '</h3>' +
    row(tr('開幕前の最低資金'), cash(room)) +
    row(tr('開催月末の市の資金'), cash(balance))
  html +=
    '<h3>' +
    tr('会場まで来られる人数') +
    '</h3>' +
    row(tr('徒歩・鉄道'), people(r.walk) + ' / ' + people(r.rail)) +
    row(tr('バス・道路'), people(r.bus) + ' / ' + people(r.coach)) +
    row(tr('海からの観光客'), people(r.outside)) +
    row(tr('電力・水道の上限'), people(r.power) + ' / ' + people(r.water)) +
    row(tr('損益分岐の目安'), people(cover(type)))
  return (
    html +
    '<p>' +
    tr('開催は年に1度。今の政策が続く場合の見込みです。交通網の建設と通常の運行費は大会収支に含みません。') +
    '</p>'
  )
}

export function festivalVR(c, s, desk, { g, text, btn, select }) {
  const { p, type, spec, r, last, blocked, balance, note, paid, main, cmd } = proposal(c, s, desk)
  const active = !!paid
  g.drawImage(poster(), 36, 245, 365, 113)
  text(427, 284, festivalTitle() + '　' + now(p.date), 35, '#fbd69c', 786)
  text(
    427,
    337,
    active
      ? options()[type] + '　' + tr('開幕まで') + (p.date - c.m + 1) + tr('カ月')
      : last
        ? tr('前回') +
          '　' +
          now(last.date) +
          '　' +
          people(last.guests) +
          '　' +
          profit(guestIncome(last.guests) - programs[last.type].price)
        : tr('開催は年に1度。開催費は前払いです。'),
    31,
    '#a9deed',
    786
  )
  if (active) {
    text(
      36,
      427,
      tr('支払済みの開催費') + ' ' + cash(spec.price) + '　' + tr('協賛・出店収入') + ' ' + cash(r.sales),
      33,
      '#f4f4ed'
    )
  } else {
    options().forEach((name, i) =>
      btn(
        34 + i * 300,
        376,
        282,
        72,
        name + ' ' + num(programs[i].seats),
        () => select(String(i)),
        i === type
      )
    )
    if ((c.m + 2) % 12 !== 7)
      btn(934, 376, 301, 72, desk.summer ? tr('準備2カ月で開催') : tr('次の8月に合わせる'), () =>
        select('date')
      )
  }
  text(
    38,
    492,
    tr('来場見込み') +
      ' ' +
      num(r.guests) +
      ' / ' +
      num(spec.seats) +
      '　' +
      tr('開催費') +
      ' ' +
      cash(spec.price) +
      '　' +
      tr('大会収支') +
      ' ' +
      profit(r.net),
    33,
    r.net >= 0 ? '#9af5cb' : '#ffac98'
  )
  text(
    38,
    538,
    tr('徒歩・鉄道') +
      ' ' +
      r.walk +
      ' / ' +
      r.rail +
      '　' +
      tr('バス・道路') +
      ' ' +
      r.bus +
      ' / ' +
      r.coach +
      '　' +
      tr('海からの観光客') +
      ' ' +
      r.outside,
    31,
    '#c1dbec'
  )
  text(
    38,
    584,
    tr('開催月末の市の資金') + ' ' + cash(balance) + '　' + tr('損益分岐の目安') + ' ' + people(cover(type)),
    31,
    '#c1dbec'
  )
  text(38, 632, note, 32, '#ffdf9f')
  const disabled = blocked && !active
  btn(34, 661, 593, 91, disabled ? tr('市政に戻る') : main, () => select(disabled ? 'back' : cmd), !disabled)
  if (desk.confirm) btn(646, 661, 591, 91, tr('戻る'), () => select('cancel'))
  else if (last) btn(646, 661, 591, 91, watch() + '　' + people(last.guests), () => select('watch'), true)
  else btn(646, 661, 591, 91, tr('市政に戻る'), () => select('back'))
}
