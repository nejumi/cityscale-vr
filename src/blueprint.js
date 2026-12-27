// One preview draw call while surveying. No simulated tile is changed here.
import * as T from 'three'
import { L, area, types } from './sim.js'
import { tr, cash } from './i18n.js'

export function draftMap(world) {
  let view
  const transform = new T.Matrix4(),
    color = new T.Color()
  return (plan) => {
    if (!plan) {
      if (view) view.visible = false
      return
    }
    if (!view) {
      const mat = new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.83,
        depthTest: false,
        depthWrite: false
      })
      view = new T.InstancedMesh(
        new T.PlaneGeometry(L - 0.92, L - 0.92).rotateX(-Math.PI / 2),
        mat,
        area + 64
      )
      view.frustumCulled = false
      view.renderOrder = 61
      world.add(view)
    }
    let k = 0
    function mark(p, col) {
      transform.makeTranslation(p.x * L, 0.32, p.z * L)
      view.setMatrixAt(k, transform)
      view.setColorAt(k++, color.set(col))
    }
    for (const l of plan.lots) mark(l, !l.ok ? '#ffad44' : l.t === 'road' ? '#f6ffff' : types[l.t][3])
    for (const l of plan.obstacles) mark(l, '#ff5345')
    view.count = k
    view.visible = k > 0
    if (k) {
      for (const a of [view.instanceColor, view.instanceMatrix]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, a.itemSize * k)
        a.needsUpdate = true
      }
    }
  }
}
export function options(plan) {
  const { t, w, h } = plan
  if (t === 'road')
    return w > 1 && h > 1
      ? [
          ['auto', tr('おまかせ')],
          ['x', tr('東西から')],
          ['z', tr('南北から')]
        ]
      : []
  return [
    ['auto', tr('道路おまかせ')],
    ['none', tr('道路なし')],
    ['x', tr('東西道路')],
    ['z', tr('南北道路')]
  ]
}
export function quoteLines(plan) {
  const { t, w, h, roads, zones, isolated, materials, seats, expense, cost, skipped, obstacles, balance } =
    plan
  const road = t === 'road'
  const title = road ? tr('道路の延長') : types[t][0] + '　' + w + ' × ' + h
  const price = cash(cost)
  const lots =
    (road ? '' : types[t][0] + ' ' + zones + '  ·  ') + tr('道路') + ' ' + roads + '  ·  ' + roads * L + ' m'
  const accounts =
    tr('工事後の残高 ') + cash(balance) + '   ·   ' + tr('維持費 ') + cash(expense) + tr(' / 月')
  const residents = road
    ? ''
    : (t === 'r' ? tr('初期定員 ') : tr('初期雇用枠 ')) + seats + '  ·  ' + tr('必要資材 ') + materials
  const note = obstacles.length
    ? tr('赤い区画を通れません。別の経路を選びましょう。')
    : !plan.lots.length || (!road && !zones)
      ? tr('指定できる空き地がありません')
      : balance < 0
        ? tr('資金不足　あと ') + cash(-balance)
        : isolated
          ? tr('橙は未接続　') + isolated + tr('区画。開発には市外道路への接続が必要です。')
          : skipped
            ? tr('既存の建物や市域外を除きました。全区画が道路に接続。')
            : tr('全区画が市外道路につながります')
  return { title, price, lots, accounts, residents, note }
}
export function bidHTML(plan, locked) {
  const { title, price, lots, accounts, residents, note } = quoteLines(plan)
  const lead = '<header><b>' + title + '</b><span>' + lots + '</span><strong>' + price + '</strong></header>'
  if (!locked) return lead
  let change = options(plan)
    .map(
      ([mode, name]) =>
        '<button data-do="bid-' +
        mode +
        '" class="' +
        (plan.mode === mode ? 'sel' : '') +
        '">' +
        name +
        '</button>'
    )
    .join('')
  return (
    lead +
    (change ? '<div class="layouts">' + change + '</div>' : '') +
    '<div>' +
    accounts +
    '</div>' +
    (residents ? '<div>' + residents + '</div>' : '') +
    '<p class="' +
    (!plan.valid ? 'minus' : plan.isolated ? 'amber' : 'plus') +
    '">' +
    note +
    '</p>' +
    '<footer><span>' +
    tr('計画中は時間停止') +
    '</span><button data-do="bid-cancel">' +
    tr('キャンセル') +
    '</button><button data-do="bid-apply" class="sel" ' +
    (!plan.valid ? 'disabled' : '') +
    '>' +
    tr('まとめて着工') +
    '</button></footer>'
  )
}
