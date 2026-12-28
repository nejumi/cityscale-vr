import { footOffset, comfort, comfortPanel, walking, rideMotion } from './comfort.js'
import { cardTitle, cardXR, selectCard } from './postcards.js'
import { journalVR, shelfVR, missionName } from './journal-ui.js'
import { startCourse, chapters } from './courses.js'
import { poster } from './course-art.js'
import { gridVR, gridTitle } from './grid-board.js'
import { serviceVR, serviceTitle } from './service-board.js'
import { festivalVR, festivalTitle } from './fest-ui.js'
import { readyToLift } from './crane.js'
import { cargoXR, title as portTitle } from './port-display.js'
import { drives, routeTitle } from './guidance.js'
import { roadPage } from './roadworks.js'
import { percent, roadLabel, roadName, roadHint, delayLabel, spillLine, roadRows } from './street-desk.js'
import { busTitle, busHint } from './bus-display.js'
import { options, quoteLines } from './blueprint.js'
import { plannable } from './planning.js'
import { busyFirst, sectionTint } from './transit.js'
import { project, offers, codeFor } from './letters.js'
import { stationery, address, fee, impact, ratio, progressLine, advice, emptyMail } from './mailbox.js'
import { stampIds, stampCount, stamped, stampHints, stampTitles, stampStatus, rideThreshold } from './tour.js'
import { stampArt } from './stamp-art.js'
import { tr, lang, cash, otherLanguage, yen } from './i18n.js'
import { tripChoices, connections, station } from './vehicles.js'
import * as T from 'three'
import { types, tools, now, limit, land, L, key, forecast, district } from './sim.js'
const V = T.Vector3,
  P = Math.PI
