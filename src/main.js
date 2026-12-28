import { rideFeedback } from './ride-sound.js'
import {
  framedPrint,
  cardTitle,
  cardHTML,
  cardState,
  selectCard,
  takePhoto,
  downloadCard
} from './postcards.js'
import { gridSession, refit } from './grid-plan.js'
import { gridHTML, gridTitle } from './grid-board.js'
import {
  serviceTitle,
  serviceLegend,
  charterProgress,
  charterTitle,
  serviceOverlay,
  serviceFile,
  serviceHTML
} from './service-board.js'
import { approveService, serviceType, serviceLayer, viable } from './service-plan.js'
import { primeSalute, salute, hush } from './salute.js'
import { fireworks, duration } from './fireworks.js'
import { festivalHTML, festivalTitle, proposal as eventQuote } from './fest-ui.js'
import { authorize as bookEvent } from './harbor-fest.js'
import { family, pondPrompt, clue, birdCount, invite } from './ducklings.js'
import { awardPort } from './assignments.js'
import { journal, startCourse, chapterTitle } from './courses.js'
import { missionName, courseHTML, shelfHTML } from './journal-ui.js'
import { craneShift, craneCaption, craneAction, craneStep, readyToLift } from './crane.js'
import { loadingBay } from './loading-bay.js'
import { terminal, dockPath } from './south-pier.js'
import { portQuote, commitPort, portYear, settings, editSettings } from './port-project.js'
import { cargoPanel, cargoLayer, title as portTitle } from './port-display.js'
import { civicBoards, hallTouch, ringBell } from './civic-art.js'
import { officeFurniture } from './city-hall.js'
import { makeCursor, makeRelief, insideLobby, neighborhoodKey, scaleTracks } from './diorama.js'
import {
  drives,
  assist,
  assistStep,
  release,
  routeTitle,
  guidedRoute,
  endDistance,
  sidewalkExit
} from './guidance.js'
import { roadQuote, commitRoad } from './roadworks.js'
import { streetReport, proposalHTML, streetColor } from './street-desk.js'
import { excursionBoat, launch, sail } from './cruise.js'
import { boardKey } from './bus-art.js'
import { busDashboard, busOverlay, busRunChange } from './bus-display.js'
import { survey, applySurvey, plannable } from './planning.js'
import { bidHTML, draftMap } from './blueprint.js'
import { busyFirst, occupancy, sectionTint } from './transit.js'
import { encodeCity, decodeCity, maxSaveBytes, replaceSave } from './save.js'
import { project, accept, meet } from './letters.js'
import { mailbox, stationery, address, impact, ratio } from './mailbox.js'
import {
  stampCount,
  stampStatus,
  stampTitles,
  stampHints,
  rideThreshold,
  excursion,
  addStamp,
  goalReached,
  driveLength
} from './tour.js'
import { wayfinder, stampUrl } from './stamp-art.js'
import { album } from './album.js'
import { gondolas, wheelRide, wheelStep } from './wheel.js'
import { language } from './locale.js'
import { refreshLabels } from './sim.js'
import { tr, lang, cash, yen, otherLanguage } from './i18n.js'
import {
  interiors,
  connections,
  tripChoices,
  itinerary,
  transfer,
  railTrip,
  railStep,
  carStep,
  findCar,
  station,
  stationNames,
  vehiclePose,
  caption
} from './vehicles.js'
import { updateHeadlights } from './after-dark.js'
import * as T from 'three'
import { graphics, Batch } from './graphics.js'
import { cityVisibility } from './visibility.js'
import { surroundings, cityModel, life, fidelity } from './models.js'
import {
  limit,
  L,
  key,
  land,
  area,
  migrate,
  gate,
  cityName,
  rand,
  types,
  tools,
  now,
  goals,
  forecast,
  district,
  create,
  assess,
  tick,
  at,
  quote,
  build,
  zoned,
  cap
} from './sim.js'
import { icon } from './icons.js'
import { xrControls } from './xr.js'
const $ = (x) => document.querySelector(x),
  game = $('#game'),
  V = T.Vector3,
  pi = Math.PI,
  num = (n) => Math.round(n).toLocaleString('ja-JP'),
  sign = (n) => (n > 0 ? '+' : '') + num(n),
  pct = (n) => Math.round(n * 100) + '%',
  format = (n) => cash(n || 0, true)
const button = (id, ic, title) =>
  '<button id="' +
  id +
  '" class="icon" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(ic) +
  '</button>'
const row = (l, r) => '<div class="row"><span>' + l + '</span><b>' + r + '</b></div>'
const pill = (act, title) => '<button class="wide" data-do="' + act + '">' + title + '</button>'
const meter = (p, col = 'var(--mint)') =>
  '<div class="meter"><div style="background:' + col + ';width:' + pct(limit(p)) + '"></div></div>'
const badge = (txt, plus) => '<span class="' + (plus ? 'plus' : 'minus') + '">' + txt + '</span>'
const toolIcons = [
  'MousePointer2',
  'Road',
  'House',
  'Building2',
  'Factory',
  'Trees',
  'Zap',
  'Droplet',
  'School',
  'Hospital',
  'BusFront',
  'TrainFront',
  'ArrowUpFromLine',
  'Pickaxe'
]
const layerLabels = () => [
  tr('街並み'),
  tr('土地利用'),
  tr('道路混雑'),
  tr('地価'),
  tr('公害'),
  tr('鉄道圏'),
  tr('接続'),
  tr('鉄道の混雑'),
  tr('バス路線'),
  portTitle(),
  tr('通学圏'),
  tr('診療圏')
]
// Keep existing slots readable across the move to Cityscale VR.
let layerNames = layerLabels()
const saveKey = 'shiomi-v1-',
  get = (k) => {
    try {
      let r = JSON.parse(localStorage.getItem(saveKey + k))
      if (
        r?.v === 1 &&
        (r.map?.[gate] || r.map?.['-13,0']) &&
        Object.values(r.map).some((a) => a.t === 'hall')
      )
        return migrate(r)
    } catch {}
  }
let c = get('auto') || create(),
  s = assess(c),
  undo = [],
  tool = 'look',
  tab = '',
  layer = 0,
  sel = null,
  hover = null,
  speed = 1,
  month = 0,
  walk = false,
  ride = -1,
  lightMode = 0,
  mute = false,
  xr = false,
  ptr = null,
  hide = false,
  t = 0,
  elapsed = 0,
  showTip = false,
  snap = null,
  desk = false
let plan = null,
  probable = null,
  pausedSpeed = 0
let renderer,
  world,
  built,
  blocks,
  vr,
  fleet,
  city,
  dome,
  light,
  U,
  wheel,
  ferry,
  bayRange,
  pier,
  cargoHandling,
  mat,
  shadowBake,
  highlight,
  map,
  grid,
  hall,
  signs,
  furniture,
  boardsChanged = true
const camera = new T.PerspectiveCamera(48, 1, 0.14, 2450),
  scene = new T.Scene(),
  rig = new T.Group()
scene.add(rig)
rig.add(camera)
const ray = new T.Raycaster(),
  ground = new T.Plane(new V(0, 1, 0), 0),
  vec = new V()
const fly = { x: 13, z: -13, dist: 362, yaw: -0.59, pitch: 0.502 }
let view = { ...fly },
  foot = { x: 0, z: 0, yaw: 0, pitch: 0 },
  held = {}
const audio = new Audio(window.files.city)
audio.loop = true
audio.volume = 0.3
const feedback = rideFeedback()
function sound() {
  if (mute) feedback.quiet()
  else if (vehicle && loops[vehicle.kind]) feedback.prime()
  if (vehicle && loops[vehicle.kind]) {
    let x = loops[vehicle.kind]
    if (mute) x.pause()
    else if (x.paused) x.play().catch(() => {})
  }
  if (mute) audio.pause()
  else if (audio.paused) audio.play().catch(() => {})
}
let toastId
function notify(msg) {
  if (xr) {
    vr.message(msg)
    return
  }
  let e = $('#notice')
  e.hidden = false
  e.textContent = msg
  clearTimeout(toastId)
  toastId = setTimeout(() => (e.hidden = true), 2800)
}
function save(slot = 'auto') {
  try {
    if (awardPort(c)) {
      boardsChanged = true
      notify(tr('コース達成'))
    }
    localStorage.setItem(saveKey + slot, JSON.stringify(c))
    return true
  } catch {
    notify(tr('保存できませんでした。ストレージを確認してください'))
    return false
  }
}
let timetableKey = '',
  named = '',
  newCity = false,
  lessonPin = null
const prefix = () => c.name.replace(/市$/, '') || c.name
function setTitle() {
  const stamp = boardKey(c, s)
  if (named === c.name && timetableKey === stamp) return
  timetableKey = stamp
  named = c.name
  stationNames(prefix())
  U.signs.value.paint(named, s.busLines, c.busFreq)
  document.title = 'Cityscale VR — ' + named
  $('#name').textContent = named
  $('#name').style.fontSize = Array.from(named).length > 5 ? '14px' : '19px'
}
function localizePage() {
  $('#brand').title = tr('市政メニュー')
  $('#walk').lastChild.textContent = tr('街を歩く')
  $('#naming h2').textContent = tr('市の名前を決める')
  $('#naming label').textContent = tr('市名を10文字以内で入力してください')
  $('#namefield').placeholder = tr('例　朝凪市')
  $('#never').textContent = tr('キャンセル')
  $('#naming [type=submit]').textContent = tr('名前を決める')
  $('#loader p').textContent = tr('街を読み込んでいます')
}
function switchLanguage() {
  language(lang === 'ja' ? 'en' : 'ja')
  refreshLabels()
  layerNames = layerLabels()
  localizePage()
  named = ''
  $('#notice').hidden = true
  $('#collected').hidden = true
  s = assess(c)
  readouts()
  ui()
  vr?.refresh()
}
function askName(isNew) {
  newCity = isNew
  held = {}
  $('#namefield').value = isNew ? snap?.name || tr('潮見市') : c.name
  $('#namemessage').textContent = tr('市役所の看板、中央駅、車のナビにも表示されます。')
  $('#namebox').showModal()
  $('#namefield').select()
}
function readouts() {
  setTitle()
  boardsChanged = true
}
// These objects live outside the solar bake. A high-detail model and a
// single cursor are only needed for visitors in the lobby.
let birds
function nearbyPark() {
  if (!walk || vehicle) return
  const a = at(c, Math.round(foot.x / L), Math.round(foot.z / L))
  return a?.t === 'park' ? a : undefined
}
function pondNote(a, msg) {
  const detail = birdCount(a) + '/3　' + (a.ducks === 7 ? tr('噴水で親子が泳いでいるよ') : invite(xr))
  if (xr) vr.stamp('park', msg, detail, 2050)
  else {
    $('#collected').hidden = true
    notify(msg + '　' + detail)
  }
}
function hintBird() {
  const a = nearbyPark()
  if (!a) return
  birds?.hint()
  pondNote(a, clue(a))
}
let relief,
  modelKey = '',
  modelChanged = true,
  modelCursor,
  modelTarget
function modelDetail(near) {
  if (near && !signs) {
    signs = civicBoards()
    world.add(signs.mesh)
  }
  const won = c.course?.won !== undefined ? c.course.id : ''
  const goldCity = !!c.charter?.won
  if (near && (furniture?.userData.award !== won || furniture?.userData.goldCity !== goldCity)) {
    if (furniture) {
      world.remove(furniture)
      furniture.geometry.dispose()
    }
    furniture = officeFurniture(hall, mat, won, goldCity)
    world.add(furniture)
  }
  if (near && boardsChanged) {
    signs.paint(c, s, hall)
    boardsChanged = false
  }
  if (signs) signs.mesh.visible = near
  if (furniture) furniture.visible = near
  if (exhibit) {
    const picture = exhibit.picture
    picture.visible =
      near &&
      !vehicle &&
      foot.z < hall.z * L - 0.48 &&
      foot.z > hall.z * L - 9.2 &&
      Math.abs(foot.x - hall.x * L) < 9.5
    if (picture.visible) picture.position.set(hall.x * L - 9.17, 2.04, hall.z * L - 4.47)
  }
  if (near && modelChanged) {
    const rail = scaleTracks(hall, s.tracks),
      key = neighborhoodKey(c, hall, rail)
    if (key !== modelKey) {
      if (relief) {
        world.remove(relief.mesh)
        relief.mesh.geometry.dispose()
      }
      relief = makeRelief(c, hall, mat, rail)
      world.add(relief.mesh)
      modelKey = key
    }
    modelChanged = false
  }
  if (relief) relief.mesh.visible = near && foot.z > hall.z * L - 1.35 && !vehicle
  if (modelTarget?.action === 'duck') {
    if (modelTarget.park !== nearbyPark()) hideTarget()
  } else if (!near || !walk || vehicle) hideTarget()
}
function hideTarget() {
  modelTarget = null
  if (modelCursor) modelCursor.visible = false
}
function pickModel(rc) {
  hideTarget()
  if (!walk || vehicle || tab === 'plan') return
  const park = nearbyPark()
  let m
  if (park) m = birds?.hit(rc, park, foot)
  else if (
    signs?.mesh.visible &&
    Math.abs(foot.x - hall.x * L) <= 9.4 &&
    Math.abs(foot.z - hall.z * L) <= 8.9
  ) {
    m =
      (insideLobby(hall, foot) && relief?.hit(rc)) ||
      hallTouch(rc, signs.mesh, hall, foot, c.course?.won !== undefined)
  }
  if (m) {
    if (!modelCursor) {
      modelCursor = makeCursor()
      world.add(modelCursor)
    }
    modelTarget = m
    modelCursor.material.depthTest = m.action === 'duck'
    modelCursor.rotation.x = m.wall ? pi / 2 : 0
    modelCursor.scale.setScalar(m.scale || 1)
    modelCursor.material.color.set(m.action ? 0xffce67 : 0x43fff1)
    modelCursor.position.set(m.wx, m.roof + 0.004, m.wz)
    modelCursor.visible = true
    return m
  }
}
function visitModel(m) {
  if (!m || !walk || vehicle) return
  if (m.action) {
    hideTarget()
    if (m.action === 'duck') {
      if (m.park !== nearbyPark() || !birds?.call(m.park, m.i)) return
      save()
      if (!mute) ringBell()
      pondNote(m.park, m.park.ducks === 7 ? tr('みんなそろったよ！') : tr('見つけた！ 親ガモのところへ'))
      return
    }
    if (m.action === 'letters' && !mute) ringBell()
    if (xr) return vr.civicPage(m.action)
    return action(m.action)
  }
  if (!insideLobby(hall, foot)) return
  const a = at(c, m.x, m.z)
  hideTarget()
  if (a?.t === 'hall') return enter('hall')
  return enter(m)
}
function modelMouse(e) {
  ray.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }, camera)
  return pickModel(ray)
}
const visibility = cityVisibility()
let clipCity = true,
  stillFrame = false
let shadowX = Infinity,
  shadowZ = 0,
  eco = false,
  fps = 0
