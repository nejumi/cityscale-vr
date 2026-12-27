// A small set of travel posters, drawn once on opening the journal.
// The artwork is language-independent. Labels stay live in the interface.
const cache = new Map()
export function poster(id) {
  if (cache.has(id)) return cache.get(id)
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 370
  const g = sheet.getContext('2d')
  const ink = '#122f47',
    white = '#fff5d7',
    coral = '#f96c46',
    golden = '#ffd875'
  const box = (x, y, w, h, c, r = 0) => {
    g.fillStyle = c
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  const line = (p, w, c) => {
    g.beginPath()
    g.moveTo(...p[0])
    for (let a of p.slice(1)) g.lineTo(...a)
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke()
  }
  const poly = (p, c) => {
    g.beginPath()
    for (let a of p) g.lineTo(...a)
    g.closePath()
    g.fillStyle = c
    g.fill()
  }
  const sun = (x, y, r, c) => {
    g.beginPath()
    g.arc(x, y, r, 0, 2 * Math.PI)
    g.fillStyle = c
    g.fill()
  }
  const palette = {
    port: ['#24769b', '#ffbc78', '#b67a70', '#1f7f96'],
    block: ['#209da0', '#ffebae', '#71aaa3', '#54866f'],
    rush: ['#524075', '#fa9779', '#af6075', '#25465e']
  }[id]
  const sky = g.createLinearGradient(0, 0, 0, 260)
  sky.addColorStop(0, palette[0])
  sky.addColorStop(1, palette[1])
  box(0, 0, 1024, 292, sky)
  sun(id === 'port' ? 695 : 774, 127, 93, golden)
  for (let i = 0; i < 7; i++)
    box((i * 241 + 36) % 901, ((i * 43) % 154) + 27, 166 - ((i * 31) % 90), 7 + i, '#fff8db64', 10)
  for (let i = 0; i < 35; i++) {
    const x = i * 32 - 8,
      h = 30 + ((i * 97) % 81) + (i % 7 === 0 ? 42 : 0)
    box(x, 256 - h, 37, h, palette[2])
    box(x + 7, 249 - h, 16, 7, palette[2])
    for (let j = 1; j < h / 18; j++) box(x + 4, 255 - h + j * 15, 19, 5, '#fff4d84a')
  }
  box(0, 239, 1024, 132, palette[3])
  for (let i = 0; i < 60; i++)
    box((i * 359) % 997, 244 + ((i * 37) % 118), 17 + ((i * 27) % 80), 4, i % 2 ? '#fff9e446' : '#2326372d')
  for (let x of [479, 537, 954]) {
    const y = 42 + (x % 71)
    line(
      [
        [x - 19, y],
        [x - 8, y + 3],
        [x, y + 9],
        [x + 8, y + 1],
        [x + 18, y - 3]
      ],
      4,
      white
    )
  }
  if (id === 'block') {
    poly(
      [
        [0, 306],
        [450, 272],
        [1024, 243],
        [1024, 370],
        [0, 370]
      ],
      '#78ab5a'
    )
    for (let i = 0; i < 4; i++) {
      const x = 91 + i * 222,
        y = 205 - i * 8
      box(x, y, 154, 94, white)
      box(x + 111, y, 44, 94, '#dbb487')
      box(x + 116, y - 53, 14, 56, ink)
      poly(
        [
          [x - 12, y + 6],
          [x + 41, y - 57],
          [x + 123, y - 57],
          [x + 168, y + 6]
        ],
        i % 2 ? coral : '#20657a'
      )
      poly(
        [
          [x, y],
          [x + 52, y - 47],
          [x + 110, y]
        ],
        white
      )
      box(x + 21, y + 23, 24, 42, '#174662')
      box(x + 61, y + 13, 31, 81, '#ba6646')
      box(x + 119, y + 20, 19, 41, ink)
    }
    for (let x of [43, 267, 512, 718, 936, 1006]) {
      const y = 229 - (x % 51)
      box(x - 5, y, 10, 95, ink)
      sun(x, y, 44, ink)
      sun(x - 9, y - 11, 37, '#277865')
      sun(x - 22, y - 16, 24, '#50a762')
    }
    poly(
      [
        [460, 370],
        [792, 268],
        [820, 268],
        [694, 370]
      ],
      '#f5d38d'
    )
    for (let x = 862; x < 1024; x += 26) box(x, 294, 16, 63, white, 7)
    box(854, 314, 170, 11, white)
  } else if (id === 'port') {
    for (let x of [499, 857]) {
      line(
        [
          [x - 73, 265],
          [x - 31, 107],
          [x + 42, 107],
          [x + 82, 269]
        ],
        17,
        coral
      )
      line(
        [
          [x - 26, 111],
          [x + 31, 35],
          [x + 35, 108]
        ],
        12,
        coral
      )
      line(
        [
          [x - 153, 107],
          [x + 31, 35],
          [x + 123, 105]
        ],
        4,
        ink
      )
      box(x - 159, 99, 321, 15, coral)
      box(x + 75, 79, 54, 30, white)
      box(x + 83, 84, 38, 12, ink)
      line(
        [
          [x - 105, 116],
          [x - 105, 181]
        ],
        4,
        ink
      )
    }
    box(416, 245, 602, 36, coral)
    poly(
      [
        [375, 227],
        [1010, 227],
        [955, 265],
        [405, 265]
      ],
      ink
    )
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 6 - j; i++) {
        const x = 461 + i * 61,
          y = 199 - j * 29,
          c = [coral, white, '#0c8883', golden, ink][(i + j) % 5]
        box(x, y, 59, 26, c)
        for (let k = 0; k < 10; k++) box(x + 4 + k * 5, y + 2, 2, 22, '#071c3729')
      }
    box(855, 149, 71, 79, white)
    box(835, 141, 109, 29, white)
    for (let i = 0; i < 6; i++) box(841 + i * 17, 148, 13, 12, ink)
    for (let j = 0; j < 6; j++) box(644 + 28 * j, 288 + j * 12, 111 - j * 13, 6, '#ffd18a')
  } else {
    for (let x = 0; x < 1100; x += 196) box(x, 247, 42, 130, ink)
    box(0, 236, 1024, 35, ink)
    box(0, 248, 1024, 6, '#ba7791')
    for (let i = 0; i < 4; i++) {
      const x = i * 279 - 186
      box(x, 131, 275, 93, white, 17)
      box(x + 21, 123, 175, 11, ink)
      box(x, 194, 275, 21, '#03838c')
      for (let n = 0; n < 6; n++) box(x + 13 + n * 42, 145, 35, 41, ink, 5)
      box(x + 15, 220, 222, 16, ink)
    }
    box(877, 119, 93, 112, ink, 25)
    box(883, 141, 83, 37, '#fbbe71', 8)
    box(883, 210, 83, 6, coral)
    for (let x of [898, 950]) sun(x, 197, 7, golden)
    for (let i = 0; i < 7; i++) box((i * 137) % 550, 113 + i * 16, 210 - i * 9, 5, '#fff4d98c')
  }
  cache.set(id, sheet)
  return sheet
}
const urls = new Map()
export function posterUrl(id) {
  if (!urls.has(id)) urls.set(id, poster(id).toDataURL('image/webp', 0.9))
  return urls.get(id)
}
