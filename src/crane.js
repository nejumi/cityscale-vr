// The crane is a training shift. Once unlocked it has no effect on the
// city's stocks or its clock. A box is either on shore, suspended, or stowed.
import { targetUnits } from './freight.js'
import { tr } from './i18n.js'
export const readyToLift = (c) => c.freight?.shipped >= targetUnits
export const apronSlots = [199.5, 204, 208.5],
  shipSlots = [225.5, 230, 234.5]
export const cargoColors = [0xe34637, 0x196bc7, 0xe6ac1f]
export const high = 19.5
const layouts = [
  [2, 0, 1],
  [1, 2, 0],
  [0, 2, 1],
  [2, 1, 0],
  [1, 0, 2],
  [0, 1, 2]
]
export function craneShift(round = 0) {
  return {
    kind: 'crane',
    index: -5,
    x: 216,
    y: 21.82,
    z: 250.74,
    yaw: 0,
    round,
    layout: layouts[round % layouts.length],
    cursor: 1,
    hoist: apronSlots[1],
    height: high,
    carried: -1,
    done: 0,
    stacked: [false, false, false],
    phase: 'select',
    request: false,
    hint: '',
    leg: null
  }
}
export const deck = (v) => v.carried !== -1
export const craneSlot = (v) => (deck(v) ? shipSlots : apronSlots)[v.cursor]
export function craneAction(v, act) {
  if (v.phase === 'complete') {
    if (act === 'hook') Object.assign(v, craneShift(v.round + 1))
    return
  }
  if (v.phase !== 'select') return
  v.hint = ''
  if (act === 'left' || act === 'right') {
    v.cursor = (v.cursor + (act === 'left' ? 2 : 1)) % 3
    v.request = false
    v.leg = null
  } else if (act === 'hook') {
    if (!deck(v) && v.stacked[v.cursor]) v.hint = 'empty'
    else if (deck(v) && v.layout[v.cursor] !== v.carried) v.hint = 'match'
    else v.request = true
  }
}
const yard = 0.064,
  deckLevel = 5.085,
  boxHeight = 2.57
// S-curve travel with zero velocity at the ends. At all crossings
// the load clears the upper portal beam.
export function craneStep(v, dt) {
  if (v.phase === 'complete') return
  const travel = v.phase === 'select',
    lifting = v.phase === 'up'
  const prop = travel ? 'hoist' : 'height'
  const end = travel ? craneSlot(v) : lifting ? high : deck(v) ? deckLevel : yard + boxHeight
  const distance = Math.abs(v[prop] - end)
  if (distance > 0.0001) {
    if (!v.leg) v.leg = { start: v[prop], duration: travel ? 0.26 + distance * 0.069 : 1.25, t: 0 }
    const m = v.leg
    m.t = Math.min(1, m.t + dt / m.duration)
    v[prop] = m.start + (end - m.start) * m.t * m.t * (3 - 2 * m.t)
    if (m.t < 1) return
    v.leg = null
  }
  v.leg = null
  v[prop] = end
  if (travel) {
    if (v.request) {
      v.phase = 'down'
      v.request = false
    }
    return
  }
  if (!lifting) {
    if (deck(v)) {
      v.height += boxHeight
      v.stacked[v.carried] = true
      v.carried = -1
      v.done++
      if (v.done === 3) {
        v.phase = 'complete'
        return 'complete'
      }
    } else {
      v.carried = v.cursor
      v.height -= boxHeight
    }
    v.phase = 'up'
    return 'locked'
  }
  v.phase = 'select'
  v.cursor = deck(v) ? 1 : v.stacked.indexOf(false)
  return 'across'
}
export function craneTask(v) {
  if (v.phase === 'complete') return tr('全て積み込み完了！　もう一度遊ぼう')
  if (v.hint === 'empty') return tr('箱がある場所を選ぼう')
  if (v.hint === 'match') return tr('同じ形の場所へ移動しよう')
  const shape = [tr('丸'), tr('三角'), tr('十字')]
  if (deck(v)) return tr('船の同じ印に置こう　') + shape[v.carried]
  return tr('岸の箱をつかもう')
}
export function craneControl(v, xr) {
  if (v.phase === 'complete')
    return xr ? tr('右トリガー　もう一度　A　降りる') : tr('Space　もう一度　F　降りる')
  return xr
    ? tr('左スティックで左右に移動　右トリガーで決定　A で降りる')
    : tr('← → で移動　Space で決定　F で降りる')
}
export const craneCaption = (v, xr) => v.done + '/3　' + craneTask(v) + '　　' + craneControl(v, xr)