// Render mirrors with their own frustum. Restore the eye selection before
// drawing the cockpit. This only runs when the rear panorama refreshes.
const rearVisibility = cityVisibility()
function mirrorDetail(rear) {
  if (!clipCity) return
  const eye = U.eye.value
  if (rear) rear.updateWorldMatrix(true, false)
  const visible = rear
    ? rearVisibility(world, rear, rear, null)
    : visibility(world, rig, camera, xr ? renderer.xr.getCamera().cameras : null)
  fidelity(eye.x, eye.z, true, xr || mobile, false, view.dist, xr && eco, visible)
}
function detail(eye, lite) {
  let x = walk ? eye.x : xr ? -world.position.x / world.scale.x : view.x,
    z = walk ? eye.z : xr ? eye.z - 1.5 / world.scale.x : view.z
  if (!walk && xr) {
    let center = world.worldToLocal(new V(0.1, world.position.y, -1.52))
    x = center.x
    z = center.z
  }
  modelDetail(walk && Math.abs(x - hall.x * L) < 26 && Math.abs(z - hall.z * L) < 29)
  const nearPier = Math.hypot(x - 211, z - 229) < (lite ? 97 : 155) && (walk || view.dist < 335)
  const bayDistance = Math.hypot(x - 265, z + 45)
  const closeBay = walk
    ? bayDistance < 225 || vehicle?.kind === 'boat'
    : bayDistance < 195 && (!lite ? view.dist < 395 : !eco)
  if (Math.hypot(shadowX - x, shadowZ - z) > 165) {
    shadowX = x
    shadowZ = z
    fidelity(x, z, walk, lite, true, view.dist, xr && eco)
    world.remove(city)
    bayRange(true)
    pier?.range(true)
    shadowBake(city, x, z)
    world.add(city)
  }
  bayRange(closeBay)
  pier?.range(nearPier)
  cargoHandling(!!c.freight && nearPier, vehicle, xr, elapsed, s)
  const visible = clipCity
    ? visibility(world, rig, camera, xr ? renderer.xr.getCamera().cameras : null)
    : null
  fidelity(x, z, walk, lite, false, view.dist, xr && eco, visible)
}
function rebuild(compact = true) {
  let model = cityModel(c, s, mat, built, compact)
  modelChanged = true
  built = model.mesh
  blocks = model.blocks
  city.add(built)
  if (c.freight && !pier) {
    pier = terminal(mat)
    city.add(pier.mesh)
  }
  if (pier) pier.mesh.visible = !!c.freight
  let a = Object.values(c.map).find((b) => b.t === 'hall')
  if (hall !== a) {
    if (furniture && (hall?.x !== a.x || hall?.z !== a.z)) {
      world.remove(furniture)
      furniture.geometry.dispose()
      furniture = null
    }
    hall = a
    U.civic.value.set(a.x * L, a.z * L)
    boardsChanged = true
  }
  // World local coordinates also define the fixed solar shadow projection.
  shadowX = Infinity
  if (walk && ride === -1 && !valid(foot.x, foot.z)) enter('hall')
}
function refresh(rebuildCity = true, recalc = true) {
  if (recalc) s = assess(c)
  if (rebuildCity) rebuild()
  fleet.setup(c, s)
  layers()
  readouts()
  ui()
  vr?.refresh()
  save()
}
function layers() {
  if (map) {
    world.remove(map)
    map.geometry.dispose()
    map.material.dispose()
    map = null
  }
  grid.visible = !walk && (tool !== 'look' || layer !== 0)
  if (walk) return
  let task = project(c, s)
  const guiding = task?.valid && !task.ready && tool === task.request.type && !layer
  const activeLesson = lessonPin && !layer && tool === lessonPin.tool
  if (layer === 0 && !guiding && !activeLesson) return
  let b = new Batch()
  if (activeLesson) {
    const { x, z } = lessonPin
    for (const q of [-1, 1]) {
      b.floor(x * L + q * 10.3, 0.56, z * L, 2.8, 23.4, 0xffc449)
      b.floor(x * L, 0.56, z * L + q * 10.3, 18.1, 2.8, 0xffc449)
    }
    b.floor(x * L, 0.64, z * L, 5.4, 15, 0xffefcc)
    b.floor(x * L, 0.64, z * L, 15, 5.4, 0xffefcc)
  }
  if (guiding) {
    const l = task.request
    let h = Math.max(0.35, ...(blocks.get(key(l.x, l.z)) || []).map((b) => b.h + 0.6))
    b.floor(l.x * L, h, l.z * L, 21, 21, 0xff6a9c)
    for (const [i, lot] of task.sites.entries()) {
      const chosen = proposal && lot.x === proposal.x && lot.z === proposal.z
      b.floor(
        lot.x * L,
        0.38,
        lot.z * L,
        chosen ? 23 : 20,
        chosen ? 23 : 20,
        chosen ? 0x7bc5ff : i ? 0x25edc2 : 0xffca48
      )
    }
  }
  if (serviceType(layer)) serviceOverlay(b, c, s, serviceType(layer), blocks, sel)
  else if (layer === 9) cargoLayer(b, c, s, freightFile().q)
  else if (layer === 8) busOverlay(b, c, s)
  else if (layer === 7) {
    for (const t of s.tracks) {
      const length = t.len * L
      b.floor(
        ((t.a.x + t.b.x) * L) / 2,
        t.dx ? 12.1 : 19.1,
        ((t.a.z + t.b.z) * L) / 2,
        t.dx ? length - 2 : 8,
        t.dx ? 8 : length - 2,
        Number.parseInt(sectionTint(t).slice(1), 16)
      )
    }
  } else if (layer !== 0)
    for (let [k, a] of Object.entries(c.map)) {
      let m = s.info[k],
        color
      if (layer === 1) color = new T.Color(types[a.station ? 'rail' : a.t][3])
      else if (layer === 2) {
        if (a.t !== 'road') continue
        color = new T.Color(streetColor(m))
        if (a.arterial) b.floor(a.x * L, 0.29, a.z * L, 8, 8, 0x105686)
        if (sel?.x === a.x && sel?.z === a.z) {
          for (const u of [-11.5, 11.5]) {
            b.floor(a.x * L + u, 0.31, a.z * L, 1, 24, 0xffffff)
            b.floor(a.x * L, 0.31, a.z * L + u, 24, 1, 0xffffff)
          }
        }
      } else if (layer === 6) color = new T.Color(m.ok ? 0x47e6bb : 0xfd694c)
      else {
        let v = layer === 3 ? limit(m.value / 67) : layer === 4 ? m.pollution : m.rail
        color = new T.Color(layer === 3 || layer === 5 ? 0x486fb0 : 0x36e4a4).lerp(
          new T.Color(layer === 3 || layer === 5 ? 0xffdb65 : 0xfe4124),
          v
        )
      }
      let h = Math.max(0.24, ...(blocks.get(k) || []).map((b) => b.h + 0.4))
      b.floor(a.x * L, h, a.z * L, 22, 22, color.getHex())
    }
  if (!b.pos.length) return
  let g = b.geo(),
    A = g.attributes.tint,
    cols = []
  for (let i = 0; i < A.count; i++) {
    let p = new T.Color(A.getX(i), A.getY(i), A.getZ(i)).convertSRGBToLinear()
    cols.push(p.r, p.g, p.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  map = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.77,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide
    })
  )
  map.renderOrder = 45
  world.add(map)
}
function groundHit(rc, roof = false) {
  let p = rc.ray.intersectPlane(ground, vec)
  if (!p) return null
  let x = p.x,
    z = p.z
  if (roof) {
    let found = rc
      .intersectObjects(
        built.children.filter((m) => m.visible),
        false
      )
      .find((a) => a.point.y > 0.08)
    if (found) {
      x = found.point.x
      z = found.point.z
    }
  }
  return { x: Math.round(x / L), z: Math.round(z / L), wx: x, wz: z }
}
function point(e, roof = false) {
  ray.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }, camera)
  return groundHit(ray, roof)
}
let bid = null,
  bidLocked = false,
  drawBid
function bidPanel() {
  const e = $('#bid')
  e.hidden = !bid || xr
  if (!e.hidden) {
    e.classList.toggle('locked', bidLocked)
    e.innerHTML = bidHTML(bid, bidLocked)
  }
}
function cancelBid() {
  if (!bid) return
  bid = null
  bidLocked = false
  drawBid(null)
  bidPanel()
  mark(null)
}
function proposeLots(a, b, locked = true, mode = 'auto') {
  if (!a || !b || plan || walk || !plannable(tool)) return false
  if (
    bid &&
    bid.mode === mode &&
    bid.a.x === a.x &&
    bid.a.z === a.z &&
    bid.b.x === b.x &&
    bid.b.z === b.z &&
    bid.t === tool
  ) {
    if (locked !== bidLocked) {
      bidLocked = locked
      bidPanel()
    }
    return true
  }
  const calc = survey(c, tool, a, b, mode)
  if (!calc) return false
  if (tab) panel('')
  bid = calc
  bidLocked = locked
  $('#notice').hidden = true
  mark(null)
  drawBid(bid)
  bidPanel()
  return true
}
function handleBid(mode) {
  if (!bid) return
  if (mode === 'cancel') return cancelBid()
  if (mode !== 'apply') return proposeLots(bid.a, bid.b, true, mode)
  if (!bid.valid || !bidLocked) return
  const price = bid.cost
  const previous = JSON.stringify(c)
  const was = c.request && project(c, s)?.ready
  const applied = applySurvey(c, bid)
  cancelBid()
  if (!applied) return notify(tr('工事条件が変わりました。もう一度指定してください'))
  remember(previous)
  refresh()
  if (!postedLetter(was)) notify(tr('計画どおり着工しました　') + cash(price))
}
function postedLetter(was) {
  if (!c.request || was || !project(c, s)?.ready) return false
  proposal = null
  pick('look')
  if (xr) vr.openLetters()
  else panel('letters')
  notify(tr('目標に届いたよ！ おうちへ知らせに行こう。'))
  return true
}
function mark(p) {
  hover = p
  if (!p && walk && !xr) hideTarget()
  if (!p || walk || bid || !land(p.x, p.z)) {
    highlight.visible = false
    return
  }
  const { x, z } = p
  highlight.visible = true
  highlight.position.set(x * L, 0.18, z * L)
  highlight.material.color.set(
    typeof quote(c, x, z, tool) === 'string' ? '#fb7154' : tool === 'look' ? '#d2fff1' : types[tool][3]
  )
}
let works,
  streetId,
  roadsOffset = 0,
  roadsFilter = false
function roadOffer(id) {
  if (works?.s !== s || works.id !== id) works = { id, s, quote: roadQuote(c, s, id) }
  return works.quote
}
function roadApprove(q) {
  if (!q || works?.s !== s || q !== works.quote || (!q.restore && q.cost > c.money)) {
    notify(tr('工事内容と資金を確認してください'))
    return false
  }
  const before = JSON.stringify(c)
  if (!commitRoad(c, q)) return false
  remember(before)
  if (!xr) tab = 'traffic'
  refresh()
  notify(q.restore ? tr('通常の道路に戻しました') : tr('道路を改良しました'))
  return true
}
function roadMap(q) {
  if (!q) return
  if (walk) leave()
  pick('look')
  layer = 2
  sel = { x: q.lot.x, z: q.lot.z }
  if (xr) vr.focusRoad(sel.x * L, sel.z * L)
  else Object.assign(view, { x: sel.x * L, z: sel.z * L, pitch: 0.84, dist: 205 })
  layers()
  ui()
}
function remember(previous = JSON.stringify(c)) {
  undo.push(previous)
  if (undo.length > 20) undo.shift()
}
function act(p) {
  if (bid) return
  if (tab === 'plan') return notify(tr('先に施策を決裁するか閉じてください'))
  if (!p) return
  let { x, z } = p
  if (tool === 'look') {
    if (!land(x, z)) return
    sel = { x, z }
    const type = serviceType(layer),
      a = at(c, x, z),
      m = s.info[key(x, z)]
    if (type) {
      layers()
      if ((a?.t === type && m?.ok) || viable(c, s, x, z)) return openServices(type, sel)
      if (xr && m?.[type])
        return vr.message(
          types[type][0] +
            '　' +
            m[type].served +
            ' / ' +
            m[type].need +
            '　' +
            (m[type].reachable ? (m[type].served < m[type].need ? tr('定員待ち') : tr('利用可')) : tr('圏外'))
        )
    }
    if (!xr) panel('inspect')
    else if (at(c, x, z)?.t === 'power') return openGrid(key(x, z))
    else if (
      at(c, x, z)?.t === 'road' &&
      (s.info[key(x, z)].ok || at(c, x, z).arterial) &&
      key(x, z) !== gate
    )
      vr.openRoad(key(x, z))
    else vr.message(inspectText())
    if (layer === 2) layers()
    return
  }
  const cost = quote(c, x, z, tool)
  if (typeof cost === 'number') {
    remember()
    const was = c.request && project(c, s)?.ready
    build(c, x, z, tool)
    const shown = lessonPin && lessonPin.tool === tool && lessonPin.x === x && lessonPin.z === z
    lessonPin = null
    if (shown) tool = 'look'
    refresh()
    if (shown) {
      $('#notice').hidden = true
      mark(null)
      if (xr) vr.diaryPage()
      else panel('diary')
      return true
    }
    if (postedLetter(was)) return true
    mark(p)
    let m = s.info[key(x, z)]
    notify(
      m && !m.ok
        ? tr('未接続です。西の市外道路までつないでください')
        : tool === 'rail' && !s.tracks.some((t) => [t.a, t.b].includes(at(c, x, z)))
          ? tr('直線道路上にもう1駅設置すると開通します')
          : zoned(tool) || tool === 'up'
            ? tr('区画を指定しました。月末に開発を判定します')
            : types[tool][0] + tr('　完了')
    )
    return true
  } else notify(cost)
}
function pick(t) {
  lessonPin = null
  cancelBid()
  proposal = null
  if (tab === 'plan') panel('')
  tool = t
  tab = ''
  sel = null
  layers()
  ui()
  vr?.refresh()
  if (t !== 'look') tip(t)
}
function tip(t) {
  let el = $('#tip'),
    [title, cost, , color, desc] = types[t]
  el.hidden = t === 'look' && !showTip
  el.innerHTML =
    '<b style="color:' +
    color +
    '">' +
    title +
    (cost ? '　' + cash(cost) + (t === 'up' ? (lang === 'ja' ? '〜' : '+') : '') : '') +
    '</b>' +
    desc +
    (zoned(t) ? '　·　' + tr('ドラッグで範囲を指定') : '')
}
function inspectText() {
  if (!sel) return ''
  let a = at(c, sel.x, sel.z),
    m = s.info[key(sel.x, sel.z)]
  if (!a) return tr('空き地　道路沿いから開発できます')
  return (
    types[a.station ? 'rail' : a.t][0] +
    '　' +
    (m.ok ? tr('地価 ') + cash(m.value) + (lang === 'ja' ? '　' : ' · ') : tr('未接続　')) +
    (zoned(a.t)
      ? a.n + ' / ' + cap(a) + tr(' 人')
      : a.t === 'road'
        ? tr('通勤車両 ') + num(m.flow) + tr(' 台')
        : a.t === 'bus'
          ? tr('乗降客 ') + (m.busUsers || 0) + tr('人')
          : tr('緑地 ') + pct(m.green))
  )
}
function valid(x, z) {
  let X = Math.round(x / L),
    Z = Math.round(z / L)
  if (c.freight && x >= 155.56 && z >= 180) return dockPath(x, z)
  if (x > 179.42 && x < 221.4 && Math.abs(z) < 38.53) {
    if (x > 186.4 && x < 198.7 && Math.abs(z) < 3.62) return false
    if (x < 180.5 && Math.abs(z) > 11.58) return false
    if (Math.abs(x - 201) < 6.64 && Math.abs(Math.abs(z) - 30) < 5) return false
    return true
  }
  if (!land(X, Z)) return false
  for (let [u, v] of [
    [x - 0.37, z],
    [x + 0.37, z],
    [x, z - 0.37],
    [x, z + 0.37]
  ])
    if (!land(Math.round(u / L), Math.round(v / L))) return false
  return !(blocks.get(key(X, Z)) || []).some(
    (b) => Math.abs(x - b.x) < b.w + 0.29 && Math.abs(z - b.z) < b.d + 0.29
  )
}
function teleport(x, z) {
  if (!valid(x, z)) {
    notify(tr('道や広場など、空いている場所を指定してください'))
    return false
  }
  ride = -1
  foot.x = x
  foot.z = z
  return true
}
function enter(which) {
  if (tab === 'diary') $('#notice').hidden = true
  lessonPin = null
  cancelBid()
  trail = null
  if (tab === 'plan') panel('')
  let X = hall.x * L,
    Z = hall.z * L
  const options = {
    hall: [X, Z + 17.68, 0],
    office: [X - 3.75, Z - 2.36, -0.775],
    gallery: [X - 4.99, Z - 3.98, 1.454],
    seat: [X + 0.45, Z - 6.54, 3.09],
    bay: [184, 10, -0.85],
    dock: [218, 10, -pi / 2],
    festival: [216.3, -10.8, -pi / 2],
    wharf: [185.86, 194.2, -2.35],
    marina: [185, -20, -pi / 2],
    shops: [L * 3 + 9.7, 36, -0.87],
    lobby: [X, Z + 6.4, 0],
    miniature: [X + 4.27, Z + 5.62, -0.77]
  }
  let [x, z, yaw] = options[which] || [which.x * L, which.z * L + 11.3, 0]
  if (typeof which === 'object' && at(c, which.x, which.z)?.t === 'road') {
    const sidewalk = sidewalkExit(c, { x, z: which.z * L + 3, yaw }, valid)
    if (sidewalk) ({ x, z, yaw } = sidewalk)
  }
  if (!valid(x, z)) {
    if (typeof which === 'string') {
      if (which === 'hall') return enter('lobby')
      return notify(tr('その場所は建設済みです。別の場所を選んでください'))
    }
    let spot = [
      [0, 0],
      [0, 10.9],
      [10.9, 0],
      [0, -10.9],
      [-10.9, 0]
    ].find(([u, v]) => valid(which.x * L + u, which.z * L + v))
    if (!spot) return notify(tr('付近に歩ける場所がありません'))
    x = which.x * L + spot[0]
    z = which.z * L + spot[1]
  }
  unload()
  walk = true
  ride = -1
  tab = ''
  held = {}
  foot = {
    x,
    z,
    yaw,
    pitch:
      which === 'festival'
        ? 0.468
        : which === 'wharf'
          ? 0.253
          : which === 'miniature'
            ? -0.228
            : which === 'hall'
              ? 0.206
              : which === 'lobby'
                ? 0.16
                : which === 'seat'
                  ? -0.144
                  : 0
  }
  if (which === 'gallery') foot.pitch = 0.096
  mark(null)
  layers()
  ui()
  vr?.change()
}
function leave() {
  trail = null
  unload()
  if (tab === 'plan') panel('')
  walk = false
  ride = -1
  tab = ''
  held = {}
  document.exitPointerLock?.()
  layers()
  ui()
  vr?.change()
}
let vehicle = null,
  showInterior
