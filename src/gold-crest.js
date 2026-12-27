// The same three towers as the city seal painted on the lobby display.
// Local +Z is the face of the enamel medallion.
export function crest(b, x, y, z, r, indoor = false) {
  const brass = 0xc18436,
    gold = 0xffcf65,
    ivory = 0xffefaa,
    shadow = 0x75402b,
    green = 0x123d46
  const metal = indoor ? 61 : 0
  const P = (u, v, w) => [x + u * r, y + v * r, z + w * r]
  const point = (t, d, a) => P(t * Math.cos(a), t * Math.sin(a), d)
  const turn = (2 * Math.PI) / 32
  function ring(a, bottom, c, top, color, skin = metal) {
    for (let j = 0; j < 32; j++) {
      const k = j * turn
      b.quad(
        point(a, bottom, k),
        point(a, bottom, k + turn),
        point(c, top, k + turn),
        point(c, top, k),
        color,
        skin
      )
    }
  }
  ring(1, 0, 1, 0.146, shadow)
  ring(1, 0.146, 0.948, 0.194, brass)
  ring(0.948, 0.194, 0.899, 0.2, gold)
  ring(0.899, 0.2, 0.877, 0.16, ivory)
  ring(0.877, 0.16, 0, 0.16, green, 0)
  const box = (u, v, width, height, d, col) => {
    b.box(x + u * r, y + v * r, z + r * d, width * r, height * r, 0.057 * r, col, metal)
  }
  for (const [u, h] of [
    [-0.254, 0.382],
    [0, 0.803],
    [0.254, 0.609]
  ]) {
    box(u, -0.279, 0.209, h, 0.188, brass)
    b.wall(x + u * r, y - 0.279 * r, z + 0.219 * r, 0.209 * r, h * r, 0, gold, metal)
    b.wall(x + (u + 0.083) * r, y - 0.26 * r, z + 0.222 * r, 0.014 * r, (h - 0.022) * r, 0, ivory, 5)
  }
  box(0, -0.393, 0.804, 0.069, 0.202, gold)
  for (const s of [-1, 1]) {
    const frame = (a, t, w) => P(t * s * Math.cos(a), t * Math.sin(a), w)
    for (let k = 0; k < 12; k++) {
      const a = -1.56 + k * 0.174
      if (k < 11)
        b.quad(
          frame(a, 0.647, 0.192),
          frame(a, 0.685, 0.192),
          frame(a + 0.176, 0.685, 0.192),
          frame(a + 0.176, 0.647, 0.192),
          brass,
          metal
        )
      for (const side of [-1, 1]) {
        const A = frame(a, 0.664, 0.199),
          B = frame(a + 0.258, 0.666 + side * 0.118, 0.213),
          M = frame(a + 0.135, 0.672 + side * 0.075, 0.255)
        const q = frame(a + 0.111, 0.674 + side * 0.129, 0.218)
        b.quad(A, q, B, M, gold, metal)
        b.quad(A, M, B, frame(a + 0.168, 0.667 + side * 0.037, 0.219), side > 0 ? ivory : brass, metal)
      }
    }
  }
  const p = (a, t) => P(Math.cos(a) * t, 0.679 + Math.sin(a) * t, 0.212)
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + (k * 2 * Math.PI) / 5
    b.quad(p(a - 0.628, 0.049), p(a, 0.128), p(a + 0.628, 0.049), P(0, 0.679, 0.239), ivory, metal)
  }
}
export function laurels(b) {
  for (const s of [-1, 1]) {
    b.box(4.914 * s, 4.33, 10.498, 0.198, 1.44, 0.198, 0x203c4f)
    crest(b, 4.914 * s, 5.403, 10.598, 0.903)
    b.box(6.8 * s, 3.81, 10.62, 0.694, 0.193, 0.697, 0xffd16d)
    b.box(6.8 * s, 0.41, 10.62, 0.686, 0.123, 0.686, 0xc98649)
  }
  for (const s of [-1, 1]) crest(b, 0.36 + s * 1.979, 0.735, 2.182, 0.303, true)
  crest(b, 4.072, 2.76, -0.439, 0.941, true)
}
