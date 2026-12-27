import { readyToLift } from './crane.js'
import { cash, tr } from './i18n.js'
import { port, license, targetUnits } from './freight.js'
import { L, now } from './sim.js'
import { station } from './vehicles.js'
import { lotNumber } from './letters.js'
import { icon } from './icons.js'
export const portName = () => tr('南ふ頭')
export const title = () => tr('貨物鉄道と港')
const signed = (n) => cash(n, true)
export function cargoHint(q) {
  const f = q.report?.cargo
  if (q.reason === 'blocked')
    return lotNumber(q.at) + tr(' に建物があります。別の経路で南ふ頭駅を接続できます。')
  if (q.reason === 'disconnected') return tr('みなと公園の 46−26 まで、西の市外道路を延ばしてください。')
  if (q.reason === 'money') return tr('工事にはもう少し資金が必要です。')
  if (f.status === 'slots') return tr('旅客列車が全枠を使用中です。旅客を毎時9本以下にすると貨物を運べます。')
  if (f.status === 'factory') return tr('港に通じる駅の近くに工場を増やし、電力と水を確保してください。')
  if (f.status === 'reserve') return tr('市内の在庫を優先しています。資材がたまると出荷します。')
  if (f.status === 'network') return tr('南ふ頭駅と工場側の駅を線路でつないでください。')
  if (f.status === 'off') return tr('出荷を休止します。道路と駅の維持費は続きます。')
  if (f.room < f.output) return tr('運べない資材があります。空きがあれば貨物の枠を増やせます。')
  return tr('工場から資材を集め、鉄道で南ふ頭へ運びます。')
}
const route = (d) => d.stops.map(station).join(' → ')
const dispatchLabel = () => tr('貨物の運行枠')
const holdLabel = () => tr('建設用に残す資材')
export function permit(q) {
  return q.initial
    ? tr('開港する　') + cash(q.spend)
    : q.repair
      ? tr('復旧する　') + cash(q.spend)
      : tr('この運行案を適用')
}
export function cargoPanel(c, s, folder, ui) {
  const { row, pill, meter, badge } = ui,
    { q, year, choice } = folder
  const f = q.report?.cargo
  const adjustment = (id, label, value) =>
    row(
      label,
      '<button data-do="port-' +
        id +
        '-less">−</button> <b>' +
        value +
        '</b> <button data-do="port-' +
        id +
        '-more">＋</button>'
    )
  let html =
    '<div class="portHead"><strong>' + portName() + '　46−34</strong><span>' + now(c.m) + '</span></div>'
  if (q.initial || q.repair) {
    html += '<p>' + tr('みなと公園から南へ延伸。既存の道路と駅はそのまま使います。') + '</p>'
    if (q.next)
      html +=
        row(tr('新設道路 / 高架駅'), q.roads.length + ' / ' + q.stations.length) +
        row(tr('工事費の合計'), cash(q.spend)) +
        row(tr('道路・鉄道の月間費用増'), signed(q.infrastructure))
  } else {
    html += pill('port-visit', icon('Footprints') + tr('ふ頭を歩く'))
    if (readyToLift(c))
      html += pill(
        'port-game',
        icon('Ship') +
          tr('クレーンで積み込み') +
          (c.freight.shifts ? '　' + tr('達成 ') + c.freight.shifts : '')
      )
    else html += '<p>' + tr('累計100単位の出荷でクレーンに乗れます') + '</p>'
    html +=
      row(tr('累計出荷'), c.freight.shipped + ' / ' + targetUnits) +
      meter(Math.min(1, c.freight.shipped / targetUnits)) +
      row(tr('貨物の累計収支'), signed(c.freight.profit))
  }
  if (f) {
    html +=
      '<div class="manifest">' +
      row(tr('今月の出荷案 / 上限'), f.loads + ' / ' + f.room) +
      meter(f.loads / Math.max(1, f.room), '#ffca78') +
      row(tr('貨物収支'), badge(signed(f.net), f.net >= 0)) +
      row(tr('市の月間収支'), signed(s.netCash) + ' → ' + badge(signed(q.report.netCash), q.delta >= 0)) +
      '</div>'
    html +=
      adjustment('trains', dispatchLabel(), choice.trains) +
      adjustment('reserve', holdLabel(), choice.reserve)
  }
  html += '<div class="banner">' + cargoHint(q) + '</div>'
  if (year) {
    html +=
      '<h3>' +
      tr('12カ月の見通し') +
      '</h3>' +
      row(tr('出荷量 / 貨物収支'), year.shipments + ' / ' + signed(year.net)) +
      row(tr('12カ月後の資金'), cash(year.treasury)) +
      row(tr('現状との差・工事費込み'), badge(signed(year.change), year.change >= 0)) +
      row(tr('残る資材'), year.stock)
    if (year.low < 0) html += '<div class="banner">' + tr('期間中に資金がマイナスになります。') + '</div>'
  }
  if (!q.reason && folder.changed)
    html += '<div class="portPermit">' + pill('port-confirm', permit(q)) + '</div>'
  if (q.repair) html += pill('port-reset', tr('運行計画に戻る'))
  else if (f?.status === 'network' && !q.initial) html += pill('port-repair', tr('線路の復旧を見積もる'))
  if (f) html += pill('port-compare', icon('ChartSpline') + tr('工事費を含めて1年後を比較'))
  html += pill('port-map', icon('Map') + tr('貨物の経路を地図に表示'))
  if (f) {
    html += '<h3>' + tr('出荷明細') + '</h3>'
    html +=
      row(tr('資材の在庫 / 今月の供給'), c.stock + ' / +' + s.materials) +
      row(tr('出荷可能な生産量'), f.output) +
      row(tr('輸出単価'), cash(f.market)) +
      row(tr('輸出収入'), cash(f.sales)) +
      row(tr('港と貨物列車の費用'), signed(-f.cost))
    for (const d of f.depots.slice(0, 5))
      html += '<p>' + route(d) + '</p>' + row(tr('出荷量 / 集荷可能量'), d.load + ' / ' + d.output)
  }
  html +=
    '<p>' +
    tr('旅客と貨物で全10枠。旅客を優先し、貨物1枠で月6単位まで運びます。出荷後に残った資材で建設します。') +
    '</p>'
  html +=
    '<p>' +
    tr('運行中は月28万と予約1枠ごとに12万、さらに輸送費が必要です。0枠にすると休止できます。') +
    '</p>'
  if (q.initial)
    html += '<p>' + tr('開港費') + ' ' + cash(license) + '　' + tr('道路と駅の新設費は別途加算。') + '</p>'
  return html + pill('rail', tr('汐風線'))
}
export function cargoLayer(b, c, s, q) {
  const f = q?.report || s
  // Show the railway to the freight terminal even with an empty first load.
  for (const t of f.tracks) {
    const loading = t.freight > 0,
      w = loading ? 8 : 3
    b.floor(
      (t.a.x + t.b.x) * L * 0.5,
      t.dx ? 12.2 : 19.2,
      (t.a.z + t.b.z) * L * 0.5,
      t.dx ? t.len * L : w,
      t.dx ? w : t.len * L,
      loading ? 0xfac961 : 0x67a8c5
    )
  }
  for (const d of f.cargo.depots) {
    b.floor(d.point.x * L, 19.342, d.point.z * L, 18, 18, 0x85ead2)
    b.floor(d.point.x * L, 19.35, d.point.z * L, 10, 10, 0x195867)
  }
  if (q?.roads)
    for (const v of q.roads) {
      const [x, z] = v.split(',').map(Number)
      b.floor(x * L, 1, z * L, 18, 21, 0x89d1f2)
    }
  for (const [w, col] of [
    [22, 0xffed92],
    [15, 0x174452],
    [9, 0xffbb43]
  ])
    b.floor(port.x * L, 20.3 - w * 0.003, port.z * L, w, w, col)
  if (q?.at) b.floor(q.at.x * L, 20, q.at.z * L, 22, 22, 0xe77564)
}
export function cargoXR(c, s, folder, { text, btn, doPort, back }) {
  const { q, choice, year } = folder,
    f = q.report?.cargo
  const pale = '#b0cddd',
    warn = '#ffdf9f',
    mint = '#88efd0'
  text(36, 285, title() + '　' + portName() + '　46−34', 39, warn, 706)
  text(
    764,
    284,
    q.initial || q.repair
      ? tr('工事費の合計') + ' ' + (q.next ? cash(q.spend) : '—')
      : tr('累計出荷') + ' ' + c.freight.shipped + ' / ' + targetUnits,
    36,
    mint,
    469
  )
  text(36, 336, cargoHint(q), 33)
  if (f) {
    const adjust = (x, k, l, n) => {
      text(x, 404, l + '　' + n, 34, mint, 335)
      btn(x + 350, 352, 100, 78, '−', () => doPort(k + '-less'))
      btn(x + 466, 352, 100, 78, '＋', () => doPort(k + '-more'))
    }
    adjust(35, 'trains', dispatchLabel(), choice.trains)
    adjust(658, 'reserve', holdLabel(), choice.reserve)
    text(
      36,
      475,
      tr('今月の出荷案 / 上限') +
        '　' +
        f.loads +
        ' / ' +
        f.room +
        '　　 ' +
        tr('貨物収支') +
        '　' +
        signed(f.net) +
        '　　 ' +
        tr('市の月間収支') +
        '　' +
        signed(s.netCash) +
        ' → ' +
        signed(q.report.netCash),
      34,
      warn
    )
    if (year) {
      text(
        36,
        526,
        tr('12カ月の見通し') +
          '　' +
          tr('出荷量 / 貨物収支') +
          '　' +
          year.shipments +
          ' / ' +
          signed(year.net) +
          '　' +
          tr('残る資材') +
          ' ' +
          year.stock,
        33
      )
      text(
        36,
        575,
        tr('12カ月後の資金') +
          ' ' +
          cash(year.treasury) +
          '　　 ' +
          tr('現状との差・工事費込み') +
          ' ' +
          signed(year.change),
        33,
        year.change >= 0 ? mint : warn
      )
    } else {
      text(
        36,
        525,
        f.depots.length
          ? route(f.depots[0])
          : tr(
              '旅客と貨物で全10枠。旅客を優先し、貨物1枠で月6単位まで運びます。出荷後に残った資材で建設します。'
            ),
        33,
        pale
      )
      text(
        36,
        575,
        tr('輸出単価') +
          ' ' +
          cash(f.market) +
          '　 ' +
          tr('資材の在庫 / 今月の供給') +
          '　' +
          c.stock +
          ' / +' +
          s.materials +
          '　 ' +
          tr('出荷可能な生産量') +
          ' ' +
          f.output,
        32
      )
    }
    btn(36, 598, 578, 79, tr('工事費を含めて1年後を比較'), () => doPort('compare'))
    if (!q.reason && folder.changed) btn(628, 598, 611, 79, permit(q), () => doPort('confirm'), true)
    else if (f.status === 'network' && !q.initial && !q.repair)
      btn(628, 598, 611, 79, tr('線路の復旧を見積もる'), () => doPort('repair'))
    else
      text(
        650,
        650,
        !readyToLift(c)
          ? tr('累計100単位の出荷でクレーンに乗れます')
          : tr('運行中は月28万と予約1枠ごとに12万、さらに輸送費が必要です。0枠にすると休止できます。'),
        30,
        pale,
        580
      )
  }
  if (q.repair) btn(862, 694, 376, 74, tr('運行計画に戻る'), () => doPort('reset'))
  else if (c.freight) {
    const unlocked = readyToLift(c)
    btn(unlocked ? 764 : 862, 694, unlocked ? 201 : 376, 74, tr('ふ頭を歩く'), () => doPort('visit'))
    if (unlocked)
      btn(
        979,
        694,
        259,
        74,
        tr('クレーンで積み込み') + (c.freight.shifts ? ' ×' + c.freight.shifts : ''),
        () => doPort('game'),
        true
      )
  }
  btn(36, 694, 375, 74, tr('鉄道の混雑'), back)
  btn(426, 694, !q.repair && readyToLift(c) ? 324 : 422, 74, tr('貨物の経路を地図に表示'), () =>
    doPort('map')
  )
}