const loops = { car: new Audio(window.files.car), rail: new Audio(window.files.rail) }
for (let a of Object.values(loops)) {
  a.loop = true
  a.preservesPitch = false
  a.volume = 0
}
function unload() {
  feedback.stop()
  finishShow()
  vehicle = null
  ride = -1
  for (let a of Object.values(loops)) a.pause()
}
function board(v) {
  if (!v) return notify(tr('乗車できる道路や鉄道が見つかりません'))
  if (tab === 'plan') panel('')
  unload()
  trail = null
  vehicle = v
  walk = true
  ride = v.index ?? -2
  held = {}
  tab = ''
  desk = false
  foot = {
    x: v.x,
    z: v.z,
    yaw: v.kind === 'car' ? 0.062 : v.kind === 'rail' ? -1.08 : 0,
    pitch:
      v.kind === 'crane'
        ? -0.388
        : v.kind === 'car'
          ? -0.222
          : v.kind === 'wheel'
            ? -0.16
            : v.kind === 'boat'
              ? -0.054
              : -0.032
  }
  feedback.start(v, mute)
  const a = loops[v.kind]
  if (a) a.volume = 0
  if (a && !mute) a.play().catch(() => {})
  mark(null)
  layers()
  ui()
  vr?.change()
}
function originate() {
  return vehicle || (walk ? foot : { x: 0, z: 0 })
}
function train(i = 0) {
  board(railTrip(s, originate(), i))
}
function travel(from, to) {
  board(itinerary(s, from, to))
}
function changeTrain() {
  const next = transfer(vehicle)
  if (next) board(next)
}
function drive() {
  board(findCar(c, s, walk ? originate() : { x: hall.x * L, z: hall.z * L + 16 }))
}
function startGuide(offer, v = vehicle) {
  if (!v || v.kind !== 'car' || !assist(c, v, offer)) return notify(tr('目的地への道路を確認してください。'))
  const trip = trail
  board(v)
  if (trip?.id === 'car') trail = trip
  ui()
}
function cancelGuide() {
  if (!vehicle?.guide) return
  release(vehicle)
  tab = ''
  ui()
  vr?.change()
}
function disembark() {
  const v = vehicle
  if (!v) return
  if (v.kind === 'crane') return enter('wharf')
  if (v.kind === 'boat') return enter('dock')
  if (v.kind === 'wheel') return enter('bay')
  if (v.kind === 'rail' && v.clock > 0 && !v.arrived) {
    v.exit = !v.exit
    notify(v.exit ? tr('次の駅で降ります') : tr('降車予約を解除しました'))
    return
  }
  if (v.kind === 'car' && Math.abs(v.speed) > 0.5) {
    v.stop = true
    return
  }
  let x = v.x,
    z = v.z,
    angle = v.yaw
  const dx = v.kind === 'car' ? Math.cos(angle) : v.dz,
    dz = v.kind === 'car' ? -Math.sin(angle) : v.dx
  const pavement = v.kind === 'car' && sidewalkExit(c, v, valid)
  if (pavement) ({ x, z, yaw: angle } = pavement)
  let off = pavement ? 0 : v.kind === 'car' ? 3.55 : 9
  for (let n of [1, -1, 0]) {
    let X = x + n * off * dx,
      Z = z + n * off * dz
    if (valid(X, Z)) {
      unload()
      trail = null
      foot = { x: X, z: Z, yaw: angle, pitch: 0 }
      tab = ''
      held = {}
      ui()
      vr?.change()
      return
    }
  }
  enter('hall')
}
function steer(dt, input) {
  let v = vehicle
  if (!v) return
  if (v.kind === 'crane') {
    const result = craneStep(v, dt)
    if (result === 'complete') {
      c.freight.shifts = Math.min(99999, (c.freight.shifts || 0) + 1)
      save()
      if (!mute) ringBell()
      ui()
      vr?.refresh()
    }
    return
  }
  if (v.kind === 'car') {
    const x = v.x,
      z = v.z
    const controls = v.stop || tab === 'navigator' ? { brake: true } : input
    if (v.guide) assistStep(v, dt, controls, elapsed, fleet.vehicles())
    else carStep(v, c, dt, controls)
    if (trail?.id === 'car') trail.distance += Math.hypot(x - v.x, z - v.z)
    if (v.stop && Math.abs(v.speed) < 0.04) disembark()
  } else if (v.kind === 'wheel') {
    wheelStep(v, dt)
  } else if (v.kind === 'boat') {
    sail(v, dt)
  } else {
    const arrived = v.arrived
    railStep(v, dt)
    if (arrived !== v.arrived) {
      ride = v.index
      ui()
      vr?.refresh()
    }
    if (v.exit && v.arrived && v.door > 0.99) disembark()
  }
  if (!vehicle) return
  foot.x = v.x
  foot.z = v.z
  if (v.hold !== undefined) return
  let a = loops[v.kind],
    car = v.kind === 'car',
    k = limit(Math.abs(v.speed) / 14)
  const dynamics = feedback.step(
    dt,
    input,
    mute,
    xr ? renderer.xr.getSession() : null,
    xr ? vr.vibration() : 0
  )
  if (!mute && dynamics) {
    const level = car ? 0.16 + 0.29 * k + 0.11 * dynamics.load : 0.56 * Math.min(1, k * 3.1)
    a.volume += (level - a.volume) * (1 - Math.exp(-dt * 13))
    const pitch = car ? 0.67 + dynamics.rpm / 5800 + 0.12 * k : 0.72 + 0.46 * k
    if (Math.abs(a.playbackRate - pitch) > 0.014) a.playbackRate = pitch
  }
}
function drivingPose() {
  return vehicle ? vehiclePose(vehicle) : null
}
function chairView() {
  return Math.abs(foot.x - hall.x * L - 0.45) < 0.36 && Math.abs(foot.z - hall.z * L + 6.56) < 0.35
}
function atPort() {
  return !!(
    walk &&
    !vehicle &&
    c.freight &&
    ((Math.abs(foot.x - 144) < 13 && Math.abs(foot.z - 192) < 13) ||
      (foot.x >= 155.56 && dockPath(foot.x, foot.z)))
  )
}
function place() {
  let dx = foot.x - hall.x * L,
    dz = foot.z - hall.z * L
  desk = Math.abs(dx) < 9.5 && dz < -0.55 && dz > -9
  if (vehicle) {
    desk = false
    const progress =
      trail?.id === 'car'
        ? tr('スタンプまで ') + Math.max(0, Math.ceil(driveLength - trail.distance)) + ' m　'
        : ''
    if (vehicle.kind === 'crane') return craneCaption(vehicle, xr)
    return progress + caption(vehicle, xr)
  }
  if (showClock)
    return showClock.over
      ? tr('フィナーレ　もう一度遊ぼう')
      : xr
        ? tr('右トリガーで花火　A で終了')
        : tr('Space で花火　F で終了')
  if (modelTarget?.action === 'duck') return invite(xr)
  if (modelTarget?.action)
    return (
      (modelTarget.action === 'charter'
        ? charterTitle()
        : modelTarget.action === 'diary'
          ? missionName(c)
          : modelTarget.action === 'letters'
            ? tr('ベルで街の手紙を開く')
            : modelTarget.action === 'album'
              ? tr('スタンプ旅')
              : modelTarget.action === 'rail'
                ? tr('鉄道の混雑')
                : tr('政策試算')) + (xr ? tr('　右トリガーで開く') : tr('　クリックで開く'))
    )
  if (trail?.start && !modelTarget)
    return stampHints()[trail.id] + '　' + Math.ceil(Math.hypot(foot.x - trail.x, foot.z - trail.z)) + ' m'
  const park = nearbyPark()
  if (park) return pondPrompt(park, xr)
  if (desk)
    return Math.hypot(dx - 0.5, dz + 5) < 3.45
      ? tr('市長執務室　｜　机で市政を開く　') + (xr ? tr('A ボタン') : tr('E キー'))
      : tr('市長執務室　｜　窓側の机で市政を確認')
  if (insideLobby(hall, foot)) {
    if (modelTarget) {
      const m = modelTarget,
        a = at(c, m.x, m.z)
      return (
        (a ? types[a.station ? 'rail' : a.t][0] : tr('空き地')) +
        '　' +
        (m.x + 40) +
        '−' +
        (m.z + 26) +
        (xr ? tr('　右トリガーでこの区画へ') : tr('　クリックでこの区画へ'))
      )
    }
    return xr
      ? tr('街の模型　｜　建物を指して右トリガーで街の中へ')
      : tr('街の模型　｜　建物をクリックして街の中へ')
  }
  if (Math.abs(dx) < 9.5 && dz >= -0.55 && dz < 9)
    return tr('ロビー　｜　ベルで手紙を確認　左奥に執務室、右に街の模型')
  if (Math.abs(dx) < 9 && dz >= 9 && dz < 23)
    return (
      tr('市庁舎前　｜　中央の玄関から入れます　') +
      (xr ? tr('左スティックで移動') : tr('WASD で移動・ドラッグで見回す'))
    )
  let a = at(c, Math.round(foot.x / L), Math.round(foot.z / L))
  let msg =
    a?.t === 'road'
      ? tr('通勤車両 ') + num(s.info[key(a.x, a.z)].flow) + tr(' 台')
      : a
        ? inspectLocal(a)
        : tr('未開発地')
  if (atPort())
    return (
      tr('南ふ頭　｜　貨物の出荷予定 ') +
      s.cargo.loads +
      '　' +
      (xr ? 'A' : 'E') +
      '　' +
      (readyToLift(c) ? tr('クレーンで積み込み') : portTitle())
    )
  if (foot.x > 161 && Math.abs(foot.z) < 55) return tr('海岸遊歩道　｜　汐風線みなと公園駅前')
  return (
    (foot.x > 126 ? tr('みなと公園') : foot.x < -117 ? tr('西工業団地') : prefix() + tr('中央')) +
    '　｜　' +
    msg
  )
}
function inspectLocal(a) {
  let m = s.info[key(a.x, a.z)]
  return (
    types[a.t][0] +
    tr('　地価 ') +
    cash(m.value) +
    (lang === 'ja' ? '円　公害 ' : ' · Pollution ') +
    pct(m.pollution)
  )
}
function moveFoot(dx, dz) {
  if (ride !== -1) return
  if (!xr && (dx || dz)) hideTarget()
  if (valid(foot.x + dx, foot.z)) foot.x += dx
  if (valid(foot.x, foot.z + dz)) foot.z += dz
}
function move(dt) {
  let u = (held.KeyD || held.ArrowRight ? 1 : 0) - (held.KeyA || held.ArrowLeft ? 1 : 0),
    v = (held.KeyS || held.ArrowDown ? 1 : 0) - (held.KeyW || held.ArrowUp ? 1 : 0)
  if (vehicle) {
    steer(dt, { turn: u, gas: Math.max(-v, 0), reverse: Math.max(v, 0), brake: held.Space || held.ShiftLeft })
    return
  }
  let yaw = walk ? foot.yaw : view.yaw,
    d = (dt * (walk ? (held.ShiftLeft ? 5 : 2.68) : view.dist * 0.51)) / Math.max(1, Math.hypot(u, v))
  let dx = (Math.cos(yaw) * u + Math.sin(yaw) * v) * d,
    dz = (Math.cos(yaw) * v - Math.sin(yaw) * u) * d
  if (walk) moveFoot(dx, dz)
  else {
    view.x += dx
    view.z += dz
    view.yaw += dt * ((held.KeyE ? 1 : 0) - (held.KeyQ ? 1 : 0))
  }
}
function setCam() {
  let desired = vehicle ? 78 : walk ? 69 : 48
  camera.near = vehicle ? 0.04 : 0.14
  if (camera.fov !== desired) {
    camera.fov = desired
    camera.updateProjectionMatrix()
  }
  view.z = limit(view.z, -608, 608)
  view.x = limit(view.x, -940, 238)
  if (walk) {
    camera.position.set(foot.x, chairView() ? 1.39 : 1.72, foot.z)
    camera.rotation.set(foot.pitch, foot.yaw, 0, 'YXZ')
    if (vehicle) {
      camera.position.copy(drivingPose())
      camera.rotation.set(foot.pitch, vehicle.yaw + foot.yaw, 0, 'YXZ')
    }
  } else {
    const { x, z, yaw, dist, pitch } = view,
      r = Math.cos(pitch) * dist
    camera.position.set(x + r * Math.sin(yaw), dist * Math.sin(pitch) + 5, z + r * Math.cos(yaw))
    camera.lookAt(x, 5, z)
  }
  camera.updateMatrixWorld()
}
let trail = null,
  marker,
  updateSeats,
  wheelPhase = 0,
  sealTimer
