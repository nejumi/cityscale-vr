import { courseIds, firstBlock, morningGoals, portGoals, starterSites } from './assignments.js'
import { create, build, at, assess, tick, land, key, dirs, types } from './sim.js'
import { portQuote, commitPort } from './port-project.js'
import { stampCount } from './tour.js'
import { cash, tr } from './i18n.js'

export const journalTitle = () => tr('市長の手帳')
export const chapterTitle = () => tr('遊び方を選ぶ')
export function chapters() {
  return [
    {
      id: 'block',
      name: tr('はじまり市'),
      title: tr('最初のひと区画'),
      level: tr('入門'),
      icon: 'House',
      intro: tr('市庁舎だけの町に道路を延ばし、最初の家族を迎えよう。'),
      prize: tr('まちびらき記念章')
    },
    {
      id: 'port',
      name: tr('かもめ市'),
      title: tr('港の遠足'),
      level: tr('探検'),
      icon: 'Ship',
      intro: tr('クレーンに乗って、スタンプを4つ集め、住民のお願いをかなえよう。'),
      prize: tr('港の案内人の記念章')
    },
    {
      id: 'rush',
      name: tr('汐風市'),
      title: tr('朝の通勤を救え'),
      level: tr('経営'),
      icon: 'TrainFront',
      intro: tr('中央駅の廃止で、道路は大混雑。3カ月連続で輸送と黒字を両立しよう。'),
      prize: tr('交通局の記念章')
    }
  ]
}
export function startCourse(id) {
  if (!courseIds.includes(id)) return null
  const c = create(id === 'block')
  if (id === 'port') {
    if (!commitPort(c, portQuote(c, assess(c)))) return null
    let s = assess(c)
    while (c.freight.shipped < 100 && c.m < 24) s = tick(c, s)
    if (c.freight.shipped < 100) return null
  }
  if (id === 'rush') {
    build(c, 0, 0, 'del')
    c.freq = 3
  }
  c.name = chapters().find((x) => x.id === id).name
  c.course = { id, start: c.m }
  if (id === 'rush') c.course.streak = 0
  return c
}
// Respect construction elsewhere. The pin suggests the closest connected,
// unoccupied alternative if a player used the intended site for another lot.
function suggest(c, s, index) {
  const [tool, x, z] = starterSites[index]
  let spot
  for (const a of Object.values(c.map)) {
    if (a.t !== 'road' || !s.info[key(a.x, a.z)].ok) continue
    for (const [u, v] of dirs) {
      const X = a.x + u,
        Z = a.z + v
      if (!land(X, Z) || at(c, X, Z)) continue
      const cost = (X - x) ** 2 + (Z - z) ** 2
      if (!spot || cost < spot.cost) spot = { tool, x: X, z: Z, cost }
    }
  }
  return spot
}
const step = (name, ok, tip, go, digit = '', site = null) => ({ name, ok, tip, go, digit, site })
function blockList(c, s) {
  const flags = firstBlock(c, s)
  const info = [
    [tr('道路を1区画延ばす'), tr('市外とつながる灰色の道から、となりの空き地へ。')],
    [tr('電気をつくる'), tr('発電所は道沿いに。けむりが出るので住宅とは離そう。')],
    [tr('水道を通す'), tr('浄水場も道路につなげば、町に水を送れます。')],
    [tr('働く場所をつくる'), tr('工業を選んだ区画には、資材をつくる工場が育ちます。')],
    [tr('家を建てる'), tr('工場から離れた道沿いに住宅を指定しよう。')],
    [tr('公園をつくる'), tr('家の近くに緑があると、暮らしやすくなります。')]
  ]
  const first = flags.indexOf(false)
  const list = info.map(([name, tip], i) => {
    const tool = starterSites[i][0]
    return step(name, flags[i], tip, 'site', cash(types[tool][1]), i === first ? suggest(c, s, i) : null)
  })
  list.push(
    step(
      tr('最初の入居を見届ける'),
      flags[6],
      s.supply < 1
        ? tr('電力と水道の不足を解消してください。')
        : tr('時間を進めよう。工場と家が育ち、早ければ2カ月で入居が始まります。'),
      s.supply < 1 ? 'city' : 'run',
      s.pop + tr('人')
    )
  )
  return list
}
function dayTrip(c) {
  const flags = portGoals(c)
  return [
    step(
      tr('船に箱を3個積む'),
      flags[0],
      tr('同じ形どうしを合わせよう。何度でもやり直せます。'),
      'game',
      (c.freight.shifts || 0) + tr('回')
    ),
    step(
      tr('街のスタンプを4個集める'),
      flags[1],
      tr('好きな4か所でスタンプを集めると、観覧車の切符がもらえます。'),
      'album',
      Math.min(4, stampCount(c)) + ' / 4'
    ),
    step(
      tr('お礼の手紙をもらう'),
      flags[2],
      tr('お願いを1つ選んで施設を建て、家まで知らせに行こう。'),
      'letters',
      (flags[2] ? 1 : 0) + ' / 1'
    )
  ]
}
function rush(c, s) {
  const flags = morningGoals(c, s)
  const hub = at(c, 0, 0)
  const missing = !hub?.station
  const station = missing && (!hub || hub.t === 'road') ? { x: 0, z: 0, tool: hub ? 'rail' : 'road' } : null
  const low = flags[0] && flags[1] && flags[2] && flags[3]
  return [
    step(
      tr('人口1,000人以上'),
      flags[0],
      tr('電力と水道を確認し、住宅と仕事を確保しよう。'),
      'city',
      s.pop + tr('人')
    ),
    step(
      tr('鉄道で270人以上が通勤'),
      flags[1],
      station
        ? tr('中央の40−26に高架駅を戻すと、西と海辺の通勤客を拾えます。')
        : tr('運賃と旅客列車の本数を見直そう。毎時7本を目安に。'),
      station ? 'site' : 'rail',
      s.riders + tr('人'),
      station
    ),
    step(
      tr('渋滞の損失を15分以内に'),
      flags[2],
      tr('全市の合計です。列車の増便や、混んでいる道路の改良を試そう。'),
      'traffic',
      s.delayMinutes + tr('分')
    ),
    step(
      tr('月間黒字・資金は0以上'),
      flags[3],
      tr('税率と運賃を調整し、過剰な運行費に注意しよう。'),
      'budget',
      cash(s.netCash, true)
    ),
    step(
      tr('全条件を3カ月続ける'),
      c.course.streak === 3,
      low
        ? tr('時間を進めて月末の成績を確認。1カ月でも条件を外すと数え直します。')
        : tr('上の4条件を満たすと、月末に連続記録が伸びます。'),
      'run',
      c.course.streak + ' / 3'
    )
  ]
}
export function journal(c, s) {
  if (!c.course) return null
  const { id, start, won } = c.course
  const entries = id === 'block' ? blockList(c, s) : id === 'port' ? dayTrip(c) : rush(c, s)
  const meta = chapters().find((q) => q.id === id)
  const complete = won !== undefined
  const done = complete ? entries.length : entries.filter((x) => x.ok).length
  const next = complete
    ? null
    : entries.find((e) => !e.ok) || step(tr('月末に確認'), false, tr('時間を進めて月末を迎えよう。'), 'run')
  return { ...meta, entries, next, done, complete, months: (won ?? c.m) - start }
}
