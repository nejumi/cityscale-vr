import { tr } from './i18n.js'
import { now } from './sim.js'
import { stampIds, stampCount, stampTitles, stampHints, stampStatus, stamped, rideThreshold } from './tour.js'
import { stampUrl } from './stamp-art.js'

export function album(c, trail) {
  const titles = stampTitles(),
    hints = stampHints()
  const count = stampCount(c)
  const list = stampIds
    .map((id) => {
      const done = stamped(c, id),
        selected = trail?.id === id
      return (
        '<button class="seal ' +
        (done ? 'inked ' : '') +
        (selected ? 'chosen' : '') +
        '" data-do="tour-' +
        id +
        '"><img alt="" src="' +
        stampUrl(id) +
        '"><span><b>' +
        titles[id] +
        '</b><small>' +
        (done ? now(c.stamps[id]) : hints[id]) +
        '</small></span></button>'
      )
    })
    .join('')
  const summary =
    '<div class="ticket ' +
    (count === 6 ? 'gold' : '') +
    '"><div>Cityscale VR &nbsp; / &nbsp; ' +
    c.name +
    '</div><strong>' +
    stampStatus(c) +
    '</strong><b>' +
    count +
    ' / 6</b></div>'
  const ride =
    count >= rideThreshold
      ? '<button class="wide boarding" data-do="wheel">' + tr('海辺の観覧車に乗る') + '</button>'
      : ''
  return (
    summary +
    ride +
    (count === 6
      ? '<button class="wide boarding" data-do="cruise">' + tr('港をめぐる遊覧船に乗る') + '</button>'
      : count >= rideThreshold
        ? '<p>' + tr('6個で遊覧船に乗れるよ！') + '</p>'
        : '') +
    '<p>' +
    tr('絵を選んで出発！ 目印に近づくとスタンプが押されるよ。') +
    '</p><div class="seals">' +
    list +
    '</div>' +
    (trail ? '<button class="wide" data-do="tour-stop">' + tr('案内をやめる') + '</button>' : '') +
    '<p>' +
    tr('何度でも遊べます。集めたスタンプは街といっしょに保存されます。') +
    '</p>'
  )
}