function beginTrip(id) {
  if (id === 'stop') {
    trail = null
    panel('')
    ui()
    vr?.refresh()
    return
  }
  $('#collected').hidden = true
  let trip = excursion(c, s, hall, id)
  if (!trip) return
  if (trip.need) return notify(trip.need)
  if (id === 'car') {
    // Start facing a long paved stretch, even in a new town.
    let v =
      findCar(c, s, { x: hall.x * L, z: hall.z * L + 16 }, 3) ||
      findCar(c, s, { x: hall.x * L, z: hall.z * L + 16 })
    if (!v) return notify(tr('乗車できる道路や鉄道が見つかりません'))
    board(v)
  } else if (id === 'rail') train(0)
  else enter(trip.start)
  if (!walk) return
  trail = trip
  if (trip.start) {
    foot.yaw = Math.atan2(foot.x - trip.x, foot.z - trip.z)
    foot.pitch = -0.06
    vr?.change()
  }
  ui()
}
function stampTour() {
  marker(trail, walk && !vehicle, t)
  if (!trail || !walk || !goalReached(trail, c, foot, vehicle)) return
  const { id } = trail
  trail = null
  marker(null, false, t)
  if (addStamp(c, id)) {
    boardsChanged = true
    save()
  }
  ui()
  const label = stampTitles()[id] + tr('　スタンプ獲得！')
  if (xr) return vr.stamp(id, label)
  const toast = $('#collected')
  toast.innerHTML =
    '<img alt="" src="' +
    stampUrl(id) +
    '"><span><strong>' +
    label +
    '</strong><small>' +
    stampStatus(c) +
    '</small></span>'
  toast.hidden = false
  clearTimeout(sealTimer)
  sealTimer = setTimeout(() => (toast.hidden = true), 4200)
}
function takeCruise() {
  if (stampCount(c) < 6) return notify(tr('6個で遊覧船に乗れるよ！'))
  $('#collected').hidden = true
  board(launch())
}
function spinWheel() {
  if (stampCount(c) < rideThreshold) return notify(stampStatus(c))
  $('#collected').hidden = true
  board(wheelRide(wheelPhase))
}
function ui() {
  bidPanel()
  const entry = $('#diary')
  const q = journal(c, s)
  entry.hidden = !!vehicle
  entry.title = missionName(c) + ' (U)'
  entry.innerHTML =
    icon('Flag', 18) +
    '<span>' +
    missionName(c) +
    '</span>' +
    (q ? '<b>' + (q.complete ? '✓' : q.done + '/' + q.entries.length) + '</b>' : '')
  entry.classList.toggle('walking', walk)
  entry.classList.toggle('complete', !!q?.complete)
  $('#passport').innerHTML =
    icon('Stamp', 18) + '<span>' + tr('スタンプ旅') + '</span><b>' + stampCount(c) + '/6</b>'
  $('#passport').classList.toggle('walking', walk)
  $('#passport').classList.toggle('tracking', !!trail)
  $('#passport').title = tr('スタンプ旅') + ' (P)'
  const task = project(c, s)
  const mail = $('#mail')
  mail.innerHTML =
    icon('Mail', 18) +
    '<span>' +
    tr('街の手紙') +
    '</span>' +
    (task ? '<b>' + (task.ready ? tr('お知らせ') : types[task.request.type][0]) + '</b>' : '')
  mail.title = tr('街の手紙') + ' (M)'
  mail.classList.toggle('walking', walk)
  mail.classList.toggle('ready', !!task?.ready)
  const metric = (ic, label, n, u, cl = '') =>
    '<div class="metric"><small>' +
    icon(ic) +
    label +
    '</small><b class="' +
    cl +
    '">' +
    n +
    '<em>' +
    u +
    '</em></b></div>'
  $('#stats').innerHTML =
    metric('Users', tr('人口'), num(s.pop), tr('人')) +
    metric('Wallet', tr('資金'), cash(c.money), '', c.money < 0 ? 'minus' : '') +
    metric('ChartLine', tr('月間収支'), format(s.netCash), '', s.netCash >= 0 ? 'plus' : 'minus') +
    metric('Smile', tr('満足度'), s.happiness, '%')
  $('#stats').title = tr('市政・予算を開く')
  $('#control').innerHTML =
    '<button type="button" class="language" id="language" data-do="language" aria-label="' +
    tr('言語') +
    ' · ' +
    otherLanguage() +
    '">' +
    otherLanguage() +
    '</button>' +
    button('finance', 'ChartColumnIncreasing', tr('市政・予算 (B)')) +
    button('light', ['Sunset', 'Moon', 'Sun'][lightMode], tr('昼・夕景・夜景 (T)')) +
    button('audio', mute ? 'VolumeX' : 'Volume2', tr('環境音')) +
    button('save', 'Save', tr('セーブ・新規開発')) +
    button('help', 'CircleHelp', tr('操作ガイド (?)')) +
    '<button id="xr" title="' +
    tr('VRで開く') +
    '">' +
    icon('Glasses') +
    ' VR</button>'
  $('#walking').hidden = !walk
  $('#overview').hidden = walk
  $('#clock').innerHTML =
    '<div class="flex"><strong>' +
    now(c.m) +
    '</strong><small>' +
    (speed ? speed + '×' : tr('停止')) +
    '</small></div><div class="speeds flex">' +
    [0, 1, 3, 8]
      .map(
        (n) =>
          '<button data-speed="' +
          n +
          '" class="' +
          (speed === n ? 'sel' : '') +
          '" title="' +
          (n ? n + tr('倍速') : tr('停止')) +
          '">' +
          (n === 0 ? icon('Pause') : n === 1 ? icon('Play') : n + '×') +
          '</button>'
      )
      .join('') +
    '</div>'
  $('#goal').innerHTML =
    '<header>' +
    icon('Flag', 15) +
    (tr('都市目標') + '</header>' + '<b>') +
    (goals[c.medal]?.[0] || (c.charter?.won ? tr('認定都市') : charterTitle() + '　' + charterProgress(c))) +
    '</b>' +
    meter(
      c.medal === 4
        ? (c.charter?.run || 0) / 12
        : c.medal === 1
          ? s.happiness / 75
          : s.pop / [2500, 1, 4000, 6000, 1][c.medal]
    ) +
    '<div class="rci">' +
    ['r', 'c', 'i']
      .map(
        (k, i) =>
          '<div title="' +
          tr('需要 ') +
          pct(s.demand[i]) +
          '"><span>' +
          types[k][0] +
          '</span>' +
          meter(s.demand[i], types[k][3]) +
          '</div>'
      )
      .join('') +
    '</div>'
  $('#goal').title = tr('需要と都市目標　クリックで市政を確認')
  $('#maptools').innerHTML =
    button('north', 'Compass', tr('初期視点 (Home)')) +
    button('zoomIn', 'Plus', tr('拡大')) +
    button('zoomOut', 'Minus', tr('縮小')) +
    '<hr>' +
    button('layers', 'Layers', tr('表示レイヤー (L)')) +
    button('railway', 'TrainFront', tr('鉄道経営')) +
    button('back', 'Undo2', tr('同じ月の工事を戻す'))
  $('#legend').hidden = !layer
  $('#legend').innerHTML =
    '<b>' +
    layerNames[layer] +
    '</b><div>' +
    [
      '',
      tr('緑 住宅　青 商業　黄 工業'),
      tr('緑 空いている　赤 混雑'),
      tr('青 安い　黄 高い'),
      tr('緑 良好　赤 公害'),
      tr('青 圏外　黄 駅に近い'),
      tr('緑 接続　赤 未接続'),
      tr('緑 空席　黄 65%以上　赤 満員'),
      tr('白 停留所　緑 空席　黄 65%以上　赤 満員・運休'),
      tr('金 貨物　緑 集荷駅　青 路線'),
      serviceLegend(),
      serviceLegend()
    ][layer] +
    ('</div>' + '<button data-do="layer0">' + tr('表示を戻す') + '</button>')
  $('#tools').innerHTML = tools
    .map(
      (k, i) =>
        ([2, 5, 10, 12].includes(i) ? '<div class="sep"></div>' : '') +
        '<button data-tool="' +
        k +
        '" class="tool ' +
        (k === tool ? 'sel' : '') +
        '" style="--ic:' +
        types[k][3] +
        '">' +
        icon(toolIcons[i]) +
        '<span>' +
        types[k][0] +
        '</span></button>'
    )
    .join('')
  tip(tool)
  $('#feet').innerHTML = (
    showClock
      ? [
          ['flare', 'Sparkles', showClock.over ? tr('もう一度') : tr('花火を追加')],
          ['seafront', 'Eye', tr('視線を戻す')],
          ['endFest', 'Footprints', tr('花火を終了')],
          ['leave', 'Map', tr('上空へ')]
        ]
      : vehicle?.kind === 'crane'
        ? [
            ['off', 'Footprints', tr('降りる')],
            ['crane-left', 'Minus', tr('左へ')],
            ['crane-hook', 'Ship', vehicle.phase === 'complete' ? tr('もう一度') : tr('つかむ・置く')],
            ['crane-right', 'Plus', tr('右へ')],
            ['forward', 'Eye', tr('視線を戻す')],
            ['leave', 'Map', tr('上空へ')]
          ]
        : vehicle?.hold !== undefined
          ? [
              ['off', 'Footprints', tr('降りる')],
              ['hold', 'Pause', vehicle.hold ? tr('動かす') : tr('眺める')],
              ['light', ['Sunset', 'Moon', 'Sun'][lightMode], tr('昼・夕景・夜景')],
              ['forward', 'Eye', tr('視線を戻す')],
              ['leave', 'Map', tr('上空へ')]
            ]
          : vehicle
            ? [
                ['off', 'Footprints', tr('降りる')],
                vehicle.arrived && vehicle.change
                  ? ['transfer', 'TrainFront', tr('乗り換え')]
                  : ['ride', 'TrainFront', tr('行先')],
                vehicle.kind === 'car'
                  ? ['navigator', 'MapPinned', tr('カーナビ')]
                  : ['drive', 'Car', tr('運転')],
                ['forward', 'Eye', tr('視線を戻す')],
                ['leave', 'Map', tr('上空へ')]
              ]
            : [
                ['leave', 'Map', tr('上空へ')],
                ['hall', 'Landmark', tr('市庁舎')],
                ['miniature', 'Building2', tr('街の模型')],
                ['shops', 'Building2', tr('商店街')],
                ['bay', 'Trees', tr('海辺')],
                ['ride', 'TrainFront', tr('電車')],
                ['drive', 'Car', tr('運転')],
                ['pin', 'MapPinned', tr('定点視察')],
                ['seat', 'Landmark', tr('市長席')],
                ['plan', 'ChartColumnIncreasing', tr('政策試算')]
              ]
  )
    .map(([k, ic, txt]) => '<button data-do="' + k + '">' + icon(ic) + txt + '</button>')
    .join('')
  $('#spot').textContent = place()
  panel(tab, true)
}
function chart(i) {
  if (!c.history.length) return '<p>' + tr('月末から収支と人口の推移を記録します。') + '</p>'
  let a = c.history.map((v) => v[i]).concat([i === 0 ? s.pop : s.netCash]),
    min = Math.min(0, ...a),
    max = Math.max(1, ...a)
  let y = (v) => Math.round(66 - ((v - min) / (max - min)) * 61)
  return (
    '<svg viewBox="0 0 300 74" width="100%" height="74"><path stroke="#bdd8ea42" d="M0 ' +
    y(0) +
    'H300"/><polyline fill="none" stroke="#61e9cb" stroke-width="2.6" points="' +
    a.map((v, j) => [(j * 298) / Math.max(a.length - 1, 1), y(v)].join(',')).join(' ') +
    '"/></svg>'
  )
}
function stepper(k, label, val) {
  return (
    '<div class="row"><span>' +
    label +
    '</span><span><button data-do="dn' +
    k +
    '">−</button>　<b>' +
    val +
    '</b>　<button data-do="up' +
    k +
    '">＋</button></span></div>'
  )
}
let departure = null,
  offsetStop = 0
const stopPageSize = 6
function lineReport() {
  if (!s.tracks.length) return ''
  const list = busyFirst(s.tracks)
  return (
    '<h3>' +
    tr('朝の混雑　乗客 / 定員') +
    '</h3>' +
    row(tr('乗り換える通勤客'), s.changing + tr('人')) +
    row(tr('満員でほかの交通へ'), s.denied + tr('人')) +
    '<p>' +
    tr('区間ごとの定員は毎時の本数 × 34人。満員の区間があると一部の人はバスや車を使います。') +
    '</p>' +
    list
      .slice(0, 5)
      .map(
        (t) =>
          '<div class="sectionFlow"><span>' +
          station(t.a) +
          ' ↔ ' +
          station(t.b) +
          '</span><b style="color:' +
          sectionTint(t) +
          '">' +
          t.load +
          ' / ' +
          t.capacity +
          '</b></div>' +
          meter(occupancy(t), sectionTint(t))
      )
      .join('') +
    (list.length > 5 ? '<p>' + tr('混雑する上位5区間を表示しています。') + '</p>' : '') +
    pill('layer7', icon('TrainTrack') + tr('混雑区間を地図に表示'))
  )
}
let photoRequested = false,
  exhibit
