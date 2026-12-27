import * as T from 'three'
import { Batch } from './graphics.js'

const pi = Math.PI
const rubber = 0x151a21,
  leather = 0x25303b,
  graphite = 0x364251,
  aluminum = 0xa8b5be,
  chrome = 0x89959d,
  pearl = 0xd6d1c5,
  ebony = 0x0c1420,
  mint = 0x50ced4
// A few curved strips carry highlights across the doors and instrument hood.
// Values in the fourth channel are local to the passenger cabin.
const satin = 1,
  walnut = 2,
  lit = 3,
  cloth = 4,
  seam = 5,
  glass = 6
export function cabinMaterial(tile, sunset, night) {
  return new T.ShaderMaterial({
    uniforms: { tile: { value: tile }, sunset, night: night ?? { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
 attribute vec4 tint;
 varying vec3 rgb;
 varying vec3 surface;
 uniform float sunset,night;
 void main(){
   vec3 p=position,n=normal;
   float m=tint.a;
   vec3 eye=normalize((modelViewMatrix*vec4(p,1.)).xyz);
   vec3 N=normalize(normalMatrix*n);
   vec2 tex=abs(n.y)>.67?p.xz:abs(n.z)>.67?p.xy:p.zy;
   float shade=clamp(.57+.39*n.y+.14*n.z-.05*n.x,.32,1.09);
   float sky=.58+.42*smoothstep(.25,.92,p.y);
   float corner=mix(1.,.72,smoothstep(.73,.93,abs(p.x)));
   float rim=pow(1.-min(1.,abs(dot(N,eye))),3.);
   vec3 refl=reflect(eye,N);
   float stripe=1.-smoothstep(.025,.37,abs(refl.y-.46));
   vec3 cool=mix(vec3(.84,.93,1.),vec3(1.,.77,.53),sunset);
   vec3 light=mix(vec3(.93,.96,1.),vec3(.9,.70,.58),sunset);
   rgb=tint.rgb*mix(.93,shade*sky*corner,step(.10,p.y))*light;
   if(m==1.) rgb=tint.rgb*(.4+.27*shade+.19*rim+.21*stripe+.21*refl.y)*light+cool*.07;
   if(m==2.)rgb=tint.rgb*(.68+.23*n.y)*light+cool*(.05+.15*rim);
   if(m==3.)rgb=tint.rgb*(.89+.21*sunset);
   if(m==6.)rgb=tint.rgb+cool*(.09*stripe+.09*rim);
   if(m==0.)rgb+=cool*(.038*rim+.032*stripe)*sky;
   if(m!=3.)rgb*=mix(vec3(1.),vec3(.52,.612,.795),night);
   surface=vec3(tex,m);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 uniform sampler2D tile;
 varying vec3 rgb;
 varying vec3 surface;
 void main(){
  float m=surface.z;
  vec2 uv=surface.xy;
  vec2 grain=texture2D(tile,uv*8.).rg-.5;
  vec3 color=rgb+grain.r*.035;
  if(m==2.)color*=.91+.16*sin(uv.y*642.+uv.x*7.+grain.r*1.6);
  if(m==4.)color+=grain.g*vec3(.11,.134,.16);
  if(m==5.)color*=.56+.44*smoothstep(.11,.2,abs(fract((uv.x+uv.y)*98.)-.5));
  gl_FragColor=vec4(color,1.);
 }`
  })
}
// A rounded extrusion. The bevel and the front face have separate normals.
function bezel(b, x, y, z, w, h, r, d, color, material = 0, front = color) {
  const loop = (a, k, px, py) => [
    x + px * (w / 2 - r) + Math.cos(a) * r * k,
    y + py * (h / 2 - r) + Math.sin(a) * r * k
  ]
  const contour = (k, Z) => {
    const pts = []
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j <= 3; j++) {
        const a = (i + j / 3) * pi * 0.5
        pts.push([...loop(a, k, i === 0 || i === 3 ? 1 : -1, i < 2 ? 1 : -1), Z])
      }
    }
    return pts
  }
  const a = contour(1, z - d),
    c = contour(1, z - Math.min(r * 0.38, d * 0.37)),
    e = contour(0.7, z)
  for (let j = 0; j < 16; j++) {
    const k = (j + 1) % 16
    b.quad(a[j], a[k], c[k], c[j], color, material)
    b.quad(c[j], c[k], e[k], e[j], color, material)
    const p = [x, y, z]
    b.quad(e[j], e[k], p, p, front, material)
  }
}
export function handwheel() {
  const b = new Batch()
  // Closed torus with leather grips and an inner seam. Its centre is never open.
  const point = (a, k) => {
    const grip = Math.sin(a) ** 12
    const r = 0.173 + (0.021 + grip * 0.004) * Math.cos(k)
    return [Math.sin(a) * r, Math.max(-0.157, Math.cos(a) * r), (0.021 + grip * 0.003) * Math.sin(k)]
  }
  for (let i = 0; i < 64; i++) {
    const a = (i * pi) / 32,
      d = ((i + 1) * pi) / 32
    for (let j = 0; j < 10; j++) {
      const u = (j * pi) / 5,
        v = ((j + 1) * pi) / 5
      b.quad(
        point(a, u),
        point(a, v),
        point(d, v),
        point(d, u),
        j === 4 ? 0x596976 : i === 0 || i === 63 ? 0x39434c : 0x1f242d
      )
    }
  }
  const blade = (x, y, z, q) => [q * x, y, z]
  for (const q of [-1, 1]) {
    const p = (x, y, z) => blade(x, y, z, q)
    b.quad(
      p(0.048, -0.038, 0.039),
      p(0.179, -0.009, 0.006),
      p(0.17, 0.033, 0.014),
      p(0.062, 0.031, 0.04),
      rubber
    )
    b.quad(
      p(0.051, -0.04, 0.041),
      p(0.164, -0.011, 0.016),
      p(0.161, -0.004, 0.017),
      p(0.049, -0.026, 0.044),
      chrome,
      satin
    )
    b.quad(
      p(0.034, -0.05, 0.041),
      p(0.012, -0.154, 0.015),
      p(0.03, -0.153, 0.014),
      p(0.061, -0.035, 0.037),
      chrome,
      satin
    )
    for (let j = -1; j <= 1; j++) {
      b.box(q * 0.113 + 0.022 * j, -0.001, 0.021, 0.02, 0.024, 0.012, graphite)
      b.box(q * 0.113 + 0.022 * j, 0.01, 0.034, 0.009, 0.002, 0.001, pearl, lit)
    }
  }
  b.quad(
    [-0.02, -0.149, 0.004],
    [0.02, -0.149, 0.004],
    [0.046, -0.017, 0.032],
    [-0.046, -0.017, 0.032],
    rubber
  )
  bezel(b, 0, 0, 0.048, 0.156, 0.122, 0.048, 0.065, 0x303945)
  // Cityscale's skyline mark, enamel over satin metal.
  for (let j = -1; j <= 1; j++) {
    const h = [0.014, 0.022, 0.017][j + 1]
    b.box(0.009 * j, 0.006 - h / 2, 0.049, 0.005, h, 0.002, j ? aluminum : mint, lit)
  }
  b.box(0, -0.009, 0.049, 0.029, 0.002, 0.003, aluminum, lit)
  return b
}
function dash(b) {
  // Horizontally swept profile. The leading edge drops into the footwells.
  const profile = [
    [0.762, -1.26, rubber],
    [0.878, -1.13, graphite],
    [0.918, -0.94, graphite],
    [0.93, -0.776, graphite],
    [0.925, -0.622, graphite],
    [0.922, -0.612, 0xb3a08c, seam],
    [0.919, -0.604, graphite],
    [0.91, -0.582, leather],
    [0.884, -0.565, leather],
    [0.839, -0.561, chrome, satin],
    [0.833, -0.562, mint, lit],
    [0.828, -0.565, rubber],
    [0.818, -0.582, 0x815c46, walnut],
    [0.772, -0.584, aluminum, satin],
    [0.768, -0.585, leather],
    [0.729, -0.598, leather],
    [0.7, -0.609, rubber],
    [0.695, -0.612, leather],
    [0.578, -0.661, leather],
    [0.53, -0.716, rubber],
    [0.384, -0.99, ebony]
  ]
  for (let i = 0; i < 12; i++) {
    const position = (j, k) => {
      const [y, z] = profile[j],
        u = (i + k - 6) / 6
      return [0.91 * u, y - 0.024 * u * u, z + 0.081 * u * u]
    }
    for (let j = 0; j + 1 < profile.length; j++) {
      const [, , color, material = 0] = profile[j]
      b.quad(position(j, 1), position(j, 0), position(j + 1, 0), position(j + 1, 1), color, material)
    }
  }
  for (const s of [-1, 1]) {
    // Slotted demisters, outer fascia vents and switch stalks
    for (let j = 0; j < 4; j++) b.floor(s * 0.37, 0.912 + j * 0.0021, -0.99 + j * 0.012, 0.57, 0.006, rubber)
    const x = s * 0.736
    bezel(b, x, 0.79, -0.486, 0.189, 0.093, 0.021, 0.088, chrome, satin, ebony)
    bezel(b, x, 0.79, -0.483, 0.178, 0.087, 0.017, 0.01, ebony)
    for (let j = -2; j <= 2; j++) b.box(x, 0.789 + 0.014 * j, -0.481, 0.162, 0.003, 0.006, graphite)
    b.box(x, 0.784, -0.473, 0.042, 0.01, 0.008, aluminum, satin)
    b.box(0.37 + s * 0.174, 0.753, -0.402, 0.142, 0.024, 0.03, rubber)
    b.box(0.37 + s * 0.241, 0.743, -0.405, 0.05, 0.045, 0.039, leather)
    for (let j = 0; j < 2; j++)
      b.box(0.37 + s * (0.222 + j * 0.027), 0.742, -0.409, 0.004, 0.047, 0.047, chrome, satin)
  }
  // Padded casing follows the top of the instrument panel.
  const hood = [
    [0.111, 0.84],
    [0.111, 0.95],
    [0.116, 0.982],
    [0.135, 1.002],
    [0.203, 1.014],
    [0.537, 1.014],
    [0.602, 1.002],
    [0.622, 0.981],
    [0.629, 0.95],
    [0.629, 0.84]
  ]
  for (let i = 1; i < hood.length; i++) {
    const p = (k, j) => {
      const [x, y] = hood[k]
      return j === 0
        ? [x, y, -0.44]
        : j === 1
          ? [x, y - 0.009, -0.433]
          : [0.37 + (x - 0.37) * 0.81, y - 0.105, -0.912]
    }
    b.quad(p(i - 1, 0), p(i, 0), p(i, 2), p(i - 1, 2), graphite)
    b.quad(p(i - 1, 1), p(i, 1), p(i, 0), p(i - 1, 0), leather)
  }
  bezel(b, 0.37, 0.888, -0.464, 0.505, 0.228, 0.04, 0.149, 0x17212c)
  bezel(b, 0.37, 0.888, -0.46, 0.47, 0.202, 0.022, 0.009, 0x070d14, glass)
  // The display planes sit just ahead of the glass. A shallow bevel
  // keeps the edge below the driver's eyeline.
  bezel(b, -0.087, 0.809, -0.451, 0.381, 0.274, 0.022, 0.177, graphite)
  bezel(b, -0.087, 0.809, -0.447, 0.372, 0.265, 0.018, 0.011, 0x0b1119, glass)
  bezel(b, -0.087, 0.613, -0.421, 0.372, 0.1, 0.035, 0.225, rubber)
  for (const q of [-1, 1]) {
    const x = -0.087 + 0.143 * q
    b.beam([x, 0.613, -0.424], [x, 0.613, -0.399], 0.03, aluminum, 16)
    for (let j = 0; j < 15; j++) {
      const u = (j * pi * 2) / 15,
        w = ((j + 1) * pi * 2) / 15
      const p = (t, r) => [x + r * Math.cos(t), 0.613 + r * Math.sin(t), -0.396]
      b.quad(p(u, 0.022), p(u, 0.029), p(w, 0.029), p(w, 0.022), q === 1 ? 0xff7967 : mint, lit)
      b.quad(p(u, 0.023), p(w, 0.023), p(w, 0.002), p(u, 0.002), graphite)
    }
  }
  for (let j = -2; j <= 2; j++) {
    b.box(-0.087 + 0.045 * j, 0.592, -0.418, 0.041, 0.044, 0.007, leather)
    b.box(-0.087 + 0.045 * j, 0.616, -0.41, 0.019, 0.003, 0.001, j === 0 ? 0xf26b4d : pearl, lit)
  }
}
function seats(b, q) {
  const x = q * 0.379
  b.box(x, 0.28, 0.2, 0.49, 0.117, 0.56, rubber)
  b.box(x, 0.396, 0.186, 0.437, 0.073, 0.54, 0x505761, cloth)
  b.box(x, 0.42, 0.51, 0.479, 0.653, 0.117, leather)
  // Contoured bolsters, cloth inserts and head restraint posts.
  for (const s of [-1, 1]) {
    b.beam([x + s * 0.213, 0.446, -0.07], [x + s * 0.213, 0.456, 0.42], 0.058, leather, 7)
    b.beam([x + s * 0.209, 0.47, 0.438], [x + s * 0.176, 1.026, 0.452], 0.06, graphite, 9, 0.056)
    b.box(x + s * 0.071, 1.051, 0.515, 0.017, 0.102, 0.018, aluminum, satin)
    b.box(x + s * 0.18, 0.491, 0.441, 0.008, 0.524, 0.012, 0xac9886, seam)
  }
  for (let j = 0; j < 7; j++) b.box(x, 0.494 + j * 0.077, 0.422, 0.333, 0.073, 0.04, 0x4e535a, cloth)
  bezel(b, x, 1.222, 0.584, 0.297, 0.2, 0.048, 0.151, graphite)
  b.box(q * 0.388, 0.348, 1.29, 0.735, 0.195, 0.51, graphite)
  b.box(q * 0.388, 0.536, 1.548, 0.735, 0.456, 0.086, leather)
  b.box(q * 0.388, 1.003, 1.536, 0.31, 0.166, 0.11, leather)
}
export function cabinTrim() {
  const b = new Batch()
  b.box(0, 0.179, 0.28, 1.86, 0.12, 3.4, rubber)
  b.box(0, 1.56, 0.36, 1.69, 0.073, 2.07, pearl)
  b.box(0, 1.553, -0.012, 0.949, 0.01, 0.9, 0x6c7479)
  b.box(0, 1.538, -0.012, 0.933, 0.02, 0.883, 0x858f98)
  b.box(0, 0.535, -1.692, 1.76, 0.2, 1.042, graphite)
  for (const q of [-1, 1]) {
    b.beam([q * 0.907, 0.864, -1.102], [q * 0.761, 1.603, -0.597], 0.062, graphite, 9)
    b.beam([q * 0.874, 0.91, -1.09], [q * 0.719, 1.578, -0.589], 0.034, 0xc8bcaf, 7)
    b.box(q * 0.898, 0.279, 0.427, 0.078, 0.543, 2.92, leather)
    b.box(q * 0.878, 0.801, 0.443, 0.087, 0.042, 2.85, graphite)
    b.box(q * 0.851, 0.774, 0.468, 0.027, 0.012, 2.71, aluminum, satin)
    b.box(q * 0.856, 0.761, 0.469, 0.034, 0.008, 2.705, mint, lit)
    b.box(q * 0.858, 0.654, 0.47, 0.029, 0.095, 2.714, 0x805b45, walnut)
    b.box(q * 0.864, 0.748, 0.47, 0.142, 0.86, 0.151, leather)
    b.beam([q * 0.862, 0.72, 1.571], [q * 0.747, 1.56, 1.204], 0.145, 0x77797c, 6)
    b.beam([q * 0.749, 1.583, -0.6], [q * 0.777, 1.58, 1.37], 0.071, pearl, 7)
    b.box(q * 0.813, 0.536, -0.048, 0.083, 0.054, 0.671, graphite)
    b.box(q * 0.795, 0.59, -0.169, 0.055, 0.012, 0.209, rubber)
    for (let i = 0; i < 3; i++) b.box(q * 0.791, 0.598, -0.231 + i * 0.06, 0.041, 0.011, 0.048, chrome, satin)
    b.box(q * 0.824, 0.684, -0.286, 0.057, 0.031, 0.182, aluminum, satin)
    b.box(q * 0.922, 0.778, -0.663, 0.286, 0.069, 0.101, rubber)
    b.beam([q * 0.906, 0.805, -0.67], [q * 1.014, 0.889, -0.663], 0.036, graphite, 6)
    bezel(b, q * 1.044, 0.911, -0.602, 0.248, 0.146, 0.033, 0.108, rubber)
    bezel(b, q * 1.044, 0.911, -0.598, 0.218, 0.117, 0.02, 0.008, chrome, satin)
    b.box(q * 0.412, 1.523, -0.562, 0.424, 0.036, 0.19, 0xb9b6ae)
    seats(b, q)
  }
  // A solid mount connects the rear-view mirror to the top edge.
  b.box(0, 0.396, 1.765, 1.84, 0.426, 0.102, rubber)
  b.box(0, 1.51, -0.569, 0.211, 0.067, 0.151, leather)
  b.beam([0, 1.532, -0.58], [0, 1.446, -0.658], 0.023, rubber, 8)
  bezel(b, 0, 1.432, -0.643, 0.278, 0.095, 0.015, 0.035, rubber)
  b.box(0, 1.38, -0.657, 0.039, 0.008, 0.027, leather)
  b.box(0.089, 1.39, -0.641, 0.011, 0.003, 0.001, mint, lit)
  dash(b)
  // The centre tunnel, rotary shifter and covered arm rest.
  b.box(0, 0.287, -0.011, 0.272, 0.21, 1.124, leather)
  b.box(0, 0.497, -0.22, 0.251, 0.024, 0.561, chrome, satin)
  b.box(0, 0.521, -0.218, 0.234, 0.011, 0.541, ebony, glass)
  b.box(0, 0.496, 0.286, 0.256, 0.091, 0.466, graphite)
  b.beam([0, 0.52, -0.216], [0, 0.594, -0.216], 0.046, chrome, 16)
  b.box(0, 0.591, -0.216, 0.08, 0.009, 0.08, rubber)
  for (let j = 0; j < 4; j++)
    b.box(-0.084, 0.535, -0.29 + j * 0.045, 0.009, 0.003, 0.006, j === 3 ? mint : chrome, lit)
  return b
}