export function xrControls(app) {
  const { scene, renderer, world, rig, camera, state } = app
  const fx = comfort(scene)
  let returnPage = 0,
    guardPedals = false,
    recover = false
  let newStory
  let slots = [],
    choice = null
  let offerId = null,
    roadOffset = 0,
    roadFilter = false
  let active = false,
    scale = 0.0054,
    angle = -0.36,
    first = false,
    focus = new V(0, 0, 0),
    lastTurn = false,
    old = {},
    msg = '',
    until = 0,
    layout = [],
    page = 0,
    target = null,
    anchor = 1.5,
    spin = 0,
    recenter = false,
    next = 0,
    show = true
  let multi = false,
    startLot = null
  function clearSelection() {
    multi = false
    startLot = null
    app.cancelBid()
    if (page === 13) page = 0
  }
  function armSelection() {
    clearSelection()
    multi = true
    until = 0
    page = 0
    show = false
    refresh()
  }
  function commitSelection() {
    if (!app.bid()?.valid) return
    multi = false
    startLot = null
    page = 0
    app.handleBid('apply')
    refresh()
  }
  let draft,
    base,
    projection,
    prior,
    departure = null,
    offsetStop = 0,
    offsetLine = 0,
    seatOrigin = null
  const can = document.createElement('canvas')
  can.width = 1280
  can.height = 850
  const g = can.getContext('2d'),
    tex = new T.CanvasTexture(can)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const panel = new T.Mesh(
    new T.PlaneGeometry(0.98, 0.651),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  )
  panel.renderOrder = 105
  panel.visible = false
  rig.add(panel)
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.002, 0.002, 1, 6),
    new T.MeshBasicMaterial({ color: 0x64ffe1, depthTest: false, transparent: true, opacity: 0.76 })
  )
  beam.geometry.rotateX(P / 2)
  beam.geometry.translate(0, 0, -0.5)
  beam.renderOrder = 100
  const dot = new T.Mesh(
    new T.SphereGeometry(0.009, 10, 8),
    new T.MeshBasicMaterial({ color: 0x89ffe1, depthTest: false, transparent: true })
  )
  dot.renderOrder = 108
  beam.visible = dot.visible = false
  scene.add(beam, dot)
  const ctrls = []
  for (let i = 0; i < 2; i++) {
    const obj = renderer.xr.getController(i)
    obj.addEventListener('connected', (e) => (obj.userData.hand = e.data.handedness))
    obj.addEventListener('disconnected', () => (obj.userData.hand = ''))
    obj.addEventListener('selectstart', () => {
      if (active && obj === primary()) trigger()
    })
    ctrls.push(obj)
    rig.add(obj)
  }
  const primary = () =>
    ctrls.find((c) => c.visible && c.userData.hand === 'right') || ctrls.find((c) => c.visible)
  let receipt,
    receiptEnd = 0
  function stamp(id, label, subtitle, duration = 3800) {
    if (!active) return
    if (!receipt) {
      const canvas = document.createElement('canvas')
      canvas.width = 768
      canvas.height = 176
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      receipt = new T.Mesh(
        new T.PlaneGeometry(0.6, 0.1375),
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          depthTest: false,
          depthWrite: false
        })
      )
      receipt.renderOrder = 107
      rig.add(receipt)
    }
    const g = receipt.material.map.image.getContext('2d')
    g.fillStyle = '#fff5da'
    g.beginPath()
    g.roundRect(0, 0, 768, 176, 32)
    g.fill()
    g.drawImage(stampArt(id), 14, 12, 152, 152)
    g.fillStyle = '#153750'
    g.font = 'bold 39px Arial, JP, sans-serif'
    g.fillText(label, 189, 75, 550)
    g.fillStyle = '#126557'
    g.font = '32px Arial,JP,sans-serif'
    g.fillText(subtitle || stampStatus(state().c) + '   ' + stampCount(state().c) + '/6', 189, 133, 551)
    receipt.material.map.needsUpdate = true
    const cam = renderer.xr.getCamera()
    receipt.position.set(0, -0.34, -1.31).applyQuaternion(cam.quaternion).add(cam.position)
    receipt.quaternion.copy(cam.quaternion)
    receipt.visible = true
    receiptEnd = performance.now() + duration
    refresh()
  }
  function message(m) {
    msg = m
    until = performance.now() + 3200
    if (!show && app.vehicle()) return
    if (!show) {
      show = true
      first = true
    }
    refresh()
  }
  function locate() {
    const cam = renderer.xr.getCamera()
    const a = new V()
    a.copy(cam.position)
    let forward = new V()
    forward.set(0, 0, -1).applyQuaternion(cam.quaternion)
    const yaw = Math.atan2(-forward.x, -forward.z) + (state().walk ? 0 : 0.31)
    panel.rotation.set(-0.065, yaw, 0, 'YXZ')
    panel.position
      .copy(a)
      .add(new V(-Math.sin(yaw) * 1.19, state().walk ? -0.05 : 0.065, -Math.cos(yaw) * 1.19))
  }
  function finish(approve = false) {
    if (!draft) return
    if (approve) {
      let c = state().c
      c.tax = draft.tax
      c.freq = draft.freq
      c.busFreq = draft.busFreq
      c.fare = draft.fare
    }
    draft = null
    page = 1
    if (approve) app.bindPlan()
    app.pause(prior)
  }
  function propose() {
    if (draft) return
    const { c, speed } = state()
    prior = speed
    draft = { tax: c.tax.slice(), fare: c.fare, freq: c.freq, busFreq: c.busFreq }
    page = 3
    base = projection = forecast(c)
    app.pause(0)
    refresh()
  }
  function amend(i, d) {
    if (i < 3) draft.tax[i] = limit(draft.tax[i] + d, 5, 18)
    else if (i === 3) draft.fare = limit(draft.fare + 20 * d, 80, 400)
    else if (i === 5) draft.busFreq = limit(draft.busFreq + d, 1, 8)
    else draft.freq = limit(draft.freq + d, 1, 10)
    projection = forecast(state().c, draft)
    refresh()
  }
  function refresh() {
    if (!active) return
    const { walk, s, c, speed, tool, place } = state()
    let money = (n) => cash(n, true),
      amount = (n) => (lang === 'ja' ? n : cash(n))
    g.fillStyle = '#0e202e'
    g.fillRect(0, 0, 1280, 850)
    function text(x, y, t, size = 32, color = '#e7f3fa', max = 1190) {
      g.textAlign = 'left'
      g.fillStyle = color
      g.font = size + 'px ' + (lang === 'en' ? 'Arial, JP, sans-serif' : 'JP, sans-serif')
      g.fillText(t, x, y, max)
    }
    layout = []
    function btn(x, y, w, h, label, fn, on = false, col = '#f2fafc') {
      g.fillStyle = on ? '#267e71' : '#243f53'
      g.beginPath()
      g.roundRect(x, y, w, h, 12)
      g.fill()
      g.textAlign = 'center'
      g.fillStyle = col
      g.font = lang === 'en' ? '32px Arial,JP,sans-serif' : '34px JP,sans-serif'
      g.fillText(label, x + w / 2, y + h / 2 + 12, w - 18)
      layout.push({ x, y, w, h, fn })
    }
    if (!draft && !multi)
      btn(
        820,
        18,
        224,
        66,
        tr('快適設定'),
        () => {
          if (page === 26) page = returnPage
          else {
            returnPage = page
            page = 26
          }
          refresh()
        },
        page === 26
      )
    btn(1056, 18, 190, 66, otherLanguage(), () => {
      until = 0
      app.switchLanguage()
    })
    text(35, 64, c.name, 48, '#6ff5d6', 174)
    text(
      226,
      60,
      now(c.m) +
        tr('　人口 ') +
        s.pop +
        tr('人　資金 ') +
        amount(c.money) +
        tr('万　収支 ') +
        money(s.netCash),
      32,
      '#f2f6fc',
      draft || multi ? 800 : 570
    )
    text(
      36,
      119,
      tr('満足度 ') +
        s.happiness +
        tr('%　電力 ') +
        s.electric +
        '/' +
        s.power +
        tr('　水道 ') +
        s.aqua +
        '/' +
        s.water +
        tr('　資材 ') +
        c.stock +
        '　' +
        (speed ? speed + tr('倍速') : tr('停止中')),
      30,
      '#bcdae2'
    )
    ;[tr('開発'), tr('市政・鉄道'), tr('視察'), tr('閉じる (X)')].forEach((a, i) =>
      btn(
        32 + 307 * i,
        150,
        294,
        78,
        a,
        () => {
          if (draft) finish()
          if (i !== 3 && multi) clearSelection()
          if (i === 3) show = false
          else page = i
          refresh()
        },
        page === i
      )
    )
    if (page === 0) {
      tools.forEach((t, i) => {
        let [name, cost, , col] = types[t]
        btn(
          30 + (i % 5) * 246,
          249 + Math.floor(i / 5) * 98,
          234,
          87,
          name + (cost ? ' ' + amount(cost) : ''),
          () => {
            if (walk) app.leave()
            clearSelection()
            app.pick(t)
            page = 0
            refresh()
          },
          tool === t,
          col
        )
      })
      btn(1014, 445, 234, 87, tr('取り消す'), () => {
        if (multi) {
          clearSelection()
          refresh()
        } else app.rollback()
      })
      text(
        42,
        594,
        multi
          ? startLot
            ? tr('もう一つの角を選んでください')
            : tr('最初の角を選んでください')
          : types[tool][4],
        34,
        '#aff1e4',
        plannable(tool) ? 831 : 1190
      )
      if (plannable(tool))
        btn(
          897,
          548,
          350,
          74,
          multi ? tr('範囲指定をやめる') : tr('まとめて指定'),
          () => {
            if (multi) {
              clearSelection()
              refresh()
            } else armSelection()
          },
          true
        )
      text(
        42,
        657,
        multi
          ? tr('右トリガーで始点と終点を選択　B で取り消し')
          : tr('右トリガーで決定　左で移動　右で旋回・縮尺　A で市庁舎前へ'),
        32,
        '#e7f3fa',
        multi ? 1190 : 820
      )
      text(
        42,
        707,
        tr('左トリガーで現地へ　右グリップで地図　需要　住 ') +
          Math.round(s.demand[0] * 100) +
          tr('%　商 ') +
          Math.round(s.demand[1] * 100) +
          tr('%　工 ') +
          Math.round(s.demand[2] * 100) +
          '%',
        30,
        '#e7f3fa',
        multi ? 1190 : 820
      )
      if (!multi) btn(897, 641, 350, 83, missionName(c), diaryPage, true)
    } else if (page === 19) {
      shelfVR(
        {
          g,
          text,
          btn,
          select: (id) => {
            newStory = startCourse(id)
            if (!newStory) return
            page = 21
            refresh()
          },
          back: () => {
            page = c.course ? 20 : 0
            refresh()
          }
        },
        !!c.course
      )
    } else if (page === 20 && c.course) {
      journalVR(c, s, {
        g,
        text,
        btn,
        next: app.courseAdvance,
        browse: () => {
          page = 19
          refresh()
        },
        close: () => app.enter('seat')
      })
    } else if (page === 21 && newStory) {
      const q = chapters().find((q) => q.id === newStory.course.id)
      g.drawImage(poster(q.id), 36, 253, 440, 159)
      text(508, 308, q.title, 42, '#8cead6', 706)
      text(
        508,
        375,
        newStory.name + '     ' + now(newStory.m) + '   ' + cash(newStory.money),
        35,
        '#ffeab4',
        710
      )
      text(39, 479, q.intro, 35)
      text(39, 554, tr('現在の自動保存が置き換わります。入れ替え前の街は復元用に1件保存します。'), 33)
      btn(40, 628, 574, 99, tr('キャンセル'), () => {
        newStory = null
        page = 19
        refresh()
      })
      btn(
        641,
        628,
        591,
        99,
        tr('入れ替える'),
        () => {
          if (app.loadCity(newStory)) newStory = null
        },
        true
      )
    } else if (page === 13 && app.bid()) {
      const bid = app.bid()
      const { title, price, lots, accounts, residents, note } = quoteLines(bid)
      text(38, 292, tr('工事計画') + '  /  ' + title + '    ' + lots, 38, '#bcefe1', 921)
      text(982, 292, price, 42, '#fbe2ae', 258)
      const changes = options(bid)
      changes.forEach(([mode, name], i) => {
        const w = 1218 / changes.length
        btn(
          35 + i * w,
          319,
          w - 10,
          77,
          name,
          () => {
            app.handleBid(mode)
            refresh()
          },
          bid.mode === mode
        )
      })
      text(38, 456, accounts, 35, '#e0eefc')
      text(38, 515, residents || tr('計画中は時間停止'), 34, '#d9e5ed')
      text(38, 580, note, 35, !bid.valid ? '#ff8f87' : bid.isolated ? '#ffce7e' : '#80f4cf')
      btn(35, 620, 326, 93, tr('計画をやめる'), () => {
        clearSelection()
        refresh()
      })
      btn(375, 620, 412, 93, tr('範囲を選び直す'), armSelection)
      if (bid.valid) btn(801, 620, 432, 93, tr('まとめて着工'), commitSelection, true)
    } else if (page === 3 && draft) {
      ;[tr('住宅税'), tr('商業税'), tr('工業税'), tr('運賃'), tr('鉄道・毎時'), tr('バス・毎時')].forEach(
        (v, i) => {
          let x = 34 + i * 203
          text(
            x,
            296,
            v +
              ' ' +
              (i < 3
                ? draft.tax[i] + '%'
                : i === 3
                  ? yen(draft.fare)
                  : (i === 4 ? draft.freq : draft.busFreq) + tr('本')),
            32,
            '#e7f3fa',
            191
          )
          btn(x, 318, 93, 82, '−', () => amend(i, -1))
          btn(x + 97, 318, 93, 82, '＋', () => amend(i, 1))
        }
      )
      text(
        36,
        445,
        tr('1年後　現状維持 / 改定案　　人口 ') +
          base.pop +
          ' / ' +
          projection.pop +
          tr('人　　満足度 ') +
          base.sat +
          ' / ' +
          projection.sat +
          '%',
        32
      )
      text(
        36,
        493,
        tr('資金 ') +
          amount(base.money) +
          ' / ' +
          amount(projection.money) +
          tr('万　　最大混雑度 ') +
          Math.round(base.peak * 100) +
          ' / ' +
          Math.round(projection.peak * 100) +
          '%',
        33,
        '#78efca'
      )
      text(
        36,
        541,
        tr('鉄道月収支 ') +
          amount(base.rail) +
          ' / ' +
          amount(projection.rail) +
          tr('万　 バス月収支 ') +
          money(base.bus) +
          ' / ' +
          money(projection.bus) +
          tr('　最低供給率 ') +
          Math.round(base.supply * 100) +
          ' / ' +
          Math.round(projection.supply * 100) +
          '%',
        32
      )
      text(
        36,
        587,
        tr('朝の渋滞損失・月平均') + '　' + base.avgDelay + ' / ' + projection.avgDelay + tr('分'),
        32,
        '#8be7de'
      )
      btn(
        35,
        612,
        585,
        93,
        tr('この案で決裁する'),
        () => {
          finish(true)
          message(tr('政策を決裁しました'))
        },
        true
      )
      btn(640, 612, 585, 93, tr('変更せず戻る'), () => finish())
      if (c.freight)
        text(
          36,
          757,
          tr('貨物輸出・年計') +
            '　' +
            base.shipped +
            ' / ' +
            projection.shipped +
            '　　 ' +
            tr('港と貨物鉄道の収支') +
            '　' +
            money(base.freightNet) +
            ' / ' +
            money(projection.freightNet),
          32,
          '#ffdf9f'
        )
    } else if (page === 1) {
      ;[tr('住宅税'), tr('商業税'), tr('工業税'), tr('運賃'), tr('毎時')].forEach((v, i) => {
        let k = [0, 1, 2, 'F', 'N'][i],
          x = 34 + i * 244
        text(
          x,
          303,
          v + ' ' + (i < 3 ? c.tax[i] + '%' : i === 3 ? yen(c.fare) : c.freq + tr('本')),
          32,
          '#e7f3fa',
          228
        )
        btn(x, 336, 107, 92, '−', () => app.policy('dn' + k))
        btn(x + 114, 336, 107, 92, '＋', () => app.policy('up' + k))
      })
      let { fps, eco } = app.meter()
      btn(
        969,
        435,
        265,
        65,
        tr('市営バス'),
        () => {
          page = 14
          refresh()
        },
        true
      )
      text(38, 474, tr('描画　') + (fps || tr('計測中')) + (fps ? ' fps' : ''), 32, '#a5eacf', 370)
      btn(
        379,
        435,
        276,
        65,
        eco ? tr('標準に戻す') : tr('軽量に切替'),
        () => {
          app.quality()
          refresh()
        },
        eco
      )
      btn(665, 435, 286, 65, serviceTitle(), () => app.openServices())
      btn(665, 508, 286, 67, gridTitle(), () => app.openGrid())
      btn(969, 508, 265, 67, tr('道路と渋滞'), () => {
        roadOffset = 0
        roadFilter = false
        page = 15
        refresh()
      })
      text(
        39,
        523,
        tr('汐風線　通勤 ') +
          s.riders +
          tr('人　観光 ') +
          s.tourists +
          tr('人　鉄道収支 ') +
          money(s.fareIncome - s.railCost),
        34,
        '#e7f3fa',
        607
      )
      text(
        39,
        565,
        tr('歳入 ') +
          amount(s.income) +
          tr('万　歳出 ') +
          amount(s.expenses + s.debt) +
          tr('万　最大混雑度 ') +
          Math.round(s.traffic * 100) +
          '%',
        33,
        '#8be7de',
        607
      )
      ;[0, 1, 3, 8].forEach((v, i) =>
        btn(34 + i * 210, 588, 194, 96, v ? v + tr('倍速') : tr('一時停止'), () => app.pause(v), speed === v)
      )
      btn(876, 588, 362, 96, tr('1年後の政策試算'), propose)
      btn(34, 697, 289, 69, tr('街の記録'), openSlots)
      btn(337, 697, 317, 69, tr('鉄道の混雑'), () => {
        page = 11
        refresh()
      })
      btn(
        665,
        697,
        286,
        69,
        festivalTitle(),
        () => {
          app.startForecast()
          page = 22
          refresh()
        },
        !!c.festival
      )
      btn(965, 697, 273, 69, tr('街の手紙'), () => openLetters(), !!c.request)
    } else if (page === 26) {
      comfortPanel(
        {
          btn,
          text,
          refresh: (k) => {
            if (walk && (!k || k === 'eye')) fx.blink()
            refresh()
          },
          back: () => {
            page = returnPage
            refresh()
          }
        },
        fx
      )
    } else if (page === 25) {
      cardXR({
        g,
        text,
        btn,
        refresh,
        shutter: app.shutter,
        frameCard: app.frameCard,
        back: () => {
          page = 2
          refresh()
        }
      })
    } else if (page === 24) {
      gridVR(app.gridFile(), {
        g,
        btn,
        text,
        choose: (cmd) => {
          if (cmd === 'close') {
            page = 1
            refresh()
          } else app.gridAction(cmd)
        }
      })
    } else if (page === 23) {
      serviceVR(c, s, app.services(), {
        g,
        btn,
        text,
        choose: (cmd) => {
          if (cmd === 'close') {
            page = 1
            refresh()
          } else app.serviceAction(cmd)
        }
      })
    } else if (page === 22) {
      festivalVR(c, s, app.fair(), {
        g,
        text,
        btn,
        select: (cmd) => {
          if (cmd === 'back') {
            page = 1
            refresh()
            return
          }
          app.eventAction(cmd)
        }
      })
    } else if (page === 17 && app.vehicle()?.kind === 'car') {
      const v = app.vehicle(),
        list = drives(c, v)
      text(36, 279, tr('カーナビ') + '　' + tr('行き先を選ぶ'), 36, '#90f5cf')
      text(36, 324, tr('ハンドルは自動。右トリガーで前進、離すと減速、左トリガーでブレーキ。'), 30)
      list.forEach((a, i) => {
        const x = 35 + (i % 3) * 405,
          y = 350 + Math.floor(i / 3) * 81
        btn(x, y, 389, 73, routeTitle(a), () => app.startGuide(a))
      })
      if (!list.length) text(36, 421, tr('目的地への道路を確認してください。'))
      btn(35, 678, 580, 74, tr('視察へ戻る'), () => {
        page = 2
        refresh()
      })
      if (v.guide) btn(642, 678, 580, 74, tr('自分で運転する'), app.cancelGuide, true)
    } else if (page === 15) {
      text(
        40,
        282,
        tr('道路と渋滞') +
          '　' +
          tr('全市の渋滞損失') +
          ' ' +
          delayLabel(s.delayMinutes) +
          '　' +
          tr('迂回した車') +
          ' ' +
          s.detours +
          tr(' 台'),
        35,
        '#8be7de'
      )
      const roads = roadPage(c, s, roadOffset, roadFilter)
      roadOffset = roads.start
      text(
        40,
        329,
        (roads.active ? tr('改良済み') : tr('遅れの大きい道路')) +
          '　' +
          (roads.start + 1) +
          '–' +
          (roads.start + roads.rows.length) +
          ' / ' +
          roads.total +
          '　' +
          tr('維持費') +
          ' ' +
          cash(roads.cost),
        31
      )
      roads.rows.forEach(({ lot, m }, i) => {
        btn(
          35 + (i % 2) * 608,
          351 + Math.floor(i / 2) * 89,
          590,
          80,
          roadLabel(lot) + '   ' + m.flow + tr(' 台') + '  ' + percent(m.cong),
          () => openRoad(key(lot.x, lot.z)),
          lot.arterial
        )
      })
      if (roads.previous)
        btn(35, 634, 131, 96, '←', () => {
          roadOffset -= 6
          refresh()
        })
      if (roads.next)
        btn(480, 634, 136, 96, '→', () => {
          roadOffset += 6
          refresh()
        })
      if (roads.count)
        btn(
          178,
          634,
          290,
          96,
          roads.active ? tr('全道路') : tr('改良済み') + ' ' + roads.count,
          () => {
            roadOffset = 0
            roadFilter = !roads.active
            refresh()
          },
          roads.active
        )
      btn(645, 634, 590, 96, tr('道路混雑を地図で見る'), () => {
        app.action('layer2')
        app.pick('look')
        page = 0
        show = false
      })
    } else if (page === 16) {
      const quote = app.roadOffer(offerId)
      if (!quote) {
        page = 15
        return refresh()
      }
      text(
        35,
        281,
        tr('道路改良') +
          '　' +
          roadLabel(quote.lot) +
          '　' +
          tr('工事費') +
          ' ' +
          cash(quote.cost) +
          '　' +
          tr('月々の維持費の変化') +
          ' ' +
          cash(quote.maintenance, true),
        34,
        '#8be7de'
      )
      text(35, 333, quote.restore ? tr('通常の道路に戻す') : roadHint(), 31)
      roadRows(s, quote).forEach(([label, a, b, u], i) => {
        text(45, 382 + 43 * i, label, 33, '#b9d4e4', 520)
        text(580, 382 + 43 * i, a + '  →  ' + b + u, 33, '#fff', 639)
      })
      text(38, 611, spillLine(quote), 31, quote.spill >= 0.005 ? '#ffbd8d' : '#8be7de')
      btn(35, 642, 355, 89, tr('道路一覧に戻る'), () => {
        page = 15
        refresh()
      })
      btn(410, 642, 387, 89, tr('地図で場所を確認'), () => app.roadMap(quote))
      const allowed = quote.restore || quote.cost <= c.money
      btn(
        818,
        642,
        419,
        89,
        allowed ? roadName(quote) : tr('資金が足りません'),
        () => {
          if (app.roadApprove(quote)) {
            page = 15
            refresh()
          }
        },
        allowed
      )
    } else if (page === 14) {
      const lines = busyFirst(s.busLines)
      text(
        37,
        285,
        tr('市営バス') +
          '    ' +
          tr('朝の通勤 / 乗り継ぎ') +
          '  ' +
          s.byBus +
          ' / ' +
          s.busChanges +
          '     ' +
          tr('満員でほかの交通へ') +
          ' ' +
          s.busDenied,
        35,
        '#ffdc99'
      )
      text(
        37,
        339,
        tr('月間運賃収入') +
          ' ' +
          money(s.busIncome) +
          '    ' +
          tr('維持・運行費') +
          ' ' +
          money(-s.busCost) +
          '     ' +
          tr('営業収支') +
          ' ' +
          money(s.busIncome - s.busCost),
        32,
        '#77efd1'
      )
      if (!lines.length) text(40, 445, busHint(), 34)
      lines.slice(0, 4).forEach((t, i) => {
        const y = 395 + i * 51
        text(44, y, busTitle(t), 34, '#ecf4fa', 660)
        text(731, y, t.load + ' / ' + t.capacity, 34, sectionTint(t), 225)
        text(1010, y, Math.round((100 * t.load) / t.capacity) + '%', 34, sectionTint(t), 207)
      })
      text(
        38,
        610,
        tr('バス・毎時') +
          '   ' +
          c.busFreq +
          tr('本') +
          '      ' +
          tr('最大混雑度') +
          '  ' +
          Math.round(s.traffic * 100) +
          '%',
        33,
        '#abe7ef'
      )
      btn(38, 640, 171, 91, '−', () => app.policy('dnB'))
      btn(223, 640, 171, 91, '＋', () => app.policy('upB'))
      btn(413, 640, 416, 91, tr('バス路線を地図に表示'), () => {
        app.action('layer8')
        show = false
      })
      btn(849, 640, 388, 91, tr('市政・鉄道'), () => {
        page = 1
        refresh()
      })
    } else if (page === 11) {
      const ranked = busyFirst(s.tracks)
      text(
        37,
        294,
        tr('朝の混雑　乗客 / 定員') +
          '     ' +
          tr('乗り換える通勤客') +
          ' ' +
          s.changing +
          '    ' +
          tr('満員でほかの交通へ') +
          ' ' +
          s.denied,
        36,
        '#ffdc99'
      )
      if (!ranked.length) text(40, 400, tr('同じ直線道路に高架駅を2つ以上設置してください。'), 36)
      ranked.slice(0, 5).forEach((t, i) => {
        text(45, 353 + 51 * i, station(t.a) + ' ↔ ' + station(t.b), 34, '#ecf4fa', 730)
        text(795, 353 + 51 * i, t.load + ' / ' + t.capacity, 35, sectionTint(t), 220)
        text(1047, 353 + 51 * i, Math.round((100 * t.load) / t.capacity) + '%', 34, sectionTint(t))
      })
      text(
        40,
        611,
        tr('毎時の本数') + '   ' + c.freq + '    ' + tr('営業収支') + ' ' + money(s.fareIncome - s.railCost),
        32,
        '#abe7ef'
      )
      btn(38, 640, 171, 91, '−', () => app.policy('dnN'))
      btn(223, 640, 171, 91, '＋', () => app.policy('upN'))
      btn(413, 640, 416, 91, tr('混雑区間を地図に表示'), () => {
        app.action('layer7')
        show = false
      })
      btn(849, 640, 388, 91, portTitle(), () => {
        app.freightFile(true)
        page = 18
        refresh()
      })
    } else if (page === 18) {
      cargoXR(c, s, app.freightFile(), {
        btn,
        text,
        doPort: app.freightAction,
        back: () => {
          page = 11
          refresh()
        }
      })
    } else if (page === 9) {
      text(38, 292, tr('街の記録') + '    ' + tr('このブラウザーに自動保存'), 36, '#8ff2e4', 817)
      btn(877, 239, 359, 65, missionName(c), diaryPage)
      slots.forEach((entry, i) => {
        const y = 316 + i * 104
        text(38, y + 49, i === 3 ? tr('復元用') : tr('記録 ') + (i + 1), 33, '#afc7d6', 142)
        text(206, y + 50, entry ? entry.name + '   ' + now(entry.m) : tr('空き'), 36, '#fffbe2', 480)
        if (i < 3) btn(710, y, 234, 86, tr('保存'), () => selectSlot(i, true))
        if (entry) btn(960, y, 277, 86, tr('読込'), () => selectSlot(i, false))
      })
    } else if (page === 10 && choice) {
      const { i, writing } = choice
      const target = slots[i]
      text(
        40,
        310,
        writing ? tr('記録 ') + (i + 1) + '　' + tr('保存') : tr('現在の街を入れ替え'),
        40,
        '#f8d580'
      )
      text(40, 398, c.name + '    ' + now(c.m) + '     ' + cash(c.money), 38, '#f4ffff')
      text(
        40,
        474,
        (writing ? '↓  ' : '↑  ') +
          (target ? target.name + '   ' + now(target.m) + '    ' + cash(target.money) : tr('空き')),
        38,
        '#8fe7da'
      )
      text(
        40,
        556,
        writing
          ? target
            ? tr('選んだ記録を上書きします。')
            : tr('今の街を空き枠に保存します。')
          : tr('現在の自動保存が置き換わります。入れ替え前の街は復元用に1件保存します。'),
        32
      )
      btn(40, 606, 576, 94, tr('キャンセル'), openSlots)
      btn(
        644,
        606,
        587,
        94,
        writing ? tr('保存') : tr('入れ替える'),
        () => {
          if (writing) {
            if (app.save(i + 1)) {
              openSlots()
              message(tr('記録 ') + (i + 1) + tr(' に保存しました'))
            }
          } else app.loadCity(target)
        },
        true
      )
    } else if (page === 7 || page === 8) {
      const p = project(c, s)
      if (page === 8 && c.letters?.length) {
        const l = c.letters.at(-1),
          note = stationery(l.type)
        text(41, 298, tr('お礼の手紙') + '    ' + note.sender + '    ' + address(l), 41, '#ffe2a2')
        text(42, 383, note.thanks, 39)
        text(42, 475, now(l.done) + '     ' + ratio(l.before) + ' → ' + ratio(l.after), 35, '#7eeed2')
        btn(41, 570, 568, 98, tr('街の手紙を開く'), () => openLetters())
        btn(650, 570, 568, 98, tr('街を歩く'), () => {
          show = false
          page = 2
        })
      } else if (!p) {
        let list = offers(c, s)
        text(
          38,
          286,
          tr('街の手紙') +
            '    ' +
            (list.length
              ? tr('ひとつ選ぶと地図で候補地を見られます。建設は自分で決められます。')
              : emptyMail(c)),
          33,
          '#ffe2a2'
        )
        list.forEach((l, i) => {
          const note = stationery(l.type),
            y = 303 + i * 92
          btn(37, y, 1206, 84, '', () => app.action('accept-' + codeFor(l)))
          text(55, y + 37, note.sender + '    ' + address(l) + '    ' + note.subject, 33, '#8aefd4', 880)
          text(55, y + 72, note.body, 27, '#eaf4ff', 885)
          text(955, y + 52, tr('引き受ける') + '  ' + types[l.type][0], 32, '#fff0cf', 275)
        })
        if (c.letters?.length)
          btn(36, 679, 583, 75, tr('お礼の手紙') + '  ' + c.letters.length, () => openLetters(true))
        btn(661, 679, 579, 75, tr('市政・鉄道'), () => {
          page = 1
          refresh()
        })
      } else {
        const note = stationery(p.request.type)
        text(36, 292, note.sender + '   ' + address(p.request) + '    ' + note.subject, 39, '#ffe2a2')
        text(36, 349, progressLine(p), 35)
        text(36, 408, advice(p), 35, '#77ecd2')
        if (!p.ready) {
          text(36, 467, types[p.request.type][0] + '   ' + fee(p.request.type), 32)
          if (!p.needPair && p.sites.length)
            text(36, 533, '★ ' + address(p.sites[0]) + '    ' + impact(p.sites[0]), 34)
        }
        btn(
          36,
          602,
          591,
          97,
          p.ready ? tr('お知らせに行く') : tr('地図で建設場所を選ぶ'),
          () => app.action(p.ready ? 'deliver' : 'sites'),
          true
        )
        btn(650, 602, 590, 97, tr('手紙を戻す'), () => app.action('revoke'))
      }
    } else if (page === 6) {
      const titles = stampTitles(),
        hints = stampHints(),
        n = stampCount(c)
      text(36, 286, tr('スタンプ旅') + '  ' + n + ' / 6    ' + stampStatus(c), 36, '#ffe2a2', 1170)
      stampIds.forEach((id, i) => {
        const x = 35 + 608 * (i % 2),
          y = 308 + 101 * Math.floor(i / 2)
        const done = stamped(c, id)
        btn(x, y, 594, 93, '', () => app.beginTrip(id), done || app.trail()?.id === id)
        g.globalAlpha = done ? 1 : 0.58
        g.drawImage(stampArt(id), x + 10, y + 7, 79, 79)
        g.globalAlpha = 1
        text(x + 100, y + 39, titles[id] + (done ? '   ' + now(c.stamps[id]) : ''), 32, '#fff9e6', 480)
        text(x + 100, y + 77, hints[id], 27, '#cee2ed', 480)
      })
      btn(
        35,
        622,
        587,
        85,
        n >= rideThreshold ? tr('海辺の観覧車に乗る') : tr('絵を選んで出発！'),
        n >= rideThreshold ? app.spinWheel : () => message(stampStatus(c)),
        n >= rideThreshold
      )
      if (n === 6) btn(642, 622, 380, 85, tr('港をめぐる遊覧船に乗る'), () => app.action('cruise'), true)
      btn(
        n === 6 ? 1036 : 642,
        622,
        n === 6 ? 201 : 595,
        85,
        app.trail() ? tr('案内をやめる') : tr('視察へ戻る'),
        () => {
          if (app.trail()) app.beginTrip('stop')
          page = 2
          refresh()
        }
      )
    } else if (page === 12) {
      const { entries, total, origin } = tripChoices(s, app.origin(), departure, offsetStop, 4)
      text(
        38,
        281,
        origin
          ? tr('出発　') + origin + '   →   ' + tr('到着駅を選ぶ')
          : tr('出発駅を選ぶ') + '   ·   ' + tr('現在地に近い順に並んでいます。'),
        36,
        '#93f2db',
        934
      )
      text(
        1030,
        281,
        total ? offsetStop + 1 + '–' + (offsetStop + entries.length) + ' / ' + total : '',
        30,
        '#9cd6e1',
        200
      )
      entries.forEach(({ i, name, details }, index) =>
        btn(35, 300 + 84 * index, 1203, 76, name + '      ' + details, () => {
          if (departure != null) return app.travel(departure, i)
          departure = i
          offsetStop = 0
          refresh()
        })
      )
      if (offsetStop > 0)
        btn(35, 645, 306, 88, tr('前の候補'), () => {
          offsetStop -= 4
          refresh()
        })
      if (total > offsetStop + 4)
        btn(351, 645, 310, 88, tr('次の候補'), () => {
          offsetStop += 4
          refresh()
        })
      btn(674, 645, 565, 88, origin ? tr('出発駅を選び直す') : tr('ひと駅だけ乗る'), () => {
        if (departure == null) page = 5
        departure = null
        offsetStop = 0
        refresh()
      })
    } else if (page === 5) {
      const lines = connections(s, app.origin())
      if (!lines.length) text(45, 336, tr('同じ直線道路に高架駅を2つ以上設置してください。'), 34)
      lines
        .slice(offsetLine, offsetLine + 4)
        .forEach((l, i) =>
          btn(
            35,
            243 + i * 94,
            1205,
            85,
            station(l.a) + tr(' 発　') + station(l.b) + tr(' 行き　　駅まで ') + Math.round(l.d) + ' m',
            () => app.train(offsetLine + i)
          )
        )
      btn(35, 628, 232, 89, tr('前の候補'), () => {
        offsetLine = Math.max(0, offsetLine - 4)
        refresh()
      })
      btn(280, 628, 232, 89, tr('次の候補'), () => {
        if (offsetLine + 4 < lines.length) offsetLine += 4
        refresh()
      })
      if (lines.length)
        btn(
          524,
          628,
          418,
          89,
          tr('出発駅・到着駅を選ぶ'),
          () => {
            departure = null
            offsetStop = 0
            page = 12
            refresh()
          },
          true
        )
      btn(953, 628, 284, 89, tr('視察へ戻る'), () => {
        page = 2
        refresh()
      })
    } else if (page === 4) {
      const pin = c.pins?.[0]
      text(38, 300, tr('定点視察　周辺3区画の記録と現在'), 40)
      if (pin) {
        let local = district(c, s, pin.x, pin.z)
        text(
          38,
          375,
          now(pin.m) +
            tr('　人口 ') +
            pin.d[0] +
            ' / ' +
            local[0] +
            tr('人　　雇用 ') +
            pin.d[1] +
            ' / ' +
            local[1] +
            tr('人'),
          34
        )
        text(
          38,
          441,
          tr('最大混雑度 ') +
            pin.d[2] +
            ' / ' +
            local[2] +
            tr('%　　地価 ') +
            amount(pin.d[3]) +
            ' / ' +
            amount(local[3]) +
            tr('万　　公害 ') +
            pin.d[5] +
            ' / ' +
            local[5] +
            '%',
          32
        )
        btn(35, 483, 581, 90, tr('同じ場所に戻る'), () => {
          if (!app.visitVR()) message(tr('現在は建物があるため移動できません'))
        })
      }
      if (walk && !app.vehicle())
        btn(635, 483, 590, 90, tr('今の場所を記録する'), () => {
          state().foot.yaw = spin
          app.pinVR()
          refresh()
        })
      else text(635, 521, tr('街に降りて記録できます'), 32)
      btn(35, 593, 1180, 94, tr('視察に戻る'), () => {
        page = 2
        refresh()
      })
    } else {
      ;[
        [tr('市庁舎前'), 'hall'],
        [tr('市長席'), 'seat'],
        [tr('市長執務室'), 'office'],
        [tr('商店街'), 'shops'],
        [tr('海辺'), 'bay'],
        [tr('街の模型'), 'miniature']
      ].forEach(([n, k], i) =>
        btn(35 + (i % 3) * 407, 255 + Math.floor(i / 3) * 113, i === 5 ? 221 : 391, 99, n, () => app.enter(k))
      )
      btn(1085, 368, 155, 99, tr('上空'), app.leave)
      btn(35, 492, 389, 94, tr('昼・夕景・夜景'), app.toggleLight)
      if (app.vehicle()?.hold !== undefined)
        btn(443, 492, 389, 94, app.vehicle().hold ? tr('動かす') : tr('眺める'), () => app.action('hold'))
      else
        btn(443, 492, 389, 94, tr('定点視察'), () => {
          page = 4
          refresh()
        })
      btn(850, 492, 214, 94, cardTitle(), () => {
        page = 25
        refresh()
        selectCard(0, refresh)
      })
      btn(1078, 492, 161, 94, tr('VR 終了'), () => renderer.xr.getSession()?.end())
      const riding = app.vehicle()
      if (riding?.arrived && riding.change) btn(35, 602, 389, 94, tr('乗り換え'), app.changeTrain, true)
      else
        btn(35, 602, 389, 94, tr('電車に乗る'), () => {
          offsetLine = 0
          page = 5
          refresh()
        })
      if (riding?.kind === 'car')
        btn(
          443,
          602,
          389,
          94,
          tr('カーナビ'),
          () => {
            page = 17
            refresh()
          },
          true
        )
      else btn(443, 602, 389, 94, tr('車を運転'), app.drive)
      btn(
        850,
        602,
        389,
        94,
        app.vehicle() ? tr('降りる') : tr('スタンプ旅') + '  ' + stampCount(c) + '/6',
        () => {
          if (app.vehicle()) app.disembark()
          else {
            page = 6
            refresh()
          }
        },
        !app.vehicle()
      )
    }
    text(
      37,
      796,
      page === 26
        ? tr('乗り物は左グリップを押している間、動きを一時停止')
        : performance.now() < until
          ? msg
          : walk
            ? place
            : s.issues[0],
      32,
      '#ffcc90'
    )
    tex.needsUpdate = true
  }
  function change() {
    clearSelection()
    if (receipt) receipt.visible = false
    if (!active) return
    const { walk, foot } = state()
    fx.clear()
    fx.blink()
    guardPedals = true
    world.position.set(0, 0, 0)
    world.scale.setScalar(1)
    world.rotation.y = 0
    rig.rotation.y = walk ? foot.yaw : 0
    rig.position.set(0, 0, 0)
    spin = rig.rotation.y
    seatOrigin = null
    camera.near = walk ? 0.055 : 0.022
    camera.far = walk ? 2500 : 55
    camera.updateProjectionMatrix()
    if (walk) {
      rig.position.set(foot.x, 0, foot.z)
      page = 2
      show = false
      recenter = true
    } else {
      show = true
      page = 0
    }
    refresh()
    first = true
    target = null
  }
  const rc = new T.Raycaster(),
    origin = new V(),
    dir = new V(),
    axis = new V(0, 1, 0),
    pt = new V(),
    offset = new V()
  let guidance
  function pointCaption(value, distance) {
    if (!guidance) {
      const label = document.createElement('canvas')
      label.width = 640
      label.height = 88
      const g = label.getContext('2d')
      const texture = new T.CanvasTexture(label)
      texture.colorSpace = T.SRGBColorSpace
      const sprite = new T.Sprite(
        new T.SpriteMaterial({ map: texture, depthWrite: false, depthTest: false, transparent: true })
      )
      sprite.renderOrder = 102
      scene.add(sprite)
      guidance = { sprite, texture, g }
    }
    const { sprite, texture, g } = guidance
    if (value !== guidance.text) {
      g.clearRect(0, 0, 640, 88)
      g.fillStyle = 'rgba(12,36,51,.95)'
      g.beginPath()
      g.roundRect(4, 3, 632, 82, 20)
      g.fill()
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#fff0bf'
      g.font = 'bold 41px JP, sans-serif'
      g.fillText(value, 320, 44, 591)
      guidance.text = value
      texture.needsUpdate = true
    }
    const scale = limit(distance, 0.78, 7)
    sprite.scale.set(0.52 * scale, 0.0715 * scale, 1)
    sprite.position.copy(dot.position)
    sprite.position.y += 0.118 * scale
    sprite.visible = true
  }
  function aim() {
    let hand = primary()
    target = null
    beam.visible = dot.visible = !!hand
    if (guidance) guidance.sprite.visible = false
    if (!show && (app.watching() || app.vehicle()?.kind === 'crane')) {
      beam.visible = dot.visible = false
      app.mark(null)
      return
    }
    if (!hand) return app.hideTarget()
    hand.getWorldPosition(origin)
    hand.getWorldDirection(dir).negate()
    rc.set(origin, dir)
    let hit = show ? rc.intersectObject(panel, false)[0] : null,
      d = 1.9
    const model = !show && app.pickModel(rc)
    if (!model) app.hideTarget()
    if (model) {
      target = { fn: () => app.visitModel(model), model }
      app.mark(null)
      d = model.distance
    } else if (hit) {
      let x = hit.uv.x * can.width,
        y = (1 - hit.uv.y) * can.height
      target = layout.find((m) => x >= m.x && y >= m.y && x < m.x + m.w && y < m.y + m.h) || { fn: () => {} }
      d = hit.distance
      app.mark(null)
    } else {
      let p = rc.ray.intersectPlane(new T.Plane(axis, -world.position.y), pt)
      if (p) {
        d = origin.distanceTo(p)
        let local = world.worldToLocal(p.clone())
        let m = app.getXY(local.x, local.z)
        if ((land(m.x, m.z) || (state().walk && app.valid(local.x, local.z))) && (!state().walk || d < 36)) {
          target = m
          if (multi && startLot && page !== 13) app.proposeLots(startLot, m, false)
          else app.mark(m)
        } else app.mark(null)
      } else app.mark(null)
    }
    beam.position.copy(origin)
    beam.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()))
    beam.scale.z = Math.min(36, d)
    dot.position.copy(origin).addScaledVector(dir, Math.min(36, d))
    dot.material.color.set(model?.action ? 0xffce67 : target ? 0x65ffde : 0xff9978)
    if (model) pointCaption(state().place, d)
  }
  function trigger() {
    if (!show && app.watching()) return app.extraBurst()
    if (!show && app.vehicle()?.kind === 'crane') return app.action('crane-hook')
    if (!target || (draft && !target.fn)) return
    if (target.fn) {
      guardPedals = true
      return target.fn()
    }
    if (multi) {
      if (page === 13) {
        show = true
        first = true
        refresh()
      } else if (!startLot) {
        startLot = { x: target.x, z: target.z }
        app.proposeLots(startLot, target, false)
        show = false
      } else if (app.proposeLots(startLot, target)) {
        page = 13
        show = first = true
        until = 0
        refresh()
      }
      return
    }
    if (state().walk && !app.vehicle()) {
      if (app.teleport(target.wx, target.wz)) {
        fx.blink()
        fx.state.bearing = null
        recenter = true
        show = false
      }
    } else if (!app.vehicle()) app.act(target)
  }
  function update(dt) {
    if (!active) return
    let { walk, foot, s, c } = state()
    const session = renderer.xr.getSession()
    const hidden = session?.visibilityState && session.visibilityState !== 'visible'
    if (hidden) {
      if (!recover) {
        app.silence()
        guardPedals = true
        recover = true
        fx.clear()
      }
      return
    }
    if (recover) {
      recover = false
      recenter = true
      first = true
      fx.blink()
      old = {}
      seatOrigin = null
    }
    let still = false,
      travel = 0
    const cam = renderer.xr.getCamera(),
      head = cam.position.clone()
    if (first) {
      first = false
      anchor = limit(head.y || 1.55, 0.85, 2)
      locate()
    }
    let u = 0,
      v = 0,
      r = 0,
      z = 0,
      gas = 0,
      reverse = 0
    const transport = app.vehicle()
    const press = (k, on, fn) => {
      if (on && !old[k]) fn()
      old[k] = on
    }
    const dead = (v) => (Math.abs(v) > 0.18 ? (Math.sign(v) * (Math.abs(v) - 0.18)) / 0.82 : 0)
    for (let input of renderer.xr.getSession()?.inputSources || []) {
      let pad = input.gamepad
      if (!pad) continue
      let [a, b] = pad.axes.slice(-2).map(dead)
      if (input.handedness === 'left') {
        u = a || 0
        v = b || 0
        still = !!pad.buttons[1]?.pressed
        reverse = pad.buttons[0]?.value || 0
        press('drop', pad.buttons[0]?.pressed, () => {
          if (!multi && !walk && target && !target.fn && !draft) app.enter(target)
        })
        press('x', pad.buttons[4]?.pressed, () => {
          if (draft) finish()
          show = !show
          if (show) {
            locate()
            refresh()
          }
        })
        press('y', pad.buttons[5]?.pressed, () => {
          if (!draft) app.pause()
        })
      } else {
        r = a || 0
        z = b || 0
        gas = pad.buttons[0]?.value || 0
        press('overlay', pad.buttons[1]?.pressed, () => {
          if (!multi && !walk && !draft) message(tr('地図　') + app.cycle())
        })
        press('a', pad.buttons[4]?.pressed, () => {
          if (draft) return
          if (transport) {
            app.disembark()
            return
          }
          if (!show && app.watching()) return app.endDisplay()
          if (!walk) app.enter('hall')
          else if (!show && app.nearbyPark()) app.hintBird()
          else if (!show && app.atPort()) {
            if (readyToLift(c)) return app.freightAction('game')
            app.freightFile(true)
            page = 18
            show = first = true
            refresh()
          } else {
            page = 1
            show = true
            locate()
            if (state().desk) propose()
            else refresh()
          }
        })
        press('b', pad.buttons[5]?.pressed, () => {
          if (multi) {
            clearSelection()
            show = true
            locate()
            refresh()
          } else if (draft) finish()
          else if (walk) app.leave()
          else if (show) show = false
          else {
            show = true
            page = 0
            locate()
            refresh()
          }
        })
      }
    }
    if (walk !== state().walk || transport !== app.vehicle()) return
    if (show && page === 26) u = v = r = z = 0
    let turn = Math.abs(r) > 0.63 && !lastTurn ? (Math.sign(r) * P * fx.cfg.angle) / 180 : 0
    if (turn) fx.blink(performance.now(), true)
    lastTurn = Math.abs(r) > 0.37
    if (transport) {
      if (transport.kind === 'crane' && !show) {
        press('craneL', u < -0.6, () => app.action('crane-left'))
        press('craneR', u > 0.6, () => app.action('crane-right'))
      }
      const previousYaw = transport.yaw
      if (show || still) guardPedals = true
      else if (gas < 0.08 && reverse < 0.08) guardPedals = false
      const frozen = still || (show && page === 26)
      if (!frozen)
        app.steer(dt, {
          turn: show ? 0 : u,
          gas: guardPedals ? 0 : gas,
          reverse: guardPedals ? 0 : reverse,
          brake: show || Math.abs(v) > 0.77
        })
      else app.silence()
      if (transport !== app.vehicle()) return
      if (!frozen) travel = rideMotion(transport, transport.yaw - previousYaw, dt)
      if (!seatOrigin) seatOrigin = head.clone()
      // A snap pivots around the tracked head even when leaning off the seat.
      if (turn) {
        const delta = head.clone().sub(seatOrigin)
        seatOrigin.copy(head).sub(delta.applyAxisAngle(axis, turn))
      }
      spin -= turn
      const body = transport.yaw + spin
      rig.rotation.y = body
      rig.position.copy(app.drivingPose()).sub(seatOrigin.clone().applyAxisAngle(axis, body))
      if (turn) locate()
    } else if (walk) {
      const hd = new V(0, 0, -1).applyQuaternion(cam.quaternion)
      const yaw = Math.atan2(-hd.x, -hd.z)
      walking(fx.state, u, v, yaw, spin, dt, fx.cfg.pace, fx.cfg.bearing === 'lock')
      let local = head.clone()
      local.y = 0
      if (recenter) {
        offset.copy(local)
        recenter = false
      }
      let physical = local.clone().sub(offset).applyAxisAngle(axis, spin)
      // Resolve room-scale tracking separately. Never dim for real head movement.
      const px = foot.x,
        pz = foot.z
      app.moveFoot(physical.x, physical.z)
      offset.add(new V(foot.x - px, 0, foot.z - pz).applyAxisAngle(axis, -spin))
      const ox = foot.x,
        oz = foot.z
      app.moveFoot(fx.state.x, fx.state.z)
      travel = Math.min(1, Math.hypot(foot.x - ox, foot.z - oz) / Math.max(0.0001, dt * 1.45))
      local.copy(offset)
      spin -= turn
      rig.rotation.y = spin
      local.applyAxisAngle(axis, spin)
      rig.position.set(foot.x - local.x, footOffset(fx.cfg.eye, anchor), foot.z - local.z)
      if (turn) locate()
    } else {
      angle += turn
      dt = Math.min(dt, 0.05)
      travel = Math.min(1, Math.hypot(u, v, z) * 0.77)
      scale = limit(scale * Math.exp(-z * dt), 0.00136, 0.017)
      let shift = new V(u, 0, v)
        .clampLength(0, 1)
        .applyAxisAngle(axis, -angle)
        .multiplyScalar((dt * 0.6) / scale)
      focus.add(shift)
      focus.x = limit(focus.x, -940, 238)
      focus.z = limit(focus.z, -608, 608)
      world.rotation.y = angle
      world.scale.setScalar(scale)
      world.position
        .copy(focus)
        .applyAxisAngle(axis, angle)
        .multiplyScalar(-scale)
        .add(new V(0.1, anchor - 0.7, -1.52))
    }
    fx.step(travel, dt)
    world.updateMatrixWorld()
    rig.updateMatrixWorld()
    if (receipt?.visible && performance.now() > receiptEnd) receipt.visible = false
    panel.visible = show
    if (show && performance.now() > next) {
      refresh()
      next = performance.now() + 950
    }
    if (transport && !show) {
      if (guidance) guidance.sprite.visible = false
      target = null
      beam.visible = dot.visible = false
    } else aim()
  }
  async function start() {
    if (!navigator.xr || !window.isSecureContext)
      return app.notify(tr('Quest で受け取りページから起動し、VR を選んでください'))
    try {
      let session = await navigator.xr.requestSession('immersive-vr', {
        requiredFeatures: ['local-floor'],
        optionalFeatures: ['bounded-floor']
      })
      session.addEventListener('end', () => {
        clearSelection()
        if (draft) finish()
        if (receipt) receipt.visible = false
        active = false
        fx.clear()
        recover = false
        app.silence()
        if (guidance) guidance.sprite.visible = false
        app.hideTarget()
        panel.visible = beam.visible = dot.visible = false
        camera.near = 0.14
        camera.far = 2450
        camera.fov = 48
        camera.updateProjectionMatrix()
        app.setXR(false)
        app.mark(null)
      })
      await renderer.xr.setSession(session)
      renderer.xr.setFoveation(app.meter().eco ? 1 : 0.78)
      active = true
      old = {}
      if (state().ride !== -1 && app.vehicle()?.kind === 'car') app.vehicle().speed = 0
      camera.position.set(0, 0, 0)
      camera.rotation.set(0, 0, 0)
      app.setXR(true)
      change()
    } catch (e) {
      app.notify(tr('VR を開始できません。Quest で許可を確認してください　') + e.name)
    }
  }
  function openSlots() {
    choice = null
    slots = [1, 2, 3, 'backup'].map((i) => app.get(i))
    page = 9
    refresh()
  }
  function selectSlot(i, writing) {
    until = 0
    choice = { i, writing }
    page = 10
    refresh()
  }
  function diaryPage() {
    if (!active) return
    until = 0
    page = state().c.course ? 20 : 19
    show = first = true
    refresh()
  }
  function topic(id) {
    page = { traffic: 15, rail: 11, letters: 7, album: 6 }[id] || 1
    roadOffset = 0
    roadFilter = false
    show = first = true
    refresh()
  }
  function resetCity(x, z) {
    slots = []
    choice = null
    focus.set(x, 0, z)
    scale = 0.0054
    angle = -0.36
    change()
  }
  function civicPage(k) {
    if (!active || show) return
    if (k === 'charter') return app.openServices('school', null, true)
    if (k === 'diary') return diaryPage()
    if (k === 'letters') return openLetters()
    show = first = true
    until = 0
    if (k === 'plan') return propose()
    page = k === 'album' ? 6 : 11
    refresh()
  }
  function openLetters(thanks = false) {
    if (!active) return
    if (draft) finish()
    page = thanks ? 8 : 7
    show = true
    // A selectstart event may still expose the prior frame's world-space camera.
    // Place the panel only after the next headset-local pose is available.
    first = true
    refresh()
  }
  function openRoad(id) {
    if (!active) return
    offerId = id
    page = 16
    until = 0
    if (!show) first = true
    show = true
    refresh()
  }
  function portOverview() {
    focus.set(59, 0, 82)
    angle = 0.11
    scale = 0.0045
    page = 18
    show = false
    target = null
    app.mark(null)
  }
  function openGrid() {
    if (!active) return
    if (draft) finish()
    until = 0
    page = 24
    if (!show) first = true
    show = true
    refresh()
  }
  function openServices() {
    if (!active) return
    if (draft) finish()
    until = 0
    page = 23
    if (!show) first = true
    show = true
    refresh()
  }
  function focusService(x, z) {
    focusRoad(x, z)
    scale = 0.0068
    page = 23
    target = null
    app.mark(null)
    stamp('hall', serviceTitle(), tr('道路沿いの空き地か施設を選ぶ'), 4100)
  }
  function focusRoad(x, z) {
    if (!active) return
    focus.set(x, 0, z)
    angle = -0.16
    scale = 0.009
    page = 0
    show = false
    refresh()
  }
  function focusSite(x, z) {
    if (!active) return
    focus.set(x, 0, z)
    angle = -0.16
    scale = 0.009
    page = 1
    show = false
    const task = project(state().c, state().s)
    msg = task ? advice(task) : ''
    until = performance.now() + 8500
    refresh()
  }
  function aimStats() {
    const cursor = panel.worldToLocal(dot.position.clone())
    return {
      page,
      multi,
      show,
      target: target?.fn ? 'panel' : target?.x,
      lotZ: target?.z,
      px: 640 + cursor.x * (1280 / 0.98),
      py: 425 - cursor.y * (850 / 0.651),
      hitY: target?.fn ? target.y : undefined
    }
  }
  return {
    update,
    change,
    start,
    refresh,
    message,
    stamp,
    openRoad,
    openGrid,
    comfort: fx.read,
    vibration: () => fx.cfg.haptic,
    photoProps: () => [fx.mesh, rig, beam, dot, guidance?.sprite, panel, receipt],
    gridVisible: () => active && show && page === 24,
    openServices,
    focusService,
    focusRoad,
    portOverview,
    openLetters,
    civicPage,
    focusSite,
    aimStats,
    topic,
    diaryPage,
    resetCity
  }
}