async function frameCard() {
  if (cardState().busy) return
  if (!cardState().image) await selectCard(0, updateAlbum)
  const { image } = cardState()
  if (!image) return
  exhibit ??= framedPrint(world)
  exhibit.set(image)
  enter('gallery')
}
function updateAlbum() {
  if (xr) vr.refresh()
  else if (tab === 'cards') panel('cards', true)
}
function shutter() {
  if (photoRequested || cardState().busy) return
  photoRequested = true
  if (!xr) panel('cards')
}
function panel(k, steady = false) {
  if (plan && k !== 'plan') {
    plan = null
    probable = null
    speed = pausedSpeed
    queueMicrotask(ui)
  }
  tab = k
  let e = $('aside'),
    old = steady ? e.scrollTop : 0
  if (proposal && k !== 'sitePreview') {
    proposal = null
    layers()
  }
  e.hidden = !k
  if (!k) return
  let html = '',
    title = c.name,
    ic = 'Landmark'
  if (k === 'cards') {
    title = cardTitle()
    ic = 'Camera'
    html = cardHTML(pill)
  } else if (k === 'powerGrid') {
    title = gridTitle()
    ic = 'Zap'
    html = gridHTML(gridFile(), { row, pill, badge })
  } else if (k === 'services') {
    title = serviceTitle()
    ic = campus.type === 'hospital' ? 'Hospital' : 'School'
    html = serviceHTML(c, s, serviceFile(c, s, campus), { row, pill, meter, badge })
  } else if (k === 'festival') {
    title = festivalTitle()
    ic = 'Sparkles'
    html = festivalHTML(c, s, fair, { row, pill, meter, badge })
  } else if (k === 'diary' || k === 'courses') {
    title = k === 'courses' ? chapterTitle() : missionName(c)
    ic = 'Flag'
    html = k === 'diary' ? courseHTML(c, s, { pill, meter }) : shelfHTML(c, pill)
  } else if (k === 'navigator' && vehicle?.kind === 'car') {
    title = tr('カーナビ')
    ic = 'MapPinned'
    const list = drives(c, vehicle)
    html =
      '<p>' +
      tr('近くの道路から案内を開始します。ハンドルは自動。W で前進、離すと減速、Space でブレーキ。') +
      '</p>'
    if (vehicle.guide) html += pill('manual', tr('自分で運転する'))
    html += '<h3>' + tr('行き先を選ぶ') + '</h3>'
    html += list
      .map((a) =>
        pill(
          'driveTo@' + a.category,
          routeTitle(a) + ' <small>' + Math.ceil(endDistance(c, a.path)) + ' m</small>'
        )
      )
      .join('')
    if (!list.length) html += '<p>' + tr('目的地への道路を確認してください。') + '</p>'
  } else if (k === 'traffic') {
    title = tr('道路と渋滞')
    ic = 'Car'
    html = streetReport(c, s, { row, meter, pill }, roadsOffset, roadsFilter)
  } else if (k === 'roadquote') {
    const q = roadOffer(streetId)
    if (!q) return panel('traffic')
    title = tr('道路改良') + '　' + address(q.lot)
    ic = 'Car'
    html = proposalHTML(c, s, q, { row, pill })
  } else if (k === 'letters') {
    title = tr('街の手紙')
    ic = 'Mail'
    html = mailbox(c, s, pill, meter)
  } else if (k === 'sitePreview') {
    const task = project(c, s),
      site = chosenSite()
    if (!task || !site) return panel('letters')
    const type = task.request.type
    title = types[type][0] + '　' + address(site)
    ic = 'MapPinned'
    html =
      '<p>' +
      tr('青が選んだ場所です。工事を始める前に確認しましょう。') +
      '</p>' +
      row(tr('自宅からの利用しやすさ'), ratio(task.current) + ' → ' + ratio(site.access)) +
      '<div class="banner">' +
      impact(site) +
      '</div>' +
      row(tr('建設後の資金'), cash(c.money - types[type][1])) +
      row(tr('毎月の維持費'), cash(types[type][2])) +
      (type === 'bus' ? row(tr('運行費の変化'), cash(busRunChange(c, s, site), true)) : '') +
      '<p>' +
      tr('人数は現在の住民のうち、この施設を利用しやすくなる人の合計です。') +
      '</p>' +
      pill('authorize', tr('ここに建設する　') + cash(types[type][1])) +
      pill('sites', tr('別の場所を選ぶ'))
  } else if (k === 'thanks' && c.letters?.length) {
    const letter = c.letters.at(-1),
      info = stationery(letter.type)
    title = tr('お礼の手紙')
    ic = 'Mail'
    html =
      '<div class="paper" style="--stamp:' +
      info.color +
      '"><div class="sender"><span>' +
      icon(info.ic) +
      '</span>' +
      info.sender +
      '　·　' +
      address(letter) +
      '</div><b>' +
      info.thanks +
      '</b><small>' +
      now(letter.done) +
      '　' +
      ratio(letter.before) +
      ' → ' +
      ratio(letter.after) +
      '</small></div>' +
      pill('letters', tr('街の手紙を開く')) +
      pill('cancel', tr('街を歩く'))
  } else if (k === 'album') {
    title = tr('スタンプ旅')
    ic = 'Stamp'
    html = album(c, trail)
  } else if (k === 'trip') {
    ic = 'TrainFront'
    const { entries, total, origin } = tripChoices(s, originate(), departure, offsetStop, stopPageSize)
    title = origin ? tr('到着駅を選ぶ') : tr('出発駅を選ぶ')
    html = origin
      ? '<div class="banner">' +
        tr('出発　') +
        origin +
        '</div><p>' +
        tr('到着駅を選ぶと乗車します。直通はそのまま、乗り換え駅ではボタンを押して次の電車へ。') +
        '</p>'
      : '<p>' + tr('現在地に近い順に並んでいます。') + '</p>'
    html += entries
      .map(({ i, name, details }) => pill('stop-' + i, name + '<small>' + details + '</small>'))
      .join('')
    if (total > stopPageSize)
      html += row(
        1 + offsetStop + '–' + (offsetStop + entries.length) + ' / ' + total,
        (offsetStop ? '<button data-do="prevStop">←</button>' : '') +
          (offsetStop + entries.length < total ? '<button data-do="nextStop">→</button>' : '')
      )
    html += pill(origin ? 'planTrip' : 'ride', origin ? tr('出発駅を選び直す') : tr('ひと駅だけ乗る'))
  } else if (k === 'freight') {
    title = portTitle()
    ic = 'Ship'
    html = cargoPanel(c, s, freightFile(), { row, pill, meter, badge })
  } else if (k === 'lines') {
    title = tr('汐風線　乗車案内')
    ic = 'TrainFront'
    let list = connections(s, originate())
    html =
      '<p>' +
      tr(
        '近くの駅から順に表示しています。行き先を選ぶと車内に移動し、自動で発車します。走行中に「降りる」を押すと到着時に降ります。'
      ) +
      '</p>' +
      (!list.length
        ? '<p>' + tr('直線道路上に駅を2つ以上配置してください。') + '</p>'
        : pill('planTrip', icon('TrainTrack') + tr('出発駅・到着駅を選ぶ')) +
          '<h3>' +
          tr('ひと駅だけ乗る') +
          '</h3>') +
      list
        .slice(0, 8)
        .map(({ a, b, d }, i) =>
          pill(
            'board' + i,
            station(a) + tr(' 発　') + station(b) + (tr(' 行き ') + '<small>') + Math.round(d) + ' m</small>'
          )
        )
        .join('')
  } else if (k === 'plan') {
    title = tr('市長決裁　政策試算')
    ic = 'ChartSpline'
    if (!plan) {
      pausedSpeed = speed
      speed = 0
      plan = { tax: c.tax.slice(), fare: c.fare, freq: c.freq, busFreq: c.busFreq }
      probable = forecast(c)
      queueMicrotask(ui)
    }
    const next = forecast(c, plan)
    html = '<p>' + tr('時計を止めています。現在の区画と供給計画のまま、今後12カ月を試算します。') + '</p>'
    html +=
      [tr('住宅税'), tr('商業税'), tr('工業税')].map((v, i) => stepper(i, v, plan.tax[i] + '%')).join('') +
      stepper('F', tr('片道運賃'), yen(plan.fare)) +
      stepper('N', tr('鉄道・毎時'), plan.freq + tr('本')) +
      stepper('B', tr('バス・毎時'), plan.busFreq + tr('本'))
    html += '<h3>' + tr('1年後　現状維持 / 改定案') + '</h3>'
    for (let [v, name, unit, sgn] of [
      ['pop', tr('人口'), tr('人'), 1],
      ['jobs', tr('雇用枠'), tr('人'), 1],
      ['sat', tr('満足度'), '%', 1],
      ['money', tr('資金'), '', 1],
      ['rail', tr('鉄道月収支'), '', 1],
      ['riders', tr('鉄道通勤'), tr('人'), 1],
      ...(c.freight
        ? [
            ['shipped', tr('貨物輸出・年計'), '', 1],
            ['freightNet', tr('港と貨物鉄道の収支'), '', 1]
          ]
        : []),
      ['bus', tr('バス月収支'), '', 1],
      ['byBus', tr('バス通勤'), tr('人'), 1],
      ['peak', tr('期間最大混雑度'), '%', -1],
      ['avgDelay', tr('朝の渋滞損失・月平均'), tr('分'), -1]
    ]) {
      let m = v === 'peak' ? 100 : 1
      html += row(
        name,
        (['money', 'rail', 'bus', 'freightNet'].includes(v) ? cash(probable[v]) : num(probable[v] * m)) +
          ' / ' +
          badge(
            ['money', 'rail', 'bus', 'freightNet'].includes(v) ? cash(next[v]) : num(next[v] * m) + unit,
            sgn * (next[v] - probable[v]) >= 0
          )
      )
    }
    if (next.low < 0 || next.supply < 1)
      html +=
        '<div class="banner">' +
        (next.low < 0 ? tr('期間中に資金がマイナスになります。') : '') +
        (next.supply < 1 ? tr('電力または水道が不足する見込みです。') : '') +
        '</div>'
    html += pill('approve', tr('この案で決裁する')) + pill('cancel', tr('変更せずに戻る'))
  } else if (k === 'pin') {
    ic = 'MapPinned'
    title = tr('定点視察')
    html =
      '<p>' +
      tr('今いる場所と景観の向き、周囲3区画の状態を記録します。開発後も同じ視点から比べられます。') +
      '</p>'
    if (walk && ride === -1)
      html += pill('mark', tr('今の地点を記録する　') + '<small>' + tr('直近3件') + '</small>')
    for (let [i, a] of (c.pins || []).entries()) {
      let current = district(c, s, a.x, a.z)
      html += '<h3>' + now(a.m) + '　' + (a.x + 40) + '−' + (a.z + 26) + (tr(' 地区') + '</h3>')
      for (let [j, l] of [
        tr('人口'),
        tr('雇用枠'),
        tr('最大混雑度'),
        tr('平均地価'),
        tr('住み心地'),
        tr('公害')
      ].entries())
        html += row(
          l,
          (j === 3 ? cash(a.d[j]) : num(a.d[j])) +
            ' / ' +
            (j === 3 ? cash(current[j]) : num(current[j])) +
            [tr('人'), tr('人'), '%', '', '%', '%'][j] +
            '　(' +
            (j === 3 ? format(current[j] - a.d[j]) : sign(current[j] - a.d[j])) +
            ')'
        )
      html += pill('visit' + i, tr('同じ視点に戻る'))
    }
  } else if (['budget', 'rail', 'city', 'buses'].includes(k)) {
    title = tr('市政と経営')
    html =
      '<div class="tabs">' +
      [
        ['city', tr('都市概況')],
        ['budget', tr('予算・税率')],
        ['rail', tr('汐風線')],
        ['buses', tr('バス')]
      ]
        .map(
          ([v, n]) => '<button class="' + (v === k ? 'sel' : '') + '" data-do="' + v + '">' + n + '</button>'
        )
        .join('') +
      '</div>'
    html += pill('plan', icon('ChartSpline') + tr('1年後の政策効果を試算'))
    if (k === 'city' || k === 'budget')
      html +=
        pill('cards', icon('Camera') + cardTitle() + '<small>0</small>') +
        pill('services', icon('School') + serviceTitle() + '<small>Y</small>') +
        pill('festival', icon('Sparkles') + festivalTitle() + '<small>G</small>')
    if (k === 'budget') {
      html +=
        '<h3>' +
        tr('月次予算　') +
        now(c.m) +
        '</h3>' +
        row(tr('税収'), cash(s.taxes)) +
        row(tr('鉄道運賃収入'), cash(s.fareIncome)) +
        row(tr('バス運賃収入'), cash(s.busIncome)) +
        (s.event ? row(tr('協賛・出店収入'), cash(s.event.sales)) : '') +
        (s.serviceCost ? row(tr('増築分の維持費'), format(-s.serviceCost)) : '') +
        row(
          tr('インフラ・施設維持費'),
          format(-s.expenses + s.railCost + s.busCost + s.cargo.cost + s.serviceCost)
        ) +
        row(tr('バス停・バス運行費'), format(-s.busCost)) +
        row(tr('駅・列車の運行費'), format(-s.railCost)) +
        (c.freight
          ? row(tr('輸出収入'), cash(s.cargo.sales)) + row(tr('港と貨物列車の費用'), format(-s.cargo.cost))
          : '') +
        row(tr('起債返済'), format(-s.debt)) +
        row(tr('差引'), badge(format(s.netCash), s.netCash >= 0)) +
        chart(1) +
        ('<h3>' +
          tr('税率の調整') +
          '</h3>' +
          '<p>' +
          tr('増税で税収は増えますが、翌月以降の需要が下がります。税率は5〜18%です。') +
          '</p>')
      html += [tr('住宅'), tr('商業'), tr('工業')]
        .map((v, i) => stepper(i, v + '　' + cash(s.revenue[i]), c.tax[i] + '%'))
        .join('')
      html +=
        '<h3>' +
        tr('地方債') +
        '</h3>' +
        (c.loan
          ? row(tr('返済残り'), c.loan + tr('カ月 × 180万'))
          : pill('debt', tr('4,000万円を調達　') + '<small>' + tr('24カ月 × 180万返済') + '</small>'))
      html += pill('freight', icon('Ship') + portTitle() + '<small>O</small>')
    } else if (k === 'buses') {
      html += busDashboard(c, s, { stepper, row, meter, badge, pill })
    } else if (k === 'rail') {
      html += pill('freight', icon('Ship') + portTitle() + '<small>O</small>')
      html +=
        '<h3>' +
        tr('高架鉄道　') +
        s.tracks.length +
        (tr(' 区間') + '</h3>') +
        row(tr('通勤利用'), num(s.riders) + tr('人')) +
        row(tr('みなと公園への観光客'), num(s.tourists) + tr('人')) +
        row(tr('月間運賃収入'), format(s.fareIncome)) +
        row(tr('維持・運行費'), format(-s.railCost)) +
        row(tr('営業収支'), badge(format(s.fareIncome - s.railCost), s.fareIncome >= s.railCost)) +
        ('<h3>' + tr('運行計画') + '</h3>') +
        stepper('F', tr('片道運賃'), yen(c.fare)) +
        stepper('N', tr('毎時の本数'), c.freq + tr('本')) +
        row(tr('道路の最大混雑度'), pct(s.traffic)) +
        lineReport() +
        ('<p>' +
          tr(
            '同じ直線道路の駅どうしがつながります。鉄道が交わる区画に駅を置くと通勤客が乗り換えられます。海辺の駅には観光客も訪れます。'
          ) +
          '</p>') +
        pill('stations', tr('駅の徒歩圏を表示')) +
        pill('ride', icon('TrainFront') + tr('電車に乗る'))
    } else {
      html +=
        '<div class="banner">' +
        s.issues.join('<br>') +
        '</div>' +
        row(tr('人口　直近24カ月'), num(s.pop) + tr('人')) +
        chart(0) +
        row(tr('空き地 / 陸地全体'), num(area - Object.keys(c.map).length) + ' / ' + num(area) + tr('区画')) +
        row(tr('観光需要 / 産業景気'), pct(s.climate.travel) + ' / ' + pct(s.climate.demand)) +
        row(tr('雇用枠 / 通勤者'), num(s.jobs) + ' / ' + num(s.trips)) +
        row(tr('バス / 鉄道で通勤'), num(s.byBus) + ' / ' + num(s.riders)) +
        row(tr('平均通勤距離'), s.commute + ' m') +
        row(tr('最大混雑度'), pct(s.traffic)) +
        pill('traffic', icon('Car') + tr('道路と渋滞') + '　<small>J</small>') +
        ('<h3>' + tr('供給と開発') + '</h3>')
      for (let [l, v, m] of [
        [tr('電力'), s.electric, s.power],
        [tr('上水道'), s.aqua, s.water]
      ])
        html += row(l, v + ' / ' + m) + meter(v / Math.max(1, m), m < v ? '#ffa17e' : 'var(--mint)')
      html +=
        row(tr('季節需要　電力 / 水道'), pct(s.climate.power) + ' / ' + pct(s.climate.water)) +
        pill('powerGrid', icon('Zap') + gridTitle() + '<small>X</small>') +
        row(tr('建設資材 / 月間供給'), c.stock + ' / +' + s.materials) +
        ('<p>' + tr('基礎輸入は毎月2、工業生産で追加。新築に2、建て替えに5・8・11消費します。') + '</p>') +
        pill('freight', icon('Ship') + portTitle() + '<small>O</small>') +
        pill('letters', icon('Mail') + tr('街の手紙を開く')) +
        pill('layers', icon('Layers') + tr('都市データを地図に表示')) +
        ('<h3>' + tr('都市目標　各1,000万円') + '</h3>') +
        goals.map(([l], i) => row(l, i < c.medal ? tr('達成') : i === c.medal ? tr('挑戦中') : '')).join('')
    }
  } else if (k === 'inspect' && sel) {
    const { x, z } = sel,
      a = at(c, x, z),
      m = s.info[key(x, z)]
    title = (a ? types[a.station ? 'rail' : a.t][0] : tr('空き地')) + '　' + (x + 40) + '−' + (z + 26)
    ic = 'ScanSearch'
    if (a) {
      html +=
        '<p>' +
        types[a.station ? 'rail' : a.t][4] +
        '</p>' +
        row(tr('市外との道路接続'), m.ok ? tr('接続済み') : badge(tr('未接続'), false))
      if (m.facility)
        html +=
          row(tr('この施設の利用 / 定員'), m.facility.used + ' / ' + m.facility.capacity) +
          pill('svc-here', a.wing ? tr('増築済み') : tr('増築を検討する'))
      for (const type of ['school', 'hospital'])
        if (m[type])
          html += row(
            types[type][0],
            m[type].served +
              ' / ' +
              m[type].need +
              '　' +
              (m[type].reachable
                ? m[type].served < m[type].need
                  ? tr('定員待ち')
                  : tr('利用可')
                : tr('圏外'))
          )
      if (zoned(a.t)) {
        let cost = quote(c, x, z, 'up')
        html +=
          row(tr('密度 / 開発上限'), a.l + ' / ' + (a.max || a.l)) +
          row(a.t === 'r' ? tr('入居者') : tr('雇用枠'), a.n + ' / ' + cap(a)) +
          meter(a.n / Math.max(1, cap(a))) +
          row(tr('入居・雇用の見込み'), m.target + tr(' 人')) +
          (a.l < (a.max || 0)
            ? '<p>' +
              tr('開発待ちです。供給率60%超と道路接続、資材') +
              (2 + a.l * 3) +
              (tr('が必要です。建て替え時は入居率56%以上、需要22%超も条件です。') + '</p>')
            : '')
        if (typeof cost === 'number') html += pill('upgrade', tr('開発上限を引き上げる　') + cash(cost))
      }
      if (a.t === 'road')
        html +=
          row(tr('通勤車両'), num(m.flow) + tr(' 台')) +
          row(tr('混雑度'), pct(m.cong || 0)) +
          ((m.ok || a.arterial) && key(x, z) !== gate
            ? pill('road@' + key(x, z), a.arterial ? tr('改良済み') : tr('道路改良を試算'))
            : '') +
          (a.station
            ? row(tr('乗降する通勤客'), (m.riders || 0) + tr('人')) +
              row(tr('乗り換える通勤客'), (m.transfers || 0) + tr('人'))
            : '')
      html += row(tr('地価'), cash(m.value)) + row(tr('住み心地'), pct(m.score))
      for (let [l, n] of [
        [tr('緑地'), 'green'],
        [tr('医療'), 'care'],
        [tr('教育'), 'edu'],
        [tr('公害'), 'pollution'],
        [tr('鉄道'), 'rail']
      ])
        html += row(l, pct(m[n])) + meter(m[n], n === 'pollution' ? '#ffa587' : 'var(--mint)')
    }
    if (a?.t === 'power') html += pill('grid-site', icon('Zap') + gridTitle())
    if (a && m.ok) html += pill('guideToSite', icon('Car') + tr('市庁舎から車で向かう'))
    html += pill('site', icon('Footprints') + tr('ここを歩く'))
  } else if (k === 'layers') {
    title = tr('地図の表示')
    ic = 'Layers'
    html =
      pill('traffic', icon('Car') + tr('道路と渋滞') + '　<small>J</small>') +
      layerNames.map((n, i) => pill('layer' + i, n + (i === layer ? '　✓' : ''))).join('')
  } else if (k === 'help') {
    title = tr('遊び方')
    ic = 'CircleHelp'
    html =
      '<p>' +
      tr(
        '左上の市名から「市名を変更」または N キーで街に名前を付けられます。まずは住宅用地を選び、道路に面した空き地をクリック。月末に着工して、翌月から住民が増えます。左上の棒は住宅・商業・工業の需要です。'
      ) +
      '</p>' +
      '<h3>' +
      tr('上空での操作') +
      '</h3>' +
      '<p>' +
      tr(
        '調査ツールでドラッグ、または WASD で移動。右ドラッグで回転と傾き、ホイールでズーム。道路・住宅・商業・工業はドラッグで一括見積もり。Enter で着工、Esc で中止。調査で地価や密度を確認できます。駅のある道路は駅、道路の順に撤去します。'
      ) +
      '</p>' +
      '<p>' +
      tr(
        'Space で一時停止、B で予算、L で地図、T で昼・夕景・夜景、H で表示切替、V で街歩き、Esc で戻る。工事の取り消しは同じ月の間だけです。'
      ) +
      '</p>' +
      '<h3>' +
      tr('歩く・市庁舎') +
      '</h3>' +
      '<p>' +
      tr(
        'WASD とドラッグで移動・見回し。Shift で早歩き。市庁舎の正面から入り、受付の左奥に進むと執務室です。執務室で E を押すと1年後の政策効果を試算。R で電車の行先選択、K で乗り換え、C で車の運転。W で加速、S で減速・後退、左右は A / D、Space はブレーキ。F で降車、G で視線を戻します。'
      ) +
      '</p>' +
      '<h3>' +
      'Quest 3S' +
      '</h3>' +
      '<p>' +
      tr(
        '左スティックで移動。右スティック左右で30°旋回、上下で模型の大きさを調整。右グリップで地図を切替。左トリガーで指した区画に降ります。右トリガーで決定、街歩き中は空き地へ移動。視察パネルから電車や車に乗れます。車は右トリガーで加速、左トリガーで減速・後退、左スティック左右で操舵、A で降車。A で市庁舎前に降りる、室内では市政を開く。B で上空へ。X でパネルを開閉。Y で停止・再開。'
      ) +
      '</p>' +
      pill('office', tr('市長執務室へ')) +
      pill('save', tr('セーブ・新規開発'))
  } else if (k === 'confirm' || k === 'borrow') {
    if (k === 'confirm' && !snap) return panel('save')
    title = k === 'borrow' ? tr('地方債を発行') : tr('現在の街を入れ替え')
    html =
      k === 'borrow'
        ? '<p>' +
          tr('4,000万を受け取り、毎月180万を24カ月間返済します。総返済額は4,320万です。') +
          '</p>' +
          pill('bond', tr('発行する'))
        : '<div class="banner">' +
          snap.name +
          '　' +
          now(snap.m) +
          '</div>' +
          row(tr('人口'), num(Object.values(snap.map).reduce((n, a) => n + (a.t === 'r' ? a.n : 0), 0))) +
          row(tr('資金'), cash(snap.money)) +
          row(tr('建設済み区画'), num(Object.keys(snap.map).length)) +
          row(tr('スタンプ旅'), stampCount(snap) + ' / 6') +
          row(tr('お礼の手紙'), num(snap.letters?.length || 0)) +
          '<p>' +
          tr('現在の自動保存が置き換わります。入れ替え前の街は復元用に1件保存します。') +
          '</p>' +
          pill('yes', tr('入れ替える'))
    html += pill('save', tr('キャンセル'))
  } else {
    title = tr('都市メニュー')
    html =
      pill('diary', icon('Flag') + missionName(c) + '<small>U</small>') +
      pill('language', tr('言語') + ' / ' + otherLanguage()) +
      pill('rename', icon('Landmark') + (tr('市名を変更　') + '<small>') + c.name + '</small>') +
      pill('city', icon('ChartLine') + tr('都市概況・予算・鉄道')) +
      pill('hall', icon('Landmark') + tr('市庁舎へ')) +
      pill('office', icon('Users') + tr('市長執務室へ')) +
      pill('pin', icon('MapPinned') + tr('定点視察')) +
      pill('help', icon('CircleHelp') + tr('操作ガイド')) +
      ('<h3>' + tr('このブラウザーに自動保存') + '</h3>')
    for (let i of [1, 2, 3]) {
      let v = get(i)
      html +=
        '<div class="row"><span>' +
        (v ? v.name + '　' + now(v.m) : tr('記録 ') + i) +
        '</span><span><button data-do="record' +
        i +
        ('">' + tr('保存') + '</button>' + ' ') +
        (v ? '<button data-do="load' + i + ('">' + tr('読込') + '</button>') : '') +
        '</span></div>'
    }
    if (get('backup')) html += pill('loadbackup', tr('入れ替え前に戻す'))
    html +=
      '<h3>' +
      tr('街を持ち運ぶ') +
      '</h3>' +
      '<div class="saveFiles">' +
      pill('downloadCity', icon('Download', 17) + tr('書き出す')) +
      pill('importCity', icon('Upload', 17) + tr('読み込む')) +
      '</div>' +
      '<p>' +
      tr('街の名前と進行状況を JSON に保存します。この端末の言語は変わりません。') +
      '</p>' +
      '<h3>' +
      tr('新しい街で始める') +
      '</h3>' +
      pill('fresh', tr('モデル都市から開発')) +
      pill('empty', tr('更地から開発　') + '<small>' + tr('市庁舎と市外道路のみ') + '</small>') +
      ('<details>' +
        '<summary>' +
        tr('クレジット') +
        '</summary>' +
        '<pre style="font-size:11px;white-space:pre-wrap;overflow-wrap:anywhere">') +
      $('#credits').innerHTML +
      '</pre></details>'
  }
  e.innerHTML = '<h2>' + icon(ic, 22) + title + button('close', 'X', tr('閉じる')) + '</h2>' + html
  e.scrollTop = old
}
function policy(id) {
  if (!plan) undo = []
  let obj = plan || c
  let step = id.startsWith('up') ? 1 : -1,
    k = id.slice(2)
  if (k === 'F') obj.fare = limit(obj.fare + step * 20, 80, 400)
  else if (k === 'B') obj.busFreq = limit(obj.busFreq + step, 1, 8)
  else if (k === 'N') obj.freq = limit(obj.freq + step, 1, 10)
  else obj.tax[+k] = limit(obj.tax[+k] + step, 5, 18)
  if (plan) return panel('plan', true)
  refresh(false)
}
function zoom(f) {
  view.dist = limit(view.dist * f, 58, 1670)
}
function back() {
  if (bid) return cancelBid()
  if (tab) return panel('')
  if (hide) {
    hide = false
    $('#ui').hidden = false
    return
  }
  if (walk) return leave()
  if (tool !== 'look') pick('look')
  else if (layer) {
    layer = 0
    layers()
    ui()
  }
}
function rollback() {
  if (bid) return cancelBid()
  if (plan) return panel('')
  if (undo.length) {
    lessonPin = null
    let { pins, stamps, request, letters, course, freight, map } = c
    c = JSON.parse(undo.pop())
    // Construction undo must leave earned awards and completed crane shifts intact.
    for (const k in map) if (map[k].ducks && c.map[k]?.t === 'park') c.map[k].ducks = map[k].ducks
    if (course) c.course = course
    if (c.freight && freight?.shifts) c.freight.shifts = freight.shifts
    c.pins = pins
    c.request = request
    c.letters = letters
    if (stamps) c.stamps = stamps
    refresh()
    notify(tr('工事を取り消しました'))
  } else notify(tr('今月の取り消せる工事はありません'))
}
let proposal = null
function chosenSite() {
  return proposal && project(c, s)?.sites.find((p) => p.x === proposal.x && p.z === proposal.z)
}
function letterMap(selection) {
  const task = project(c, s)
  if (!task?.valid || task.ready) return
  if (walk) leave()
  const house = task.request
  layer = 0
  pick(house.type)
  proposal = selection || null
  const x = selection ? selection.x : house.x,
    z = selection ? selection.z : house.z
  view.x = x * L
  view.z = z * L
  view.dist = selection ? 163 : 235
  view.pitch = 1.16
  view.yaw = -0.22
  layers()
  if (xr) vr.focusSite(x * L, z * L)
  else panel(selection ? 'sitePreview' : 'letters')
}
function handleLetter(k) {
  if (k === 'letters') return panel(tab === k ? '' : k)
  if (k.startsWith('accept-')) {
    if (!accept(c, s, k.slice(7))) return notify(tr('街が変わりました。手紙を選び直してください。'))
    save()
    return letterMap()
  }
  if (!c.request) return
  if (k === 'revoke') {
    delete c.request
    save()
    pick('look')
    if (xr) vr.openLetters()
    else panel('letters')
    return
  }
  if (k === 'sites') return letterMap()
  if (k.startsWith('preview-')) {
    const [x, z] = k.slice(8).split(',').map(Number)
    if (project(c, s)?.sites.some((p) => p.x === x && p.z === z)) return letterMap({ x, z })
  }
  if (k === 'authorize') {
    const site = chosenSite()
    if (!site || tool !== c.request.type || project(c, s).needPair) return
    return act(site)
  }
  if (k === 'deliver') {
    const task = project(c, s)
    if (!task.ready) return
    tool = 'look'
    enter(task.request)
    if (!walk || !meet(c, s, { x: Math.round(foot.x / L), z: Math.round(foot.z / L) })) return
    save()
    ui()
    $('#notice').hidden = true
    if (xr) vr.openLetters(true)
    else panel('thanks')
  }
}
// The desk keeps its own draft. It never changes a policy while previewing.
let harborDraft
function freightFile(reset = false) {
  if (reset || !harborDraft || harborDraft.city !== c)
    harborDraft = { city: c, choice: settings(c), repair: false }
  const a = harborDraft
  if (a.base !== s) {
    a.q = portQuote(c, s, a.choice, a.repair)
    a.changed =
      !c.freight || a.repair || a.choice.trains !== c.freight.trains || a.choice.reserve !== c.freight.reserve
    a.base = s
    a.year = null
  }
  return a
}
function freightAction(cmd) {
  const a = freightFile()
  if (cmd === 'game') {
    if (!readyToLift(c)) return notify(tr('累計100単位の出荷でクレーンに乗れます'))
    $('#notice').hidden = true
    return board({ ...craneShift(c.freight.shifts || 0), eye: new V(0, 1.5, 0) })
  }
  if (cmd === 'visit' && c.freight) return enter('wharf')
  if (cmd === 'map') {
    if (walk) leave()
    pick('look')
    layer = 9
    if (xr) vr.portOverview()
    else {
      const narrow = innerWidth < 1060
      Object.assign(view, {
        x: narrow ? 0 : 90,
        z: 90,
        dist: Math.max(449, (420 * innerHeight) / innerWidth),
        pitch: 0.84,
        yaw: 0.19
      })
      panel(narrow ? '' : 'freight')
    }
    layers()
    ui()
    return
  }
  if (cmd === 'confirm') {
    const old = JSON.stringify(c)
    if (!a.changed || !commitPort(c, a.q))
      return notify(tr('工事内容か資金が変わりました。見積もりを確認してください。'))
    remember(old)
    harborDraft = null
    refresh()
    notify(tr('貨物の計画を更新しました'))
    return
  }
  if (cmd === 'repair' || cmd === 'reset') {
    a.repair = cmd === 'repair'
    a.base = null
  } else if (cmd === 'compare') {
    a.year = portYear(c, a.q)
    if (speed && a.year) {
      pause(0)
      notify(tr('一時停止'))
    }
  } else {
    const [k, delta] = cmd.split('-')
    editSettings(a.choice, k, delta === 'more' ? 1 : -1)
    a.base = null
  }
  if (layer === 9) layers()
  if (xr) vr.refresh()
  else panel('freight', true)
}
let fair = { type: 0, summer: false }
let gridDraft = null
function gridFile() {
  if (!gridDraft || gridDraft.source !== s) gridDraft = gridSession(c, s, gridDraft?.id)
  return gridDraft
}
function openGrid(id = null, mode = 'current') {
  if (tab === 'plan') panel('')
  speed = 0
  gridDraft = gridSession(c, s, id, mode)
  if (xr) vr.openGrid()
  else {
    tab = 'powerGrid'
    ui()
  }
}
function gridAction(cmd) {
  if (cmd === 'site' && sel) return openGrid(key(sel.x, sel.z))
  if (cmd === 'close') return panel('city')
  const file = gridFile()
  if (!file.site) return
  if (cmd === 'prev' || cmd === 'next') {
    const n = file.list.length
    if (n > 1) openGrid(file.list[(file.index + n + (cmd === 'prev' ? -1 : 1)) % n][0])
  } else if (['current', 'compact', 'wind'].includes(cmd)) {
    openGrid(file.id, cmd)
  } else if (cmd === 'map') {
    const { x, z } = file.site
    if (walk) leave()
    pick('look')
    layer = 4
    sel = { x, z }
    if (xr) vr.focusRoad(x * L, z * L)
    else {
      panel('')
      Object.assign(view, { x: x * L, z: z * L, dist: 167, yaw: -0.487, pitch: 0.697 })
    }
    layers()
    ui()
  } else if (cmd === 'approve' && file.result && file.bid) {
    const previous = JSON.stringify(c)
    if (!refit(c, s, file.bid)) return notify(tr('工事内容と資金を確認してください'))
    remember(previous)
    refresh()
    notify(tr('発電所の改修が完了しました'))
  }
}
let campus = { type: 'school' }
function openServices(type = 'school', point = null, award = false, offset = 0) {
  if (tab === 'plan') panel('')
  speed = 0
  campus = { type, point, award, offset }
  if (xr) vr.openServices()
  else {
    tab = 'services'
    ui()
    panel('services')
  }
}
function serviceAction(cmd) {
  if (cmd === 'here' && sel) {
    const a = at(c, sel.x, sel.z)
    if (a?.t === 'school' || a?.t === 'hospital') return openServices(a.t, sel)
  }
  const d = serviceFile(c, s, campus)
  if (cmd === '0' || cmd === '1') return openServices(cmd === '1' ? 'hospital' : 'school')
  if (cmd === '2') return openServices(d.type, null, true)
  if (cmd === 'hall' && c.charter?.won) return enter('hall')
  if (cmd === 'next' && d.award && !bid && !plan) {
    speed = month = 0
    return tickMonth()
  }
  if (cmd === 'back') return openServices(d.type, null, false, d.offset)
  if (cmd === 'prev' || cmd === 'more') {
    const n = d.offset + (cmd === 'prev' ? -4 : 4)
    if (n >= 0 && n < d.options.length) return openServices(d.type, null, false, n)
    return
  }
  if (cmd.startsWith('site')) {
    const o = d.options[Number(cmd.slice(4))]
    if (!o) return
    if (o.kind !== 'expanded') return openServices(d.type, o, false, d.offset)
    return viewService(d.type, o)
  }
  if (cmd === 'map') return viewService(d.type, d.point)
  if (cmd === 'approve') {
    const before = JSON.stringify(c)
    if (!approveService(c, s, d.quote)) return notify(tr('工事内容と資金を確認してください'))
    remember(before)
    campus = { type: d.type }
    refresh()
    notify(tr('公共施設の工事が完了しました'))
  }
}
function viewService(type, point) {
  if (walk) leave()
  pick('look')
  layer = serviceLayer(type)
  const p = point || campus.options?.[0] || hall
  sel = point ? { x: point.x, z: point.z } : null
  if (xr) vr.focusService(p.x * L, p.z * L)
  else Object.assign(view, { x: p.x * L, z: p.z * L, pitch: 1.085, dist: point ? 290 : 442 })
  layers()
  ui()
  if (!xr) notify(tr('調査で道路沿いの空き地か施設を選ぶと試算できます'))
}
let spectacle,
  showClock = null
