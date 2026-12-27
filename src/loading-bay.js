import * as T from 'three'
import { Batch } from './graphics.js'
import { container } from './south-pier.js'
import { shipSlots, apronSlots, deck, high, cargoColors, craneTask, craneControl } from './crane.js'
import { lang } from './i18n.js'

const half = 226,
  white = 0xfff8e6,
  charcoal = 0x15212f,
  yellow = 0xffbd38
function shape(b, x, y, id) {
  const floor = (w, d) => b.floor(x, y, half, w, d, white, 5)
  if (id === 0) {
    for (let j = 0; j < 12; j++) {
      const at = (i) => [x + 0.9 * Math.cos((i * Math.PI) / 6), y, half + 0.9 * Math.sin((i * Math.PI) / 6)]
      const center = [x, y, half]
      b.quad(at(j + 1), at(j), center, center, white, 5)
    }
  } else if (id === 1)
    b.quad([x - 1, y, half + 1], [x + 1, y, half + 1], [x, y, half - 1.19], [x, y, half - 1.19], white, 5)
  else {
    floor(2, 0.59)
    floor(0.59, 2.44)
  }
}
function outline(b, x, y, col) {
  for (let a of [-1, 1]) {
    b.floor(x + 1.68 * a, y, half, 0.32, 7.68, col, 5)
    b.floor(x, y, half + 3.78 * a, 3.6, 0.23, col, 5)
  }
}
function screen(parent) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 154
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(new T.PlaneGeometry(2.37, 0.356), new T.MeshBasicMaterial({ map }))
  sign.position.set(216, 23.27, 248.49)
  parent.add(sign)
  let previous
  return (v, xr) => {
    sign.visible = !!v
    if (!v) return
    const id = [v.phase, v.hint, v.done, v.carried, lang, xr].join()
    if (id === previous) return
    previous = id
    ctx.fillStyle = '#0c2a39'
    ctx.fillRect(0, 0, 1024, 154)
    ctx.fillStyle = v.done === 3 ? '#92f0c9' : '#ffcc5b'
    ctx.fillRect(0, 0, 11, 154)
    ctx.textAlign = 'center'
    ctx.font = 'bold 53px JP, sans-serif'
    ctx.fillText(v.done + ' / 3    ' + craneTask(v), 512, 70, 954)
    ctx.fillStyle = '#f1f9ff'
    ctx.font = 'bold 34px JP, sans-serif'
    ctx.fillText(craneControl(v, xr), 512, 126, 958)
    map.needsUpdate = true
  }
}
function rig(mat, world) {
  const b = new Batch()
  const section = (draw) => {
    const begin = b.pos.length
    draw()
    const part = { begin, end: b.pos.length, x: NaN, y: NaN }
    return part
  }
  const trolley = section(() => {
    for (const s of [-1, 1]) {
      b.box(0, 25.28, half + 3.77 * s, 4.48, 0.7, 1.09, charcoal)
      b.box(0, 25.93, half + 3.36 * s, 3.95, 0.65, 0.3, yellow)
      b.box(s * 1.83, 25.37, half, 0.35, 0.29, 7.75, yellow)
    }
    b.box(0, 24.8, half, 3.34, 0.55, 7.65, 0x34414c)
  })
  const hook = section(() => {
    for (const s of [-1, 1]) {
      b.box(s * 1.06, 0, half, 0.3, 0.45, 6.1, yellow)
      b.box(0, 0, half + 2.75 * s, 2.67, 0.52, 0.53, yellow)
      for (let j = -2; j <= 2; j++) b.box(j * 0.53, 0.012, half + 3.03 * s, 0.23, 0.49, 0.044, charcoal)
    }
    b.box(0, 0.33, half, 2.62, 0.49, 0.97, charcoal)
  })
  const lines = section(() => {
    for (const s of [-1, 1])
      for (const q of [-1, 1]) b.box(s * 0.97, 0, half + q * 2.58, 0.074, 1, 0.074, charcoal)
  })
  const boxes = cargoColors.map((color, i) =>
    section(() => {
      container(b, 0, 0, half, color)
      b.floor(0, 2.577, half, 2.37, 5.91, color, 5)
      shape(b, 0, 2.61, i)
    })
  )
  const base = b.index.length
  const slots = cargoColors.map((color, i) =>
    section(() => {
      b.floor(0, 5.056, half, 2.88, 6.73, color, 5)
      shape(b, 0, 5.075, i)
    })
  )
  const matched = b.index.length
  const focus = section(() => outline(b, 0, 0, 0x27ffc8))
  const total = b.index.length
  // One small dynamic position buffer. Only dirty ranges need to cross to
  // the GPU, even during a lift. Clocks never rebuild the static quay.
  const mesh = b.cityMesh(mat),
    g = mesh.geometry,
    p = g.attributes.position
  g.boundingSphere = new T.Sphere(new T.Vector3(216, 13, 226), 29)
  p.setUsage(T.DynamicDrawUsage)
  world.add(mesh)
  function set(part, x, y, h = 1) {
    if (part.x === x && part.y === y && part.h === h) return
    for (let j = part.begin; j < part.end; j += 3) {
      p.array[j] = x + b.pos[j]
      p.array[j + 1] = y + b.pos[j + 1] * h
    }
    part.x = x
    part.y = y
    part.h = h
    p.addUpdateRange(part.begin, part.end - part.begin)
    p.needsUpdate = true
  }
  let label
  return (show, v, xr, time, active) => {
    mesh.visible = show
    if (v && !label) label = screen(world)
    if (label) label(v, xr)
    if (!show) return
    p.clearUpdateRanges()
    const stage = active ? time % 19 : 0
    const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)))
    const x = v ? v.hoist : 204 + 26 * (ease((stage - 5) / 4) - ease((stage - 14) / 4))
    const h = v
      ? v.height + (deck(v) ? 2.57 : 0)
      : high -
        (high - 2.64) * (ease(stage / 2.5) - ease((stage - 2.5) / 2.5)) -
        (high - 7.65) * (ease((stage - 9) / 2.5) - ease((stage - 11.5) / 2.5))
    set(trolley, x, 0)
    set(hook, x, h)
    set(lines, x, h + 0.36, 24.55 - h)
    g.setDrawRange(0, v ? (v.phase === 'complete' ? matched : total) : base)
    for (let j = 0; j < 3; j++) {
      if (v) {
        const bay = shipSlots[v.layout.indexOf(j)]
        set(slots[j], bay, 0)
        if (v.stacked[j]) set(boxes[j], bay, 5.085)
        else if (v.carried === j) set(boxes[j], x, v.height)
        else set(boxes[j], apronSlots[j], 0.064)
      } else if (j === 1 && stage > 2.5 && stage < 11.5) set(boxes[j], x, h - 2.57)
      else if (j === 1 && stage >= 11.5) set(boxes[j], 230, 5.085)
      else set(boxes[j], apronSlots[j], 0.064)
    }
    if (v) set(focus, deck(v) ? shipSlots[v.cursor] : apronSlots[v.cursor], deck(v) ? 5.15 : 0.093)
  }
}

export function loadingBay(world, mat) {
  let update
  return (near, ride, xr, time, s) => {
    const v = ride?.kind === 'crane' ? ride : null
    if ((near || v) && !update) update = rig(mat, world)
    if (update) update(near || !!v, v, xr, time, s.cargo.loads > 0)
  }
}
