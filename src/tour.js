// Optional excursions. Only a chosen trail can earn a stamp. Month zero is a valid date.
import { tr } from './i18n.js'
import { L, key } from './sim.js'

export const stampIds = ['hall', 'park', 'desk', 'bay', 'rail', 'car']
export const rideThreshold = 4
export const driveLength = 60
export const stamped = (c, id) => Number.isInteger(c.stamps?.[id]) && c.stamps[id] >= 0
export const stampCount = (c) => stampIds.filter((id) => stamped(c, id)).length
export function stampTitles() {
  return {
    hall: tr('はじめての登庁'),
    park: tr('木かげの噴水'),
    desk: tr('市長のつくえ'),
    bay: tr('海とヨット'),
    rail: tr('電車の旅'),
    car: tr('街角ドライブ')
  }
}
export function stampHints() {
  return {
    hall: tr('正面のドアから入り、受付まで歩こう。'),
    park: tr('木の間の道を通って、噴水の前へ。'),
    desk: tr('市長室の青いじゅうたんを進み、つくえの手前へ。'),
    bay: tr('観覧車の横を通って、ヨットが見える海のそばへ。'),
    rail: tr('次の駅に着くまで、電車の窓から街を眺めよう。'),
    car: tr('車で合計60 m走ろう。引き返しても大丈夫。')
  }
}
export function stampStatus(c) {
  const n = stampCount(c)
  return n === stampIds.length
    ? tr('全スタンプ達成！ きみは街の案内人')
    : n >= rideThreshold
      ? tr('観覧車に乗れるよ！')
      : tr('あと') + (rideThreshold - n) + tr('個で観覧車に乗れるよ')
}
export function addStamp(c, id) {
  if (!stampIds.includes(id) || stamped(c, id)) return false
  c.stamps ??= {}
  c.stamps[id] = c.m
  return true
}
export function excursion(c, s, hall, id) {
  const X = hall.x * L,
    Z = hall.z * L
  switch (id) {
    case 'hall':
      return { id, start: 'hall', x: X, z: Z + 4.1, r: 1.45 }
    case 'desk':
      return { id, start: 'office', x: X + 0.44, z: Z - 3.31, r: 1.2 }
    case 'bay':
      return { id, start: 'marina', x: 216, z: -20, r: 2.05 }
    case 'park': {
      let lot,
        best = Infinity
      for (const b of Object.values(c.map)) {
        if (b.t !== 'park') continue
        const d = (b.x - hall.x) ** 2 + (b.z - hall.z) ** 2
        if (d < best) {
          best = d
          lot = b
        }
      }
      return lot
        ? { id, start: lot, x: lot.x * L, z: lot.z * L + 4, r: 1.6 }
        : { id, need: tr('上空で公園をひとつ作ろう。') }
    }
    case 'car':
      return { id, distance: 0 }
    case 'rail':
      return s.tracks.length ? { id } : { id, need: tr('つながった直線道路に高架駅を2つ作ろう。') }
    default:
      return null
  }
}
export function goalReached(trail, c, foot, vehicle) {
  if (!trail || trail.need) return false
  if (trail.id === 'rail') return vehicle?.kind === 'rail' && vehicle.arrived
  if (trail.id === 'car') return vehicle?.kind === 'car' && trail.distance >= driveLength
  if (vehicle) return false
  if (trail.id === 'park' && c.map[key(trail.start.x, trail.start.z)]?.t !== 'park') return false
  return Math.hypot(foot.x - trail.x, foot.z - trail.z) <= trail.r
}
