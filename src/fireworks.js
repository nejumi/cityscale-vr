import * as T from 'three'
import { Batch } from './graphics.js'
import { towers, beacon } from './harbor.js'

// Times and positions are in seconds and city metres. The promenade faces
// east, so a spectator can see a broad fan of launches over the open water.
const colors = [
  [1, 0.569, 0.156],
  [0.22, 0.91, 0.957],
  [1, 0.104, 0.28],
  [0.804, 0.249, 0.991],
  [0.219, 0.986, 0.527],
  [1, 0.88, 0.537],
  [0.318, 0.475, 1],
  [1, 0.312, 0.104]
]
const tau = Math.PI * 2
const rand = (n, k = 0) => {
  const a = Math.sin((n + 1) * 127.17 + k * 33.08) * 4537.02
  return a - Math.floor(a)
}
export const duration = (type) => 47 + type * 14
export const maxStars = 1190
export const lightStars = 714
export function shell(time, pattern, hue, z, height, radius, seed) {
  return {
    time,
    pattern,
    hue,
    z: z * 0.886,
    height: height + 20,
    radius: radius * 1.49,
    seed,
    x: 356 + 39 * rand(seed, 16),
    life: pattern === 1 ? 4.74 : 3.54
  }
}
export function sequence(type) {
  const end = duration(type)
  const list = []
  const add = (time, shape, hue, z, y, R) => list.push(shell(time, shape, hue, z, y, R, list.length))
  add(2.46, 0, 0, -23, 83, 50)
  add(4.53, 2, 1, 74, 63, 39)
  add(5.95, 0, 2, -82, 69, 45)
  add(7.96, 1, 5, -8, 107, 61)
  add(11.38, 3, 2, 23, 86, 49)
  for (let i = 0; i < Math.floor((end - 23) / 3.5); i++) {
    const t = 15 + i * 3.37
    add(t, i % 3, (3 + i) % 8, -76 + 35 * rand(i), 71 + 31 * rand(i, 45), 45)
    add(t + 0.38, (i + 1) % 3, (i + 6) % 8, 36 + 37 * rand(i), 58 + 21 * rand(i, 57), 39)
    if (i % 2 || type > 0) add(t + 1.499, i % 4 === 2 ? 3 : 0, i % 2 ? 0 : 2, -8, 104, 56)
  }
  const final = end - 7.94
  for (let i = -2; i <= 2; i++)
    add(
      final + 0.309 * (i + 2),
      Math.abs(i) % 2 ? 2 : 0,
      [1, 4, 5, 7, 2][i + 2],
      i * 59 - 11,
      72 + 21 * (2 - Math.abs(i)),
      38
    )
  add(end - 5.41, 0, 1, -116, 74, 39)
  add(end - 5.27, 0, 3, 54, 70, 39)
  add(end - 4.966, 1, 0, -6, 98, 61)
  return list
}

// One rocket and a deterministic distribution for each burst. Ring and
// heart patterns sit on shallow tilted shells, rather than facing the camera.
export function stars(event, light = false) {
  const { seed, pattern, hue, radius } = event
  const particles = [{ v: [0, 0, 0], rgb: colors[5], life: -1.7, trail: 0.38 }]
  const count = light ? 78 : 130
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count,
      f = rand(i, seed + 45)
    const a = (pattern < 2 ? i * 0.381966 : u) * tau
    const h = 2 * u - 1
    const r = Math.sqrt(1 - h * h)
    let x = Math.cos(a) * r,
      y = h,
      z = Math.sin(a) * r,
      size = radius * (0.87 + 0.212 * f)
    let tint = colors[hue]
    if (pattern === 1) {
      y = 0.3 + 0.67 * h
      if (i % 9 === 0) tint = colors[5]
    }
    if (pattern === 2) {
      const b = 2 * a
      x = Math.cos(b) * (u < 0.5 ? 0.656 : -0.73)
      y = Math.cos(b) * 0.829
      z = Math.sin(b)
      if (u < 0.5) tint = colors[(hue + 3) % colors.length]
      size = radius * (0.97 + 0.045 * f)
    }
    if (pattern === 3) {
      const b = 2 * a
      x = Math.sin(b) * 0.32
      y = (13 * Math.cos(b) - 5 * Math.cos(2 * b) - 2 * Math.cos(3 * b) - Math.cos(4 * b)) / 16
      z = Math.sin(b) ** 3
      size = radius * (u < 0.5 ? 0.65 : 1)
      if (u < 0.5) tint = colors[5]
    }
    if (pattern === 0 && i % 5 === 3) {
      size *= 0.485
      tint = colors[(hue + 3) % 8]
    }
    const life = event.life * (0.692 + 0.303 * rand(i, seed + 3))
    particles.push({
      v: [size * x, size * y, size * z],
      rgb: tint,
      life,
      trail: pattern === 1 ? 1.91 : pattern >= 2 ? 0.85 : 1.185
    })
  }
  return particles
}

