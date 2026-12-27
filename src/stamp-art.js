// One drawing per seal is reused in the desktop album, headset panel and world marker.
import * as T from 'three'
import { stampIds } from './tour.js'
const seals = {
  hall: [
    '#195586',
    'M20 43L50 27 80 43Z M25 49H75 M30 49V68M42 49V68M58 49V68M70 49V68M25 68H75M20 74H80 M50 26V17H62L59 21 62 25H50',
    [[50, 39, 2.2]]
  ],
  park: [
    '#157358',
    'M16 69Q50 76 84 69M31 54H69Q62 69 50 65Q38 69 31 54Z M50 53V36 M43 53Q32 26 24 47M57 53Q68 26 76 47M46 41Q32 14 25 32M54 41Q68 14 75 32 M50 26V20M25 50V53M75 50V53',
    [[50, 31, 2]]
  ],
  desk: [
    '#933f67',
    'M21 63L25 72H75L79 63ZM33 60L39 43L66 19Q71 16 76 22Q81 28 75 31L48 55Z M39 43L48 55M62 23L72 34M34 60L44 51 M19 33Q30 32 30 20Q30 32 40 33Q30 34 30 44Q30 34 19 33Z M56 57Q69 50 76 55'
  ],
  bay: [
    '#117286',
    'M50 55V21L77 54H50ZM44 55V30L24 55ZM21 61H79L69 71H31Z M22 77Q29 72 36 77T50 77T64 77T78 77 M18 26Q26 25 28 30Q31 25 38 24',
    [[71, 33, 6]]
  ],
  rail: [
    '#ae452e',
    'M28 57V32Q28 22 40 22H60Q72 22 72 32V57Q72 66 63 66H37Q28 66 28 57ZM34 34H66V49H34ZM50 34V49 M42 28H58M39 66L27 79M61 66L73 79M34 73H66M20 40H15M20 48H12M80 40H85M80 48H88',
    [
      [38, 57, 2.6],
      [62, 57, 2.6]
    ]
  ],
  car: [
    '#954913',
    'M22 64V52Q22 47 29 44L36 30Q38 27 42 27H58Q62 27 64 30L71 44Q78 47 78 52V64ZM29 44H71M27 64V69H36V64M64 64V69H73V64M43 56H57 M21 42H27M73 42H79 M17 76H83M49 19V15 M34 23L30 18 M64 23L69 18',
    [
      [33, 54, 3],
      [67, 54, 3]
    ]
  ]
}
const cache = new Map()
export function stampArt(id) {
  if (cache.has(id)) return cache.get(id)
  const [ink, path, circles = []] = seals[id]
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.scale(2.56, 2.56)
  g.strokeStyle = ink
  g.fillStyle = '#fff5da'
  g.lineCap = g.lineJoin = 'round'
  function circle(x, y, r, filled = false) {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    if (filled) g.fill()
    else g.stroke()
  }
  circle(50, 50, 49.8, true)
  g.fillStyle = ink
  g.lineWidth = 3
  circle(50, 50, 46)
  g.lineWidth = 1.2
  circle(50, 50, 42)
  g.lineWidth = 3.45
  g.stroke(new Path2D(path))
  for (const args of circles) circle(...args, args[2] < 4)
  g.font = 'bold 10px Arial'
  g.textAlign = 'center'
  g.fillText('0' + (stampIds.indexOf(id) + 1), 50, 88)
  circle(39, 84, 1.2, true)
  circle(61, 84, 1.2, true)
  cache.set(id, c)
  return c
}
const images = new Map()
export function stampUrl(id) {
  if (!images.has(id)) images.set(id, stampArt(id).toDataURL())
  return images.get(id)
}
export function wayfinder(world) {
  const art = document.createElement('canvas')
  art.width = 256
  art.height = 320
  const tex = new T.CanvasTexture(art)
  tex.colorSpace = T.SRGBColorSpace
  const marker = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }))
  marker.visible = false
  world.add(marker)
  let last = null
  return (trail, visible, t) => {
    marker.visible = !!trail?.start && visible
    if (!marker.visible) return
    if (last !== trail.id) {
      last = trail.id
      const g = art.getContext('2d')
      g.clearRect(0, 0, 256, 320)
      g.fillStyle = '#073347'
      g.fill(new Path2D('M46 206L128 317 210 206Z'))
      g.beginPath()
      g.arc(128, 128, 128, 0, Math.PI * 2)
      g.fill()
      g.drawImage(stampArt(last), 13, 13, 230, 230)
      g.fillStyle = '#75f6ce'
      g.fill(new Path2D('M104 261L128 293 152 261Z'))
      tex.needsUpdate = true
    }
    const size = trail.id === 'bay' ? 1.65 : 0.87
    marker.scale.set(size, size * 1.25, 1)
    marker.position.set(trail.x, 1.29 + Math.sin(t * 2.3) * 0.08, trail.z)
  }
}
