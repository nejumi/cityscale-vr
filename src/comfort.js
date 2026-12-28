// Personal settings stay with the headset. They never travel with a city.
import { revolution } from './wheel.js'
import * as T from 'three'
import { tr } from './i18n.js'
const clamp = (n) => Math.min(1, Math.max(0, n))
const key = 'cityscale-vr-comfort-v1'
export const defaults = {
  pace: 1.2,
  shade: 0.64,
  angle: 30,
  bearing: 'lock',
  blink: true,
  haptic: 0.55,
  eye: 0
}
const options = {
  pace: [0, 1.2, 1.85],
  shade: [0, 0.64, 1],
  angle: [15, 30, 45],
  bearing: ['lock', 'head'],
  blink: [true, false],
  haptic: [0, 0.55, 1],
  eye: [0, 1.25, 1.58]
}
export function preferences(source) {
  const prefs = { ...defaults }
  for (const k in defaults) if (options[k].includes(source?.[k])) prefs[k] = source[k]
  return prefs
}
export function footOffset(eye, anchor) {
  return 0.062 + (eye ? eye - anchor : 0)
}
export function walking(state, x, z, yaw, spin, dt, pace, lock) {
  const length = Math.hypot(x, z)
  if (!length || !pace) {
    state.bearing = null
    state.start = 0
    state.x = state.z = 0
    return
  }
  if (!lock || state.bearing == null) state.bearing = yaw
  const a = spin + state.bearing,
    cs = Math.cos(a),
    sn = Math.sin(a)
  state.start = clamp((state.start || 0) + dt / 0.1)
  // Unit disk and a short start, with no tail after release.
  const distance = (pace * Math.min(0.05, dt) * state.start) / Math.max(1, length)
  state.x = (cs * x + sn * z) * distance
  state.z = (cs * z - sn * x) * distance
}
export function movementVeil(previous, intensity, dt) {
  const target = clamp(intensity)
  const value =
    previous + (target - previous) * (1 - Math.exp(-Math.min(0.09, dt) * (target > previous ? 16 : 5.6)))
  return value < 0.005 ? 0 : value
}
export function rideMotion(v, turn, dt) {
  if (v.hold || v.arrived || v.kind === 'crane') return 0
  const speed = Math.abs(v.speed || 0)
  const yaw = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / Math.max(0.001, dt)
  if (v.kind === 'wheel') return 0.27 * Math.min(1, v.clock / 8, Math.max(0, (revolution - v.clock) / 8))
  return clamp(speed / (v.kind === 'rail' ? 26 : 18) + 0.51 * yaw)
}
// Only artificial travel dims the periphery. Both eyes use the same angular
// aperture, corrected for the offset of each asymmetric XR projection.
export function comfort(scene) {
  let initial
  try {
    if (typeof window !== 'undefined') initial = JSON.parse(window.localStorage.getItem(key))
  } catch {}
  const cfg = preferences(initial)
  const state = { start: 0, bearing: null, x: 0, z: 0 }
  const shade = { value: 0 },
    cover = { value: 0 }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { shade, cover },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      varying vec2 slope;
      void main(){
        slope=(position.xy+projectionMatrix[2].xy)/vec2(projectionMatrix[0].x,projectionMatrix[1].y);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
      fragmentShader: `
      uniform float shade,cover;
      varying vec2 slope;
      void main(){
        float d=dot(slope,slope);
        float rim=smoothstep(mix(.59,.105,shade),mix(1.86,.79,shade),d);
        gl_FragColor=vec4(.012,.022,.033,mix(shade*rim,1.,cover));
      }`
    })
  )
  mesh.name = 'Travel comfort'
  mesh.frustumCulled = mesh.visible = false
  mesh.renderOrder = 1200
  scene.add(mesh)
  let until = 0,
    fade = 0
  function blink(now = performance.now(), quick = false) {
    if (!cfg.blink) return
    until = now + (quick ? 10 : 35)
    fade = quick ? 85 : 166
    cover.value = 1
    mesh.visible = true
  }
  function clear() {
    mesh.visible = false
    state.bearing = null
    state.start = shade.value = cover.value = until = fade = 0
  }
  function step(intensity, dt, now = performance.now()) {
    shade.value = cfg.shade ? movementVeil(shade.value, intensity * cfg.shade, dt) : 0
    const f = fade ? clamp(1 - (now - until) / fade) : 0
    cover.value = cfg.blink ? f * f * (3 - 2 * f) : 0
    mesh.visible = !!(cover.value || shade.value)
  }
  function set(k, v) {
    if (k === 'reset') Object.assign(cfg, defaults)
    else if (options[k]?.includes(v)) cfg[k] = v
    try {
      localStorage.setItem(key, JSON.stringify(cfg))
    } catch {}
    state.bearing = null
  }
  return {
    cfg,
    state,
    mesh,
    step,
    blink,
    clear,
    set,
    read: () => ({ ...cfg, veil: shade.value, cover: cover.value })
  }
}
export function comfortPanel({ text, btn, refresh, back }, fx) {
  const cfg = fx.cfg
  function line(k, y, label, labels, x = 400, w = 840) {
    y = 241 + y * 64
    text(38, y + 40, label, 32, '#c8e0e6', x - 62)
    const width = w / labels.length
    options[k].forEach((choice, i) =>
      btn(
        x + width * i,
        y,
        width - 10,
        57,
        labels[i],
        () => {
          fx.set(k, choice)
          refresh(k)
        },
        cfg[k] === choice
      )
    )
  }
  line('pace', 0, tr('徒歩の移動'), [tr('瞬間移動のみ'), '1.2 m/s', '1.85 m/s'])
  line('bearing', 1, tr('歩く向き'), [tr('歩き始めを維持'), tr('顔の向きに追従')])
  line('angle', 2, tr('旋回の角度'), ['15°', '30°', '45°'])
  line('shade', 3, tr('移動中の周辺減光'), [tr('なし'), tr('標準'), tr('強め')])
  line('blink', 4, tr('移動・旋回時の暗転'), [tr('あり'), tr('なし')])
  line('haptic', 5, tr('乗車中の振動'), [tr('なし'), tr('弱め'), tr('標準')])
  line('eye', 6, tr('徒歩の目の高さ'), [tr('実際の高さ'), '1.25 m', '1.58 m'])
  btn(35, 694, 326, 68, tr('初期設定に戻す'), () => {
    fx.set('reset')
    refresh()
  })
  text(386, 738, tr('徒歩は右トリガーで瞬間移動できます'), 30, '#9cebd9', 548)
  btn(964, 694, 272, 68, tr('戻る'), back)
}