const vertex = `
 attribute vec4 launch,velocity,paint;
 uniform float clock;
 varying vec3 ink;
 varying vec2 face;
 varying float luminosity,core;
 vec3 fly(float t) {
   if(velocity.w<0.){
      float f=clamp(t/(-velocity.w),0.,1.);
      return launch.xyz*vec3(1.,1.-pow(1.-f,1.6),1.)+vec3(-38.,0.,-launch.z*.163)*(1.-f);
   }
   // Exponential drag, downward acceleration and a gentle offshore wind.
   float g=(1.-exp(-.864*t))/.864;
   return launch.xyz+velocity.xyz*g+vec3(.74,-4.91,0.)*t*t/(1.+.157*t);
 }
 void main(){
   float age=clock-launch.w;
   float life=abs(velocity.w);
   if(age<.0||age>life){gl_Position=vec4(2.,2.,2.,1.);return;}
   core=position.z;
   face=position.xy;
   float u=age/life;
   float attenuation=1.-smoothstep(.539,1.,u);
   float f=core>.5?0.:position.x;
   float t=max(0.,age-paint.w*f);
   vec4 p=modelViewMatrix*vec4(fly(t),1.);
   float phase=dot(velocity.xyz,vec3(.71,1.13,2.909));
   float flicker=.832+.168*sin(phase-13.*clock);
   float launchLight=velocity.w<.0?1.:.708;
   float scale=(launchLight+.21*flicker)*(1.-.5*u);
   if(core>.5) {
     p.xy+=vec2(position.x,position.y)*scale*4.12;
   }else {
     vec4 next=modelViewMatrix*vec4(fly(t+.014),1.);
     vec2 dir=next.xy*p.z-p.xy*next.z;
     vec2 ortho=vec2(-dir.y,dir.x)/max(length(dir),.0001);
     p.xy+=ortho*position.y*scale*.754;
   }
   ink=paint.rgb;
   luminosity=attenuation*flicker*1.33;
   gl_Position=projectionMatrix*p;
 }
`
const fragment = `
 varying vec2 face;
 varying vec3 ink;
 varying float luminosity,core;
 void main(){
   float r=length(face);
   float intensity;
   vec3 color=ink;
   if(core>.5){
     intensity=.48*exp(-4.61*r*r)+1.4*exp(-32.*r*r);
     color=mix(ink,vec3(1.),.67*(1.-smoothstep(.04,.27,r)));
   }else{
     intensity=(1.-abs(face.y)*.91)*(1.-face.x)*.793;
   }
   gl_FragColor=vec4(color,intensity*luminosity);
 }`

