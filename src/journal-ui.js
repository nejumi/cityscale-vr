import { tr } from './i18n.js'
import { icon } from './icons.js'
import { now, types } from './sim.js'
import { chapters, journal, chapterTitle } from './courses.js'
import { poster, posterUrl } from './course-art.js'

export const missionName = (c) => (c.course ? tr('市長の手帳') : chapterTitle())
export const intro = () => tr('好きなコースで新しい街を始めます。確定するまで今の街は変わりません。')
export const caption = (card) => card.title + '　' + card.level
const afterAward = (q) =>
  q.id === 'block'
    ? tr('おめでとう！ 次は道路沿いに住宅と職場を増やし、月間の黒字を目指そう。')
    : tr('おめでとう！ この街で引き続き自由に遊べます。')
function nextAction(o) {
  const { go, site } = o
  if (go === 'site' && site)
    return types[site.tool][0] + '　' + (site.x + 40) + '−' + (site.z + 26) + '　' + tr('地図で見る')
  if (go === 'rail') return tr('鉄道の混雑')
  if (go === 'traffic') return tr('道路と渋滞')
  if (go === 'game') return tr('クレーンで積み込み')
  if (go === 'album') return tr('スタンプ旅')
  if (go === 'letters') return tr('街の手紙')
  if (go === 'run') return tr('1カ月進める')
  return tr('市政・予算')
}
const wrap = (q) =>
  '<div class="lessonCover"><img alt="" src="' +
  posterUrl(q.id) +
  '"><strong>' +
  icon(q.icon, 20) +
  q.title +
  '</strong><small>' +
  q.level +
  '</small></div>'
export function shelfHTML(c, pill) {
  let html = '<p>' + intro() + '</p>'
  if (c.course) html += pill('diary', icon('Flag') + tr('進行中のコースへ'))
  for (const q of chapters())
    html +=
      '<button class="scenario" data-do="start-' +
      q.id +
      '">' +
      wrap(q) +
      '<span>' +
      q.intro +
      '</span></button>'
  return html + pill('save', icon('Save') + tr('セーブ・新規開発'))
}
export function courseHTML(c, s, { pill, meter }) {
  if (!c.course) return shelfHTML(c, pill)
  const q = journal(c, s),
    n = q.next
  let h = wrap(q)
  if (q.complete) {
    h +=
      '<div class="certificate">' +
      icon('Stamp', 33) +
      '<small>' +
      tr('コース達成') +
      '　' +
      now(c.course.won) +
      '</small><strong>' +
      q.prize +
      '</strong><span>' +
      c.name +
      '　' +
      tr('市長殿') +
      '</span></div><p>' +
      afterAward(q) +
      '</p>'
  } else {
    h +=
      '<div class="nextStep"><small>' +
      tr('次の一歩') +
      '　' +
      q.done +
      ' / ' +
      q.entries.length +
      '</small>' +
      meter(q.done / q.entries.length) +
      '<strong>' +
      n.name +
      '</strong><p>' +
      n.tip +
      '</p>' +
      pill('diary-next', icon(n.site ? 'MapPinned' : n.go === 'run' ? 'Play' : 'Flag') + nextAction(n)) +
      '</div>'
  }
  h += '<div class="diaryRows">'
  for (const [i, e] of q.entries.entries()) {
    const ok = e.ok || q.complete
    h +=
      '<div class="' +
      (ok ? 'earned' : n === e ? 'current' : '') +
      '"><i>' +
      (ok ? '✓' : i + 1) +
      '</i><span>' +
      e.name +
      '</span><b>' +
      (q.complete ? '' : e.digit) +
      '</b></div>'
  }
  h += '</div>'
  if (q.complete) h += pill('seat', icon('Landmark') + tr('市長席で記念章を見る'))
  if (q.id === 'rush' && !q.complete)
    h += '<p>' + tr('現在の成績です。月末の判定で連続記録が伸びます。') + '</p>'
  return h + pill('courses', icon('Map') + chapterTitle())
}

export function shelfVR({ g, text, btn, select, back }, current) {
  text(36, 279, intro(), 31, '#afe8db')
  for (const [i, e] of chapters().entries()) {
    const y = 305 + i * 138
    g.drawImage(poster(e.id), 36, y, 307, 113)
    text(370, y + 43, caption(e), 37, '#e8f4fb', 603)
    text(370, y + 95, e.intro, 31, '#bfdbe4', 610)
    btn(1007, y + 7, 229, 99, tr('詳しく見る'), () => select(e.id), true)
  }
  btn(36, 727, 1201, 56, current ? tr('進行中のコースへ') : tr('開発に戻る'), back)
}
export function journalVR(c, s, { g, text, btn, next, browse, close }) {
  const q = journal(c, s),
    n = q.next
  if (!q) return
  g.drawImage(poster(q.id), 38, 247, 376, 136)
  text(440, 289, q.title + '　' + q.done + ' / ' + q.entries.length, 40, '#99f5d7', 780)
  text(440, 342, q.complete ? q.prize : n.name, 37, '#ffdb93', 780)
  text(38, 424, q.complete ? afterAward(q) : n.tip, 33)
  for (const [i, e] of q.entries.entries()) {
    const x = 36 + (i % 2) * 608,
      y = 482 + Math.floor(i / 2) * 49
    const ok = e.ok || q.complete
    text(x, y, (ok ? '✓ ' : i + 1 + '  ') + e.name, 31, ok ? '#8ae8c3' : n === e ? '#ffe1aa' : '#d6e3ee', 436)
    text(x + 442, y, q.complete ? '' : e.digit, 30, '#c0d0da', 134)
  }
  btn(36, 686, 626, 84, n ? nextAction(n) : tr('市長席で記念章を見る'), n ? next : close, true)
  btn(678, 686, 553, 84, chapterTitle(), browse)
}
