// Text is shared by the desktop and XR desks. No player text is written into the letters.
import { tr, lang, cash } from './i18n.js'
import { types, now } from './sim.js'
import { lotNumber, codeFor, offers, project } from './letters.js'
import { icon } from './icons.js'
export function stationery(type) {
  switch (type) {
    case 'park':
      return {
        sender: tr('絵かきのハル'),
        subject: tr('木かげで絵を描きたい'),
        body: tr('おうちのそばに公園があれば、友だちと木や花の絵を描けるのにな。'),
        thanks: tr('木かげで友だちと絵を描いたよ。市長さんにも見せたいな！'),
        ic: 'Trees',
        color: '#2b755b'
      }
    case 'school':
      return {
        sender: tr('小学生のソラ'),
        subject: tr('近くの学校に通いたい'),
        body: tr('学校が遠くて、朝はいつも大いそぎ。歩いて通える学校がほしいです。'),
        thanks: tr('通学の道で友だちができました。きょうから一緒に登校します！'),
        ic: 'School',
        color: '#96601d'
      }
    case 'hospital':
      return {
        sender: tr('花屋のカナ'),
        subject: tr('近所に病院がほしい'),
        body: tr('祖父は遠くまで通うのが大変です。このあたりにも病院を建てられますか？'),
        thanks: tr('祖父の通院が楽になりました。帰りにお店に寄ってくれるんですよ。'),
        ic: 'Hospital',
        color: '#a34249'
      }
    case 'bus':
      return {
        sender: tr('パン職人のレン'),
        subject: tr('バスでお店に行きたい'),
        body: tr('朝の仕込みに間に合うように、家の近くにもバス停があるとうれしいな。'),
        thanks: tr('始発のバスでお店に着きました。もうすぐパンが焼き上がります！'),
        ic: 'BusFront',
        color: '#504b91'
      }
  }
}
export const ratio = (n) => Math.round(n * 100) + '%'
export const fee = (type) =>
  tr('建設費 ') +
  cash(types[type][1]) +
  tr('　毎月 ') +
  cash(types[type][2]) +
  (type === 'bus' ? tr(' ＋ 運行費') : '')
export const address = (b) => tr('地区 ') + lotNumber(b)
export const impact = (site) =>
  lang === 'ja' ? site.people + '人が利用しやすくなる' : 'Improves access for ' + site.people + ' people'
export const progressLine = (p) =>
  tr('自宅からの利用しやすさ ') + ratio(p.request.before) + ' → ' + ratio(p.current) + tr('　目標55%')
export function advice(p) {
  if (!p.valid) return tr('この住宅に住民がいません。道路や供給を見直すか、手紙を戻せます。')
  if (p.ready) return tr('目標に届いたよ！ おうちへ知らせに行こう。')
  if (p.needPair) return tr('バス停は道路につながったものが2つ必要です。')
  if (!p.sites.length) return tr('近くに道路と空き地を用意してください。')
  return tr('ピンクが手紙の家、緑が候補地。金色はおすすめです。')
}
export const emptyMail = (c) =>
  !Object.values(c.map).some((b) => b.t === 'r' && b.n > 0)
    ? tr('まず住宅に住民を迎えよう。道路と電気・水・職場を忘れずに。')
    : tr('今は新しいお願いがありません。街が変わったらまた見てみよう。')
export function mailbox(c, s, pill, meter) {
  const active = project(c, s)
  const recent = (c.letters || []).slice(-6).reverse()
  function paper(b, body, act = '') {
    const note = stationery(b.type)
    return (
      '<div class="paper" style="--stamp:' +
      note.color +
      '"><div class="sender"><span>' +
      icon(note.ic, 20) +
      '</span>' +
      note.sender +
      '　·　' +
      address(b) +
      '</div><b>' +
      note.subject +
      '</b><div>' +
      body +
      '</div>' +
      act +
      '</div>'
    )
  }
  let html = ''
  if (!active) {
    const list = offers(c, s)
    html =
      '<p>' +
      (list.length ? tr('ひとつ選ぶと地図で候補地を見られます。建設は自分で決められます。') : emptyMail(c)) +
      '</p>'
    for (const b of list)
      html += paper(
        b,
        stationery(b.type).body,
        '<small>' +
          fee(b.type) +
          '</small><button data-do="accept-' +
          codeFor(b) +
          '">' +
          tr('引き受ける') +
          '　' +
          types[b.type][0] +
          '</button>'
      )
  } else {
    const p = active,
      b = p.request
    html += paper(b, stationery(b.type).body)
    html += '<p>' + progressLine(p) + '</p>' + meter(p.current) + '<p>' + advice(p) + '</p>'
    if (p.ready) html += pill('deliver', icon('Footprints') + tr('お知らせに行く'))
    else if (p.valid) {
      html += pill('sites', icon('MapPinned') + tr('地図で建設場所を選ぶ'))
      html += '<p>' + types[b.type][0] + '　' + fee(b.type) + '</p>'
      if (!p.needPair)
        for (const [i, v] of p.sites.slice(0, 3).entries()) {
          html +=
            '<button class="proposal" data-do="preview-' +
            v.x +
            ',' +
            v.z +
            '"><b>' +
            (i === 0 ? '★ ' : '') +
            address(v) +
            '　→ ' +
            ratio(v.access) +
            '</b><small>' +
            impact(v) +
            '</small><span>' +
            tr('候補地を見る') +
            '</span></button>'
        }
    }
    html += pill('revoke', tr('手紙を戻す'))
  }
  if (recent.length) {
    html += '<h3>' + tr('お礼の手紙') + '　' + c.letters.length + '</h3>'
    for (const b of recent)
      html += paper(
        b,
        stationery(b.type).thanks,
        '<small>' + now(b.done) + '　' + ratio(b.before) + ' → ' + ratio(b.after) + '</small>'
      )
  }
  return html
}