function ribbons() {
  const b = new T.InstancedBufferGeometry()
  const corners = [],
    index = []
  for (let i = 0; i <= 5; i++) {
    const k = 2 * i
    corners.push(i / 5, 1, 0, i / 5, -1, 0)
    if (i) index.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  const k = corners.length / 3
  corners.push(-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1)
  index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  b.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  b.setIndex(index)
  for (const name of ['launch', 'velocity', 'paint']) {
    const buf = new T.InstancedBufferAttribute(new Float32Array(4 * maxStars), 4)
    b.setAttribute(name, buf.setUsage(T.DynamicDrawUsage))
  }
  b.instanceCount = 0
  return b
}

// Paper lanterns hung from the existing waterfront railings. Their pools
// of light join the bridge accents, without adding point lights to the city.
function lanterns(glows) {
  const b = new Batch()
  const iron = 0x272437
  const brass = 0x8a5141
  const row = [-35.22, -26.97, -17.05, -4.55, 3.7, 13.5, 21.71, 29.9, 38.3]

  b.box(0, 1.141, 0, 0.135, 2.609, 0.135, iron)
  b.box(0, 3.567, 0, 0.195, 0.132, 2.05, iron)
  b.box(0, 3.71, 0, 0.164, 0.062, 0.164, brass)
  for (const s of [-1, 1]) {
    const D = s * 0.513
    b.box(0, 3.485, D, 0.029, 0.093, 0.029, iron)
    b.box(0, 3.393, D, 0.274, 0.1, 0.274, iron)
    b.box(0, 2.473, D, 0.269, 0.131, 0.269, iron)
    b.box(0, 2.497, D, 0.29, 0.026, 0.29, brass)
    b.beam([0, 3.08, 0], [0, 3.55, s * 0.507], 0.041, brass, 4)
    const tint = s > 0 ? 0xff5733 : 0xffdd91
    const v = (i, y, h, r) => [r * Math.cos((tau * i) / 12), y + h, D + r * Math.sin((tau * i) / 12)]
    const rings = [
      [0, 0.15],
      [0.13, 0.278],
      [0.34, 0.332],
      [0.68, 0.332],
      [0.87, 0.278],
      [1, 0.15]
    ]
    for (let j = 1; j < rings.length; j++) {
      const [ca, ra] = rings[j - 1],
        [cb, rb] = rings[j]
      for (let k = 0; k < 12; k++) {
        b.quad(
          v(k, 2.594, ca * 0.804, ra),
          v(k + 1, 2.594, ca * 0.804, ra),
          v(k + 1, 2.594, cb * 0.804, rb),
          v(k, 2.594, cb * 0.804, rb),
          tint,
          1
        )
      }
    }
    for (const z of row)
      glows.wall(221.54, 2.016, z + D, 1.96, 1.96, -Math.PI / 2, s > 0 ? 0x772012 : 0x57421d, 3)
  }
  for (const z of row) glows.floor(221.33, 0.176, z, 3.14, 4.3, 0x643519, 3)
  const shape = b.geo()
  shape.deleteAttribute('normal')
  shape.deleteAttribute('uv')
  const mesh = new T.InstancedMesh(
    shape,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `attribute vec4 tint;
      varying vec4 paint;varying vec3 p;
      void main(){
        p=position;paint=tint;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec4 paint;varying vec3 p;
      void main(){
        vec3 c=paint.rgb;
        if(paint.w>.5){
          float height=abs(p.y-2.996)/.402;
          float shade=1.-height*height*.457;
          float rib=.15*pow(.5+.5*sin(201.*p.y),2.);
          float strip=smoothstep(.71,.746,height)*(1.-smoothstep(.802,.838,height));
          c*=shade*(1.035-rib);
          c=mix(c,c.grb*vec3(.74,.174,.23),strip);
        }
        gl_FragColor=vec4(c,1.);
      }`
    }),
    row.length
  )
  const matrix = new T.Matrix4()
  for (const [i, z] of row.entries()) mesh.setMatrixAt(i, matrix.makeTranslation(221.956, 0, z))
  return mesh
}

