// Wayfinding shares a single city sign texture. Train graphics are drawn once
// per language, after boarding, rather than uploading a poster for every seat.
import { tr, lang } from './i18n.js'
import * as T from 'three'

function disc(g, x, y, r, fill) {
  g.beginPath()
  g.arc(x, y, r, 0, 2 * Math.PI)
  g.fillStyle = fill
  g.fill()
}

export function stationBoard(g, x, y, label, index) {
  g.save()
  g.translate(x, y)
  g.fillStyle = '#f7f6ed'
  g.fillRect(0, 0, 512, 128)
  g.fillStyle = '#056b77'
  g.fillRect(0, 93, 512, 35)
  g.fillStyle = '#ffb94f'
  g.fillRect(0, 89, 512, 5)
  disc(g, 55, 44, 36, '#007e82')
  disc(g, 55, 44, 29, '#fff')
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#0a374b'
  g.font = 'bold 25px Arial'
  g.fillText('SB', 55, 45)
  g.font = 'bold 47px JP, sans-serif'
  g.fillText(label, 292, 48, 376)
  g.fillStyle = '#fff'
  g.font = 'bold 21px Arial,JP,sans-serif'
  const lower =
    index === 3
      ? tr('中央駅　市庁舎口')
      : index === 4
        ? tr('公園口　海岸遊歩道')
        : index === 5
          ? tr('工業団地口')
          : index === 7
            ? tr('コンテナ埠頭口')
            : tr('各駅停車')
  g.fillText(lower, 386, 111, 219)
  g.font = 'bold 18px Arial'
  g.fillText('S E A   B R E E Z E', 120, 111, 212)
  g.restore()
}

// A hand-drawn seaside excursion poster, a priority seating sticker and
// an equipment plate share one 512 x 512 texture attached to the car body.
export function coachGraphics() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')
  let prior
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  const update = () => {
    if (prior === lang) return
    prior = lang
    const sky = g.createLinearGradient(0, 0, 0, 288)
    sky.addColorStop(0, '#0d608f')
    sky.addColorStop(0.47, '#23adbd')
    sky.addColorStop(0.82, '#fbd2a2')
    sky.addColorStop(1, '#f89767')
    g.fillStyle = sky
    g.fillRect(0, 0, 320, 512)
    g.textAlign = 'center'
    g.fillStyle = '#fdfaf1'
    g.font = 'bold 37px JP,Arial,sans-serif'
    g.fillText(tr('海へ行こう。'), 160, 83, 279)
    g.font = 'bold 16px Arial'
    g.fillText('T H E   H A R B O R    /    0 1', 160, 124, 256)
    disc(g, 243, 226, 49, '#ffefb8')
    const color = ['#76899a', '#426882', '#264663']
    for (let j = 0; j < 3; j++) {
      g.beginPath()
      g.moveTo(0, 288)
      for (let i = 0; i <= 320; i += 8)
        g.lineTo(i, 241 + j * 16 + Math.sin(i * 0.027 + j * 2) * 12 + Math.sin(i * 0.07 + j) * 4)
      g.lineTo(320, 289)
      g.fillStyle = color[j]
      g.fill()
    }
    g.fillStyle = '#007e91'
    g.fillRect(0, 284, 320, 229)
    for (let i = 0; i < 65; i++) {
      const x = 25 + ((i * 47) % 333),
        y = 288 + ((i * 29) % 173)
      g.fillStyle = x > 192 && x < 257 ? '#ffcc88' : '#46bbc0'
      g.fillRect(x, y, 7 + ((i * 71) % 34), 1 + (i % 4))
    }
    g.fillStyle = '#1c405b'
    g.fillRect(0, 326, 162, 13)
    for (let i = 0; i < 165; i += 39) g.fillRect(i, 333, 5, 46)
    g.strokeStyle = '#fff1c2'
    g.lineWidth = 3
    const cx = 90,
      cy = 245
    g.beginPath()
    g.arc(cx, cy, 67, 0, Math.PI * 2)
    g.stroke()
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        x = cx + 67 * Math.cos(a),
        y = cy + 67 * Math.sin(a)
      g.beginPath()
      g.moveTo(cx, cy)
      g.lineTo(x, y)
      g.stroke()
      disc(g, x, y, 6, i % 2 ? '#ff7654' : '#ffdd79')
    }
    g.beginPath()
    g.moveTo(64, 326)
    g.lineTo(cx, cy)
    g.lineTo(118, 326)
    g.lineWidth = 8
    g.stroke()
    disc(g, cx, cy, 9, '#f47858')
    g.fillStyle = '#003b50'
    g.fillRect(0, 410, 320, 102)
    g.fillStyle = '#fff'
    g.font = 'bold 30px JP,Arial,sans-serif'
    g.fillText(tr('海辺の観覧車'), 160, 453, 286)
    g.font = 'bold 17px Arial'
    g.fillText('SEA BREEZE   •   CITY TRIPS', 160, 488, 295)
    g.fillStyle = '#a42b49'
    g.fillRect(320, 0, 192, 256)
    g.fillStyle = '#fff9ed'
    g.font = 'bold 33px JP,Arial,sans-serif'
    g.fillText(tr('優先席'), 416, 57, 158)
    for (let x of [358, 416, 474]) {
      disc(g, x, 98, 13, '#fff8ec')
      g.lineCap = 'round'
      g.strokeStyle = '#fff8ec'
      g.lineWidth = 14
      g.beginPath()
      g.moveTo(x - 3, 122)
      g.lineTo(x - 8, 156)
      g.lineTo(x + 12, 156)
      g.lineTo(x + 20, 188)
      g.stroke()
      g.fillStyle = '#ffdbaf'
      g.fillRect(x - 21, 169, 27, 5)
    }
    g.fillStyle = '#fffaf0'
    g.font = 'bold 16px Arial'
    g.fillText('P R I O R I T Y', 416, 230, 176)
    g.fillStyle = '#f6f4ed'
    g.fillRect(320, 256, 192, 256)
    g.fillStyle = '#07465a'
    g.fillRect(320, 256, 192, 65)
    g.fillStyle = '#fff'
    g.font = 'bold 29px JP,Arial,sans-serif'
    g.fillText(tr('車両番号'), 416, 303, 167)
    g.fillStyle = '#09384e'
    g.font = 'bold 85px Arial'
    g.fillText('01', 416, 408)
    g.font = 'bold 23px Arial'
    g.fillText('SB 201–01', 416, 459)
    g.fillStyle = '#0b7976'
    g.fillRect(320, 477, 192, 13)
    tex.needsUpdate = true
  }
  update()
  return { tex, update }
}

export function decal(b, x, y, z, w, h, yaw, index) {
  b.wall(x, y, z, w, h, yaw, 0xffffff, 2)
  let [u, v, W, H] = [
    [0, 0, 320, 512],
    [320, 0, 192, 256],
    [320, 256, 192, 256]
  ][index]
  const uv = b.uv
  for (let i = uv.length - 8; i < uv.length; i += 2) {
    uv[i] = (u + 3 + uv[i] * (W - 6)) / 512
    uv[i + 1] = 1 - (v + 3 + (1 - uv[i + 1]) * (H - 6)) / 512
  }
}