function setHarborLights() {
  if (lightMode === 2 && !spectacle) spectacle = fireworks(world, U.afterglow, U.time, U.eye)
  spectacle?.update(null, false, null, lightMode === 2)
}
function finishShow() {
  if (showClock) hush()
  showClock = null
  setHarborLights()
}
function startDisplay(type) {
  speed = 0
  if (!mute) primeSalute()
  if (!spectacle) spectacle = fireworks(world, U.afterglow, U.time, U.eye)
  spectacle.reset(type)
  showClock = { type, clock: 0, extra: 0, over: false, end: duration(type) + 2 }
  ui()
  if (xr) vr.stamp('bay', festivalTitle(), tr('右トリガーで花火　A で終了'), 3650)
}
function extraBurst() {
  if (!showClock) return
  if (showClock.over) return startDisplay(showClock.type)
  if (spectacle.bonus(showClock.clock)) {
    showClock.extra++
    showClock.end = Math.max(showClock.end, showClock.clock + 6.5)
  }
}
function endDisplay() {
  if (!showClock) return
  finishShow()
  ui()
  vr?.refresh()
}
function viewShow() {
  if (!c.festival?.last) return
  $('#notice').hidden = true
  enter('festival')
  startDisplay(c.festival.last.type)
}
function startForecast() {
  speed = 0
  fair = { type: c.festival?.booking?.type ?? c.festival?.last?.type ?? 0, summer: false, confirm: false }
}
function eventAction(cmd) {
  if (cmd === 'watch' && c.festival?.last) return viewShow()
  if (cmd === 'step' && c.festival?.booking) {
    if (bid || plan) return
    speed = month = 0
    return tickMonth()
  }
  if (c.festival?.booking) return
  if (['0', '1', '2'].includes(cmd)) fair.type = Number(cmd)
  if (cmd === 'date') {
    fair.summer = !fair.summer
    fair.projection = null
  }
  if (cmd === 'approve' && fair.confirm && fair.base === s && !eventQuote(c, s, fair).blocked) {
    if (bookEvent(c, s, fair.type, fair.summer)) {
      undo = []
      fair.confirm = false
      return refresh(false)
    }
  }
  fair.confirm = cmd === 'check' && !eventQuote(c, s, fair).blocked
  if (fair.confirm) pause(0)
  if (xr) vr.refresh()
  else panel('festival')
}
function courseAdvance() {
  const n = journal(c, s)?.next
  if (!n) return
  if (n.go === 'site' && n.site) {
    cancelBid()
    if (walk) leave()
    layer = 0
    pick(n.site.tool)
    lessonPin = n.site
    layers()
    const x = n.site.x * L,
      z = n.site.z * L
    if (xr) return vr.focusRoad(x, z)
    Object.assign(view, { x, z, yaw: -0.15, dist: 160, pitch: 0.824 })
    notify(tr('金色の枠を選んで着工します'))
    return
  }
  if (n.go === 'run') {
    if (tab === 'plan' || bid) return
    speed = 0
    month = 0
    tickMonth()
    return
  }
  if (n.go === 'game') return freightAction('game')
  if (xr) return vr.topic(n.go)
  action(n.go)
}
function action(k) {
  if (k.startsWith('bid-')) return handleBid(k.slice(4))
  if (!['language', 'light'].includes(k)) cancelBid()
  if (k === 'cards') return panel(tab === 'cards' ? '' : 'cards')
  if (k === 'frameCard') return frameCard()
  if (k === 'cardSave') return downloadCard()
  if (k === 'shoot') return shutter()
  if (k === 'cardNext') return selectCard(1, updateAlbum)
  if (k === 'powerGrid') return tab === 'powerGrid' ? panel('') : openGrid()
  if (k.startsWith('grid-')) return gridAction(k.slice(5))
  if (k === 'services') return tab === 'services' ? panel('') : openServices(serviceType(layer) || 'school')
  if (k === 'charter') return openServices('school', null, true)
  if (k.startsWith('svc-')) return serviceAction(k.slice(4))
  if (k === 'diary' || k === 'courses') return panel(tab === k ? '' : k)
  if (k === 'festival') {
    if (tab === 'festival') return panel('')
    if (tab === 'plan') panel('')
    startForecast()
    return panel('festival')
  }
  if (k === 'flare') return extraBurst()
  if (k === 'seafront' && showClock) {
    foot.x = 216.3
    foot.z = -10.8
    foot.yaw = -pi / 2
    foot.pitch = 0.468
    vr?.change()
    return
  }
  if (k === 'endFest') return endDisplay()
  if (k.startsWith('fest-')) return eventAction(k.slice(5))
  if (k === 'diary-next') return courseAdvance()
  if (k.startsWith('start-')) {
    snap = startCourse(k.slice(6))
    if (snap) askName(true)
    return
  }
  if (k === 'freight') {
    if (tab !== 'freight') freightFile(true)
    return panel(tab === k ? '' : k)
  }
  if (k.startsWith('crane-') && vehicle?.kind === 'crane') {
    const prev = vehicle.phase
    craneAction(vehicle, k.slice(6))
    if (prev === 'complete') ui()
    return
  }
  if (k.startsWith('port-')) return freightAction(k.slice(5))
  if (k === 'traffic') {
    if (tab !== 'roadquote') {
      roadsFilter = false
      roadsOffset = 0
    }
    return panel(tab === k ? '' : k)
  }
  if (['prevRoads', 'nextRoads', 'filterRoads'].includes(k)) {
    if (k === 'filterRoads') {
      roadsFilter = !roadsFilter
      roadsOffset = 0
    } else roadsOffset = Math.max(0, roadsOffset + (k === 'prevRoads' ? -6 : 6))
    return panel('traffic')
  }
  if (k.startsWith('road@')) {
    streetId = k.slice(5)
    return panel('roadquote')
  }
  if (k === 'commitRoad' && tab === 'roadquote') return roadApprove(roadOffer(streetId))
  if (k === 'roadMap' && tab === 'roadquote') return roadMap(roadOffer(streetId))
  if (k === 'downloadCity') return exportFile()
  if (k === 'importCity') return $('#cityfile').click()
  if (
    ['letters', 'revoke', 'sites', 'authorize', 'deliver'].includes(k) ||
    k.startsWith('accept-') ||
    k.startsWith('preview-')
  )
    return handleLetter(k)
  if (k === 'album') return panel(tab === k ? '' : k)
  if (k === 'cruise') return takeCruise()
  if (k === 'wheel') return spinWheel()
  if (k === 'light') return toggleLight()
  if (k === 'hold' && vehicle?.hold !== undefined) {
    vehicle.hold = !vehicle.hold
    ui()
    vr?.refresh()
    return
  }
  if (k.startsWith('tour-')) return beginTrip(k.slice(5))
  if (k === 'language') return switchLanguage()
  if (k === 'plan' || k === 'pin') return panel(tab === k ? '' : k)
  if (k === 'approve' && plan) {
    c.tax = plan.tax
    c.freq = plan.freq
    c.busFreq = plan.busFreq
    c.fare = plan.fare
    undo = []
    panel('budget')
    refresh(false)
    return notify(tr('政策案を決裁しました。今月から適用します'))
  }
  if (k === 'cancel') return panel('')
  if (k === 'mark' && walk) {
    let x = Math.round(foot.x / L),
      z = Math.round(foot.z / L)
    c.pins = [{ x, z, pose: { ...foot }, m: c.m, d: district(c, s, x, z) }, ...(c.pins || [])].slice(0, 3)
    save()
    return panel('pin')
  }
  if (k.startsWith('visit')) {
    let a = c.pins[+k.slice(-1)]
    if (!valid(a.pose.x, a.pose.z)) return notify(tr('建物があるため、この場所には戻れません'))
    enter('hall')
    foot = { ...a.pose }
    ui()
    return
  }
  if (['help', 'save', 'city', 'budget', 'rail', 'layers', 'buses'].includes(k))
    return panel(tab === k ? '' : k)
  if (['hall', 'bay', 'shops', 'office', 'lobby', 'seat', 'miniature'].includes(k)) return enter(k)
  if (k === 'site') return enter(at(c, sel.x, sel.z)?.t === 'hall' ? 'hall' : sel)
  if (k === 'transfer') return changeTrain()
  if (k === 'nextStop' || k === 'prevStop') {
    offsetStop += stopPageSize * (k === 'prevStop' ? -1 : 1)
    return panel('trip')
  }
  if (k === 'planTrip' || k.startsWith('stop-')) {
    offsetStop = 0
    if (k === 'planTrip') departure = null
    else if (departure == null) departure = +k.slice(5)
    else return travel(departure, +k.slice(5))
    return panel('trip')
  }
  if (k === 'ride') return panel('lines')
  if (k.startsWith('board')) return train(+k.slice(5))
  if (k === 'off') return disembark()
  if (k === 'guideToSite' && sel && tab === 'inspect') {
    const v = findCar(c, s, { x: hall.x * L, z: hall.z * L + 16 })
    const route = v && guidedRoute(c, v, at(c, sel.x, sel.z))
    if (!route) return notify(tr('同じ道路沿いか、案内できない場所です。'))
    return startGuide(route, v)
  }
  if (k === 'navigator' && vehicle?.kind === 'car') return panel(tab === k ? '' : k)
  if (k === 'manual') return cancelGuide()
  if (k.startsWith('driveTo@') && vehicle?.kind === 'car') {
    const offer = drives(c, vehicle).find((a) => a.category === k.slice(8))
    return startGuide(offer)
  }
  if (k === 'drive') return drive()
  if (k === 'forward' && vehicle) {
    foot.yaw = vehicle.kind === 'rail' ? -1.13 : 0
    foot.pitch =
      vehicle.kind === 'crane'
        ? -0.388
        : vehicle.kind === 'car'
          ? -0.222
          : vehicle.kind === 'wheel'
            ? -0.16
            : 0
    return
  }
  if (k === 'leave') return leave()
  if (k === 'upgrade') {
    let p = sel
    tool = 'up'
    act(p)
    tool = 'look'
    ui()
    return
  }
  if (k === 'debt') return panel('borrow')
  if (k === 'bond' && !c.loan) {
    c.money += 4000
    c.loan = 24
    undo = []
    tab = 'budget'
    refresh(false)
    return
  }
  if (k.startsWith('up') || k.startsWith('dn')) return policy(k)
  if (k.startsWith('layer') || k === 'stations') {
    layer = k === 'stations' ? 5 : +k.slice(5)
    tab = ''
    if (walk) leave()
    layers()
    ui()
    return
  }
  if (k.startsWith('record')) {
    let n = k.slice(-1)
    if (get(n) && !confirm(tr('記録 ') + n + tr(' を上書きしますか？'))) return
    if (save(n)) notify(tr('記録 ') + n + tr(' に保存しました'))
    panel('save')
    return
  }
  if (k === 'rename') return askName(false)
  if (k === 'fresh' || k === 'empty' || k.startsWith('load')) {
    snap = k.startsWith('load') ? get(k.slice(4)) : create(k === 'empty')
    if (!k.startsWith('load')) return askName(true)
    return panel('confirm')
  }
  if (k === 'yes' && snap) return loadCity(snap)
}
function loadCity(next) {
  cancelBid()
  if (!next) return false
  try {
    replaceSave(localStorage, saveKey, c, next)
  } catch {
    notify(tr('保存領域を確認してください。街は入れ替えていません。'))
    return false
  }
  unload()
  trail = null
  $('#collected').hidden = true
  proposal = null
  sel = hover = ptr = null
  held = {}
  mark(null)
  c = next
  gridDraft = null
  campus = { type: 'school' }
  startForecast()
  lessonPin = null
  snap = null
  undo = []
  tab = ''
  walk = false
  ride = -1
  speed = 0
  month = 0
  tool = 'look'
  layer = 0
  view = { ...fly }
  if (Object.keys(c.map).length < 42) {
    view.x = -185
    view.dist = 255
  }
  refresh()
  if (xr) vr.resetCity(view.x, view.z)
  if (c.course) {
    $('#notice').hidden = true
    if (xr) vr.diaryPage()
    else panel('diary')
  } else notify(tr('街を開きました。再生ボタンで時間が進みます'))
  return true
}
function exportFile() {
  try {
    const body = encodeCity(c)
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download =
      'Cityscale-' +
      c.name +
      '-' +
      (2027 + Math.floor(c.m / 12)) +
      '-' +
      String(1 + (c.m % 12)).padStart(2, '0') +
      '.json'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  } catch {
    notify(tr('書き出せませんでした。記録枠に保存してください。'))
  }
}
let pendingRead = 0
async function importFile(file) {
  if (!file) return
  const token = ++pendingRead,
    prior = c
  try {
    if (file.size > maxSaveBytes) throw Error()
    const city = decodeCity(await file.text())
    if (token !== pendingRead || c !== prior || xr || tab !== 'save') return
    $('#notice').hidden = true
    snap = city
    panel('confirm')
  } catch {
    if (token === pendingRead) notify(tr('このファイルは開けません。Cityscale VR の記録を選んでください。'))
  }
}
function tickMonth() {
  let old = Object.values(c.map)
    .map((a) => a.l)
    .join('')
  const ready = readyToLift(c)
  const prior = c.course?.won
  s = tick(c, s)
  if (prior === undefined && c.course?.won !== undefined) {
    c.news = tr('コース達成') + '　' + journal(c, s).prize
    boardsChanged = true
  }
  if (!ready && readyToLift(c)) c.news = tr('出荷100単位達成！ 南ふ頭のクレーンに乗れます')
  undo = []
  if (c.news) notify(c.news)
  else if ((s.supply < 1 || s.bad || s.netCash < 0) && c.m % 3 === 1) notify(s.issues[0])
  refresh(
    old !==
      Object.values(c.map)
        .map((a) => a.l)
        .join(''),
    false
  )
}
function pause(n = speed ? 0 : 1) {
  if (bid) return
  if (tab === 'plan') return notify(tr('試算中は時間が停止します'))
  speed = n
  ui()
  vr?.refresh()
}
function toggleLight() {
  lightMode = (lightMode + 1) % 3
  if (!showClock) setHarborLights()
  ui()
  vr?.refresh()
}
function controls() {
  $('#cityfile').onchange = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    importFile(file)
  }
  $('#never').onclick = () => $('#namebox').close()
  $('#naming').onsubmit = (e) => {
    e.preventDefault()
    let name = cityName($('#namefield').value)
    if (!name) {
      $('#namemessage').textContent = tr('ひらがな・カタカナ・漢字・英数字などで入力してください')
      return
    }
    $('#namebox').close()
    if (newCity) {
      snap.name = name
      panel('confirm')
    } else {
      c.name = name
      undo = []
      readouts()
      save()
      panel('')
      notify(name + tr(' に改名しました'))
    }
  }
  for (let n of document.querySelectorAll('[data-i]')) n.innerHTML = icon(n.dataset.i)
  $('#ui').addEventListener('click', (e) => {
    let b = e.target.closest('button,#goal')
    if (!b) return
    let { tool: t, do: k, speed: n } = b.dataset
    if (bid && !k && !['zoomIn', 'zoomOut', 'light', 'audio', 'back'].includes(b.id)) cancelBid()
    if (t) return pick(t)
    if (k) return action(k)
    if (n != null) return pause(+n)
    const fn = {
      xr: () => {
        if (!mute) feedback.prime()
        panel('')
        vr.start()
      },
      brand: () => action('save'),
      stats: () => action('city'),
      finance: () => action('budget'),
      goal: () => action(c.medal === 4 ? 'charter' : 'city'),
      light: toggleLight,
      audio: () => {
        mute = !mute
        if (showClock) {
          if (mute) hush()
          else primeSalute()
        }
        sound()
        ui()
      },
      save: () => action('save'),
      help: () => action('help'),
      walk: () => enter('hall'),
      north: () => (view = { ...fly }),
      layers: () => action('layers'),
      railway: () => action('rail'),
      back: rollback,
      zoomIn: () => zoom(0.81),
      zoomOut: () => zoom(1.22),
      close: () => panel('')
    }
    fn[b.id]?.()
  })
  document.addEventListener('pointerdown', sound)
  $('#tools').onmouseover = (e) => {
    let b = e.target.closest('button')
    if (b) {
      showTip = true
      tip(b.dataset.tool)
    }
  }
  $('#tools').onmouseleave = () => {
    showTip = false
    tip(tool)
  }
  game.oncontextmenu = (e) => e.preventDefault()
  game.onwheel = (e) => {
    if (!walk) zoom(Math.exp(e.deltaY * 0.00145))
    e.preventDefault()
  }
  game.onpointerdown = (e) => {
    if (xr) return
    hideTarget()
    game.setPointerCapture(e.pointerId)
    ptr = { x: e.clientX, y: e.clientY, dist: 0, rot: e.button === 2 || e.shiftKey }
    if (bidLocked) {
      if (ptr.rot) {
        cancelBid()
        ptr = null
      }
      return
    }
    if (!walk && !plan && plannable(tool) && !ptr.rot && !e.altKey) {
      const p = point(e)
      if (p && land(p.x, p.z)) ptr.start = p
    }
  }
  game.onpointermove = (e) => {
    if (xr) return
    if (!ptr) {
      if (!walk) mark(tool === 'look' ? null : point(e))
      else if (!vehicle) modelMouse(e)
      return
    }
    let x = e.clientX - ptr.x,
      y = e.clientY - ptr.y
    ptr.dist += Math.hypot(x, y)
    ptr.x = e.clientX
    ptr.y = e.clientY
    if (ptr.start) {
      if (ptr.dist < 5) return
      const p = point(e)
      if (!p || !land(p.x, p.z)) {
        cancelBid()
        return
      }
      if (ptr.start.x !== p.x || ptr.start.z !== p.z || bid) proposeLots(ptr.start, p, false)
    } else if (walk) {
      foot.yaw -= x * 0.0045
      foot.pitch = limit(foot.pitch - y * 0.004, -1.35, 1.35)
    } else if (ptr.rot) {
      view.yaw -= x * 0.006
      view.pitch = limit(view.pitch + y * 0.004, 0.19, 1.48)
    } else {
      let k = view.dist * 0.0011
      view.x -= (Math.cos(view.yaw) * x + Math.sin(view.yaw) * y) * k
      view.z -= (Math.cos(view.yaw) * y - Math.sin(view.yaw) * x) * k
    }
  }
  game.onpointerup = (e) => {
    const stroke = ptr
    ptr = null
    if (!stroke || bidLocked) return
    if (stroke.start && stroke.dist >= 5) {
      const p = point(e)
      if (p && (stroke.start.x !== p.x || stroke.start.z !== p.z) && proposeLots(stroke.start, p)) return
      cancelBid()
      return
    }
    if (stroke.dist < 5 && walk && !vehicle && !stroke.rot) return visitModel(modelMouse(e))
    if (stroke.dist < 5 && !walk) {
      if (stroke.rot) back()
      else act(point(e, ['look', 'up', 'del'].includes(tool)))
    }
  }
  game.onpointercancel = () => {
    ptr = null
    if (!bidLocked) cancelBid()
  }
  game.onpointerleave = () => {
    if (!ptr) mark(null)
    hideTarget()
  }
  window.onkeydown = (e) => {
    if ($('#namebox').open || xr || e.metaKey || e.ctrlKey || e.altKey) return
    let k = e.code
    held[k] = true
    if (k === 'Space') e.preventDefault()
    if (e.repeat) return
    sound()
    if (bid) {
      if (k === 'Escape') {
        ptr = null
        cancelBid()
        return
      }
      if (k === 'Enter' && bidLocked) return handleBid('apply')
      if (k === 'KeyZ') {
        cancelBid()
        return
      }
      if (['KeyV', 'KeyC', 'KeyN'].includes(k)) {
        ptr = null
        cancelBid()
      }
    }
    if (k === 'Escape') back()
    if (k === 'KeyH') {
      $('#ui').hidden = hide = !hide
    }
    if (showClock && k === 'KeyF') return endDisplay()
    if (showClock && k === 'Space') return extraBurst()
    if (k === 'KeyV') walk ? leave() : enter('hall')
    if (k === 'KeyE' && nearbyPark()) return hintBird()
    if (k === 'KeyE' && walk)
      action(atPort() ? (readyToLift(c) ? 'port-game' : 'freight') : desk ? 'plan' : 'budget')
    if (k === 'KeyU' && !vehicle) action('diary')
    if (k === 'KeyO' && !vehicle) action('freight')
    if (k === 'Digit0' && !bid) shutter()
    if (k === 'KeyX' && !vehicle) action('powerGrid')
    if (k === 'KeyY' && !vehicle) action('services')
    if (k === 'KeyG' && !vehicle) action('festival')
    if (k === 'KeyJ' && !vehicle) action('traffic')
    if (k === 'KeyB') action('budget')
    if (k === 'KeyT') toggleLight()
    if (k === 'KeyL' && !walk) action('layer' + ((layer + 1) % layerNames.length))
    if (k === 'Home') view = { ...fly }
    if (k === 'KeyZ' && !walk) rollback()
    if (k === 'Space' && !vehicle) pause()
    if (k === 'KeyK' && vehicle) changeTrain()
    if (vehicle?.kind === 'crane') {
      if (k === 'KeyA' || k === 'ArrowLeft') action('crane-left')
      if (k === 'KeyD' || k === 'ArrowRight') action('crane-right')
      if (k === 'Space') action('crane-hook')
    }
    if (k === 'KeyF' && vehicle) disembark()
    if (k === 'KeyC' && !vehicle) drive()
    if (k === 'KeyI' && vehicle?.kind === 'car') action('navigator')
    if (k === 'KeyR' && !vehicle) action('ride')
    if (k === 'KeyP') action('album')
    if (k === 'KeyM') action('letters')
    if (k === 'KeyN') askName(false)
    if (k === 'KeyG' && vehicle) action('forward')
    if (k === 'Slash') action('help')
  }
  window.onkeyup = (e) => delete held[e.code]
  window.onblur = () => {
    if (!bidLocked) cancelBid()
    held = {}
    ptr = null
  }
  window.onpagehide = () => save()
}
async function start() {
  localizePage()
  await document.fonts.load('580 20px JP')
  renderer = new T.WebGLRenderer({
    canvas: game,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false
  })
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType('local-floor')
  renderer.xr.setFramebufferScaleFactor(0.8)
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.onresize = resize
  let g = await graphics(renderer)
  ;({ mat, dome, U, bake: shadowBake } = g)
  world = new T.Group()
  city = new T.Scene()
  let env = surroundings(mat)
  wheel = env.wheel
  wheel.position.set(201, 35, 0)
  city.add(env.env)
  bayRange = env.env.userData.range
  ferry = excursionBoat().cityMesh(mat)
  ferry.geometry.rotateY(pi).translate(232, -0.35, 10)
  world.add(ferry)
  scene.add(world)
  world.add(city, dome, g.water, wheel)
  marker = wayfinder(world)
  updateSeats = gondolas(world, U, wheel)
  fleet = life(world, U)
  cargoHandling = loadingBay(world, mat)
  showInterior = interiors(scene, renderer, world, U.sunset, U.night, U, mirrorDetail)
  grid = new T.GridHelper(1320, 55, 0xffffff, 0xffffff)
  grid.material.opacity = 0.32
  grid.material.transparent = true
  grid.position.set(-360, 0.13, 0)
  world.add(grid)
  highlight = new T.Mesh(
    new T.PlaneGeometry(23.3, 23.3).rotateX(-pi / 2),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.49, depthTest: false, depthWrite: false })
  )
  highlight.renderOrder = 65
  highlight.visible = false
  world.add(highlight)
  drawBid = draftMap(world)
  function quality() {
    eco = !eco
    renderer.xr.setFoveation(eco ? 1 : 0.78)
    shadowX = Infinity
  }
  vr = xrControls({
    silence: () => {
      feedback.quiet()
      for (const loop of Object.values(loops)) loop.volume = 0
    },
    watching: () => !!showClock,
    extraBurst,
    endDisplay,
    startForecast,
    openGrid,
    shutter,
    frameCard,
    gridAction,
    gridFile,
    openServices,
    serviceAction,
    services: () => serviceFile(c, s, campus),
    eventAction,
    fair: () => fair,
    courseAdvance,
    nearbyPark,
    hintBird,
    atPort,
    freightAction,
    freightFile,
    pickModel,
    visitModel,
    hideTarget,
    roadOffer,
    roadApprove,
    roadMap,
    bid: () => bid,
    cancelBid,
    proposeLots,
    handleBid,
    get,
    save,
    loadCity,
    switchLanguage,
    beginTrip,
    spinWheel,
    action,
    trail: () => trail,
    meter: () => ({ fps, eco }),
    quality,
    vehicle: () => vehicle,
    drivingPose,
    startGuide,
    cancelGuide,
    drive,
    train,
    travel,
    changeTrain,
    disembark,
    steer,
    origin: originate,
    cycle: () => {
      layer = (layer + 1) % layerNames.length
      layers()
      return layerNames[layer]
    },
    renderer,
    camera,
    rig,
    scene,
    world,
    view: () => view,
    state: () => ({ walk, ride, c, s, speed, tool, hall, foot, place: place(), desk }),
    notify,
    act,
    enter,
    leave,
    moveFoot,
    teleport,
    pick,
    pause,
    toggleLight,
    policy,
    rollback,
    mark,
    valid,
    setXR: (on) => {
      cancelBid()
      xr = on
      $('#ui').hidden = on
      tab = ''
      hide = false
      if (!on) {
        rig.position.set(0, 0, 0)
        rig.rotation.set(0, 0, 0)
        camera.scale.setScalar(1)
        world.position.set(0, 0, 0)
        world.rotation.set(0, 0, 0)
        world.scale.setScalar(1)
        resize()
        ui()
      }
    },
    bindPlan: () => {
      undo = []
      refresh(false)
    },
    pinVR: () => {
      let x = Math.round(foot.x / L),
        z = Math.round(foot.z / L)
      c.pins = [{ x, z, pose: { ...foot }, m: c.m, d: district(c, s, x, z) }, ...(c.pins || [])].slice(0, 3)
      save()
    },
    visitVR: () => {
      const p = c.pins?.[0]?.pose
      if (p && valid(p.x, p.z)) {
        enter('hall')
        foot = { ...p }
        vr.change()
        return true
      }
      return false
    },
    getXY: (x, z) => ({ x: Math.round(x / L), z: Math.round(z / L), wx: x, wz: z })
  })
  controls()
  refresh()
  $('#ui').hidden = false
  $('#loader').hidden = true
  if (Object.hasOwn(window, '__cityscaleDelivery')) {
    const delivery = window.__cityscaleDelivery
    delete window.__cityscaleDelivery
    speed = month = 0
    try {
      snap = decodeCity(delivery)
      $('#notice').hidden = true
      panel('confirm')
    } catch {
      notify(tr('このファイルは開けません。Cityscale VR の記録を選んでください。'))
    }
  }
  const dir = new V(),
    up = new V(0, 1, 0),
    mobile = /Quest|Android/.test(navigator.userAgent)
  let last = performance.now(),
    stamp = 0,
    frames = 0,
    since = 0,
    count = 0
  renderer.setAnimationLoop((ms) => {
    if (xr) {
      if (!since || ms - since > 2600) {
        since = ms
        count = 0
      } else if (++count && ms - since >= 950) {
        fps = Math.round((1000 * count) / (ms - since))
        count = 0
        since = ms
      }
    } else {
      since = 0
      fps = 0
    }
    // A single normal month per frame, only while a forecast is in view.
    if (xr ? vr.gridVisible() : tab === 'powerGrid') {
      const file = gridFile()
      if (file.site && !file.result && !file.advance()) {
        if (xr) vr.refresh()
        else panel(tab, true)
      }
    } else gridDraft = null
    let dt = stillFrame ? 0 : limit((ms - last) * 0.001, 0, 0.09)
    last = ms
    t += dt
    if (!$('#namebox').open && !bid) month += dt * speed
    if (month >= 15) {
      month -= 15
      tickMonth()
    }
    elapsed += dt * (speed || (vehicle?.guide && !vehicle.arrived) ? 1 : 0)
    if (xr) vr.update(dt)
    else {
      if (!$('#namebox').open) move(dt)
      setCam()
    }
    if (vehicle?.kind === 'wheel') wheelPhase = vehicle.phase
    else if (speed) wheelPhase = (wheelPhase + dt * 0.031) % (2 * pi)
    ferry.visible = vehicle?.kind !== 'boat'
    wheel.rotation.x = wheelPhase
    updateSeats(wheelPhase, vehicle?.kind === 'wheel' ? vehicle.seat : -1)
    stampTour()
    const park = nearbyPark()
    if (park && !birds) {
      birds = family(mat)
      world.add(birds.root)
    }
    if (birds) birds.update(park, t)
    let eye = U.eye.value
    if (xr) world.worldToLocal(rig.localToWorld(eye.copy(renderer.xr.getCamera().position)))
    else eye.copy(camera.position)
    if (walk) {
      if (xr)
        dir
          .set(0, 0, -1)
          .applyQuaternion(renderer.xr.getCamera().quaternion)
          .applyAxisAngle(up, rig.rotation.y)
      else camera.getWorldDirection(dir)
    }
    fleet.update(
      elapsed,
      s,
      ride,
      vehicle?.kind === 'car' ? vehicle : null,
      eye,
      walk ? dir : null,
      xr || mobile,
      xr && eco
    )
    detail(eye, xr || mobile)
    dome.position.copy(eye)
    spectacle?.focus(eye)
    U.time.value = t
    const cruising = vehicle?.kind === 'boat' && !vehicle.hold
    if (cruising) U.wake.value.set(vehicle.x, vehicle.z, Math.sin(vehicle.yaw), Math.cos(vehicle.yaw))
    U.wash.value = cruising ? Math.min(1, vehicle.speed * 0.2) : 0
    U.trafficTime.value = elapsed
    if (showClock && !showClock.over) {
      showClock.clock += dt
      if (showClock.clock > showClock.end) {
        showClock.over = true
        ui()
        if (xr) vr.stamp('bay', tr('フィナーレ　もう一度遊ぼう'), tr('右トリガーで花火　A で終了'), 5800)
      }
      spectacle.update(showClock.clock, xr && eco, mute ? null : salute)
    }
    U.night.value += (Number(lightMode === 2 || !!showClock) - U.night.value) * Math.min(1, dt * 3.5)
    U.sunset.value += (Number(lightMode > 0 || !!showClock) - U.sunset.value) * Math.min(1, dt * 4)
    updateHeadlights(U.headlamps.value, vehicle, U.night.value)
    U.fog.value = walk ? 0.00164 : 0.00103
    audio.volume = vehicle ? 0.17 : walk ? (desk ? 0.17 : 0.7) : 0.19
    if (walk && !xr && t - stamp > (vehicle ? 0.105 : 0.31)) {
      stamp = t
      $('#spot').textContent = place()
    }
    showInterior(vehicle, c, ms, xr || mobile)
    const cleanView = photoRequested
      ? [highlight, grid, map, modelCursor].filter((obj) => obj?.visible)
      : null
    if (cleanView) for (const obj of cleanView) obj.visible = false
    renderer.render(scene, camera)
    if (cleanView) {
      photoRequested = false
      const kind = vehicle?.kind
      takePhoto(
        { xr, renderer, scene, camera, hide: xr ? vr.photoProps() : [] },
        {
          name: c.name,
          date: now(c.m),
          pop: s.pop,
          seal: kind === 'car' || kind === 'rail' ? kind : desk ? 'desk' : walk && !vehicle ? 'hall' : 'bay'
        },
        updateAlbum
      )
      for (const obj of cleanView) obj.visible = true
    }
    frames++
  })
  // Local QA access requires a #review launch.
  if (location.hash === '#review')
    window.qa = {
      feedback: feedback.read,
      cardState,
      exhibit: () => exhibit?.picture.visible,
      bid: () => bid,
      freightFile,
      proposeLots,
      freeze: (flag) => {
        stillFrame = flag
      },
      packUV: rebuild,
      clipCity: (flag) => {
        clipCity = flag
      },
      modelTarget: () => modelTarget,
      nearbyPark,
      sceneTime: () => t,
      lights: () => ({
        mode: lightMode,
        night: U.night.value,
        dusk: U.sunset.value,
        bridge: spectacle?.lightsOn() ?? false,
        car: U.headlamps.value.toArray()
      }),
      showClock: () => showClock,
      grid: () => ({ id: gridDraft?.id, mode: gridDraft?.mode, result: gridDraft?.result }),
      rotors: () => {
        let count = 0
        built.traverse((o) => {
          const tint = o.geometry?.attributes.tint
          if (tint) for (let i = 0; i < tint.count; i++) if ((tint.getW(i) & 127) === 82) count++
        })
        return count
      },
      campus: () => serviceFile(c, s, campus),
      hallPoint: (x, y, z) => {
        const p = new V(hall.x * L + x, y, hall.z * L + z).project(camera)
        return { x: ((p.x + 1) * innerWidth) / 2, y: ((1 - p.y) * innerHeight) / 2 }
      },
      modelPoint: (x, z) => {
        const cell = relief?.cells.find((a) => a.x === x && a.z === z)
        if (!cell) return
        const point = new V(cell.wx, cell.roof, cell.wz).project(camera)
        return { x: ((point.x + 1) * innerWidth) / 2, y: ((1 - point.y) * innerHeight) / 2, cell }
      },
      projectLot: (x, z) => {
        const point = new V(x * L, 0, z * L).project(camera)
        return { x: ((point.x + 1) * innerWidth) / 2, y: ((1 - point.y) * innerHeight) / 2 }
      },
      quality,
      meshInfo: () => {
        const stats = {
          buffers: 0,
          textures: renderer.info.memory.textures,
          geometries: renderer.info.memory.geometries
        }
        const seen = new Set()
        const arrayBytes = (a) => {
          if (a && !seen.has(a)) {
            seen.add(a)
            stats.buffers += a.byteLength
          }
        }
        scene.traverse((o) => {
          if (o.geometry) {
            for (let attr of Object.values(o.geometry.attributes)) arrayBytes(attr.array)
            arrayBytes(o.geometry.index?.array)
            arrayBytes(o.instanceMatrix?.array)
          }
        })
        return stats
      },
      enter,
      leave,
      action,
      pick,
      tickMonth,
      act,
      pause,
      teleport,
      train,
      drive,
      trail: () => trail,
      steer,
      vehicle: () => vehicle,
      traffic: () => ({ clock: elapsed, vehicles: fleet.vehicles() }),
      pedestrians: () => ({ walkers: fleet.walkers(), close: fleet.closeCount() }),
      view: () => view,
      foot: () => foot,
      c: () => c,
      s: () => s,
      angle: (v) => Object.assign(walk ? foot : view, v),
      state: () => ({
        frames,
        fps,
        eco,
        xr,
        walk,
        ride,
        desk,
        tab,
        layer,
        tool,
        place: place(),
        draw: renderer.info.render.calls,
        tris: renderer.info.render.triangles
      }),
      vr
    }
}
start().catch((e) => {
  console.error(e)
  $('#loader p').textContent = tr('起動できませんでした。Chrome で開き直してください。 ') + e.message
})