// One draw for cables and halos. A thin skirt on the cables stands in
// for a bloom post-process.
function bridgeLights(time, eye) {
  const b = new Batch()
  const dot = (x, y, z, c, d) => b.wall(x, y - d / 2, z, d, d, -Math.PI / 2, c, 1)
  const thread = (x, y, z, X, Y, Z, w, c) => {
    const length = Math.hypot(Z - z, Y - y)
    const dy = (w * (Z - z)) / length,
      dz = (w * (y - Y)) / length
    b.quad([x, y - dy, z - dz], [X, Y - dy, Z - dz], [X, Y + dy, Z + dz], [x, y + dy, z + dz], c, 2)
  }
  thread(342.8, 19.41, -300, 342.8, 19.41, 300, 1.103, 0xffb571)
  thread(342.8, 15.54, -300, 342.8, 15.54, 300, 1.71, 0x3c9fff)
  for (let j = -35; j <= 35; j++) dot(342, 19.88, 8.18 * j, 0xffdf9f, 5.7)
  for (const z of towers) {
    dot(345, 101, z, 0xff4433, 7.35)
    thread(336.91, 3, z, 345.88, 99.9, z, 2.41, 0x6bcdff)
    thread(360, 3, z, 353.48, 99.9, z, 1.875, 0x498aff)
    for (const side of [-1, 1])
      for (let j = 1; j <= 11; j += 2) {
        const bottom = z + side * (j * 9.65 + 9)
        thread(347.46 - j * 0.17, 99 - 2 * j, z, 342.64, 18.88, bottom, 0.482, 0x3b649d)
        dot(342.11, 19.99, bottom, 0x78bffe, 4.57)
      }
  }
  const posts = lanterns(b)
  // Two quads share the bridge pass. Turn the beam around the lens and
  // keep its width facing the camera. No secondary view or volume texture.
  b.move(...beacon)
  b.wall(0, 29.5, 0, 0.01, 0.01, 0, 0xffdb94, 4)
  b.wall(0, 29.5, 0, 0.01, 0.01, 0, 0xfff4ca, 5)
  const trim = b.mesh(
    new T.ShaderMaterial({
      uniforms: { time, eye },
      vertexShader: `attribute vec4 tint;
      uniform float time;
      uniform vec3 eye;
      varying vec4 paint;varying vec2 face;
      void main(){
        face=2.*uv-1.;paint=tint;
        vec3 p=position;
        if(tint.w>3.5){
          float angle=.395*time+1.773;
          vec3 axis=vec3(cos(angle),-.029,sin(angle));
          vec3 view=normalize(eye-p);
          float focus=max(0.,dot(view,axis));
          if(tint.w<4.5){
            vec3 right=normalize(cross(vec3(0.,1.,0.),view));
            p+=view*2.01+(right*face.x+cross(view,right)*face.y)*13.6;
            paint.rgb*=.638+.7*focus*focus;
          }else{
            vec3 perp=cross(axis,view);
            p+=axis*(2.1+uv.x*145.)+face.y*(1.02+uv.x*9.9)*perp/max(.04,length(perp));
          }
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `varying vec4 paint;varying vec2 face;
      void main(){
        float r=paint.w>1.5&&paint.w<2.5?abs(face.y):length(face);
        float light=.58*exp(-5.*r*r)+1.5*exp(-96.*r*r);
        if(paint.w>2.5)light=.715*exp(-4.25*dot(face,face));
        if(paint.w>3.5)light=(.206*exp(-4.8*r*r)+1.37*exp(-51.*r*r))*(1.-smoothstep(.8,1.,r));
        if(paint.w>4.5){
          float dist=face.x*.5+.5;
          light=.275*exp(-3.46*face.y*face.y)*(1.-smoothstep(.0,1.,dist));
        }
        gl_FragColor=vec4(paint.rgb,light);
      }`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide
    })
  )
  trim.geometry.computeBoundingSphere()
  trim.geometry.boundingSphere.radius += 158
  trim.renderOrder = 15
  trim.material.forceSinglePass = true
  trim.visible = false
  trim.add(posts)
  return trim
}

export function fireworks(root, glow, time, eye) {
  const lights = bridgeLights(time, eye)
  root.add(lights)
  const clock = { value: 0 }
  const geometry = ribbons()
  const material = new T.ShaderMaterial({
    uniforms: { clock },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 16
  mesh.visible = false
  root.add(mesh)
  const { launch, velocity, paint } = geometry.attributes
  const live = []
  let events = [],
    wasLight,
    serial = 0
  function reset(type) {
    events = sequence(type)
    serial = 0
    heardTo = -1
    live.length = 0
    geometry.instanceCount = 0
    mesh.visible = false
  }
  function bonus(t) {
    // Retire past player shells first, keeping the choreography intact.
    if (events.length > 72) events = events.filter((e) => e.seed < 100 || e.time + e.life >= t)
    const prev = events.at(-1)
    if (prev?.seed >= 100 && prev.time > t + 0.396) return false
    events.push(
      shell(
        t + 1.7,
        [3, 2, 0, 1][serial % 4],
        [2, 1, 4, 0][serial % 4],
        (rand(serial) * 2 - 1) * 63,
        65 + 23 * rand(serial + 197),
        44,
        100 + serial++
      )
    )
    return true
  }
  let heardTo = -1
  function update(t, light, boom, nightView = false) {
    lights.visible = t !== null || nightView
    glow.value.set(0, 0, 0)
    if (t === null) {
      mesh.visible = false
      return
    }
    clock.value = t
    let dirty = wasLight !== light,
      n = 0
    for (const event of events) {
      const a = t - event.time
      if (a < -1.700001 || a > event.life) continue
      if (live[n] !== event) dirty = true
      live[n++] = event
      if (a >= 0) {
        if (boom) {
          const delay = Math.hypot(event.x - 216, event.height, event.z + 11) / 343
          if (a >= delay && heardTo < event.time + delay && a - delay < 0.27) boom(event)
        }
        const [r, g, b] = colors[event.hue],
          s = Math.min(1, a / 0.27) * Math.exp(-a * 0.83)
        glow.value.x += r * s
        glow.value.y += g * s
        glow.value.z += b * s
      }
    }
    heardTo = t
    if (dirty || live.length !== n) {
      live.length = n
      wasLight = light
      // Share the cap among simultaneous shells so that even a player
      // launch at the busiest part of the finale gets a whole silhouette.
      const cap = Math.floor((light ? lightStars : maxStars) / Math.max(1, n))
      let i = 0
      for (const event of live) {
        const points = light ? (event.coarse ??= stars(event, true)) : (event.full ??= stars(event))
        const count = Math.min(cap, points.length)
        for (let k = 0; k < count; k++) {
          const index = k === 0 ? 0 : 1 + Math.floor(((k - 1) * (points.length - 1)) / (count - 1))
          const { v, rgb, life, trail } = points[index]
          launch.setXYZW(i, event.x, event.height, event.z, event.time + Math.min(life, 0))
          velocity.setXYZW(i, v[0], v[1], v[2], life)
          paint.setXYZW(i, rgb[0], rgb[1], rgb[2], trail)
          i++
        }
      }
      geometry.instanceCount = i
      for (const a of [launch, velocity, paint]) {
        a.clearUpdateRanges()
        if (i) {
          a.addUpdateRange(0, i * 4)
          a.needsUpdate = true
        }
      }
    }
    mesh.visible = geometry.instanceCount > 0
  }
  function focus(position) {
    if (!lights.visible) return
    // The distant promenade keeps its glows. Narrow fittings are only needed nearby.
    const dx = position.x - 221.956
    const dz = Math.max(0, Math.abs(position.z) - 40)
    lights.children[0].visible = dx * dx + dz * dz + position.y * position.y < 128 * 128
  }
  return { reset, bonus, update, focus, lightsOn: () => lights.visible }
}
