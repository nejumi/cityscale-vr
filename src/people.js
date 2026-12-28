import * as T from 'three'
import { stroll } from './sidewalk.js'

// Each resident keeps one height, gait, wardrobe and set of vertices at all distances.
// Only triangle indices change. See tools/people.mjs for the offline animation bake.
export const figures = [0, 1, 3, 2, 1, 0, 2, 3]
function figure(i) {
  return figures[(i + Math.floor(i / 8) * 3 + Math.floor(i / 32)) % 8]
}
export function height(i) {
  const id = figure(i)
  return [1.727, 1.603, 1.662, 1.775][id] + (((i * 17 + 4) % 11) - 5) * 0.012
}
export function decodeCrowd(bytes) {
  const library = []
  let ptr = 0
  for (let model = 0; model < 4; model++) {
    const [n, ...sizes] = new Uint16Array(bytes.buffer, bytes.byteOffset + ptr, 4)
    ptr += 8
    const vertices = new DataView(bytes.buffer, bytes.byteOffset + ptr, n * 38)
    ptr += 38 * n
    const pos = new Float32Array(3 * n),
      uv = new Uint16Array(2 * n)
    const signed = Array.from({ length: 8 }, () => new Int8Array(3 * n))
    const dye = new Uint8Array(3 * n)
    for (let i = 0; i < n; i++) {
      const index = 38 * i
      for (let j = 0; j < 3; j++) {
        pos[i * 3 + j] = vertices.getInt16(index + 2 * j, true) / 16000
        signed[0][i * 3 + j] = vertices.getInt8(index + 10 + j)
        dye[i * 3 + j] = vertices.getUint8(index + 13 + j)
        for (let k = 0; k < 7; k++) signed[k + 1][i * 3 + j] = vertices.getInt8(index + 16 + 3 * k + j)
      }
      uv[2 * i] = vertices.getUint16(index + 6, true)
      uv[2 * i + 1] = vertices.getUint16(index + 8, true)
    }
    const attr = {
      position: new T.BufferAttribute(pos, 3),
      uv: new T.BufferAttribute(uv, 2, true),
      dye: new T.BufferAttribute(dye, 3, true)
    }
    signed.forEach((a, j) => (attr[j ? 'gait' + (j - 1) : 'normal'] = new T.BufferAttribute(a, 3, true)))
    library.push(
      sizes.map((size) => {
        const g = new T.BufferGeometry()
        for (const k in attr) g.setAttribute(k, attr[k])
        const idx = new Uint16Array(bytes.buffer, bytes.byteOffset + ptr, size)
        g.setIndex(new T.BufferAttribute(idx, 1))
        ptr += 2 * size
        return g
      })
    )
  }
  if (ptr !== bytes.length) throw Error('Unexpected pedestrian data')
  return library
}
function fabric(U, close) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: close ? { CLOSE: 1 } : {},
    uniforms: {
      detailDistance: { value: 11 },
      wardrobe: U.wardrobe,
      eye: U.eye,
      night: U.night,
      sunset: U.sunset,
      fog: U.fog
    },
    vertexShader: `
 attribute vec4 motion;attribute vec3 dye,gait0,gait1,gait2,gait3,gait4,gait5,gait6;
 uniform vec3 eye;uniform float detailDistance;
 uniform float night,sunset,fog;
 varying vec3 light,base;varying float detail;
 varying vec2 st;
 varying vec4 haze;
 void main(){
   float c=motion.x,s=motion.y,m=motion.z;
   float cc=c*c-s*s,ss=2.*s*c;
   vec3 offset=.245*gait0+.29*c*gait1+.17*s*gait2+.12*cc*gait3+.062*ss*gait4
               +.032*(cc*c-ss*s)*gait5+.05*(ss*c+cc*s)*gait6;
   vec3 local=position+m*offset;
   local.y=max(.001,local.y);
   vec4 p=instanceMatrix*vec4(local,1.);
   vec3 n=mat3(instanceMatrix)*normal;
   st=uv;
   float k=.81+.29*max(dot(n,vec3(.48,.79,.36)),0.)+.055*n.y;
   light=vec3(k)*mix(vec3(1.),vec3(.94,.74,.63),sunset)*mix(vec3(1.),vec3(.51,.62,.81),night);
   light*=.78+.22*smoothstep(.01,.45,position.y);
   base=dye;
   float shirt=smoothstep(.69,.93,position.y)*(1.-smoothstep(1.36,1.52,position.y));
   float tint=motion.w*shirt;
   light*=vec3(1.-.16*abs(tint)+.17*tint,1.-.11*abs(tint),1.-.14*abs(tint)-.2*tint);
   float d=length(p.xyz-eye);detail=1.-smoothstep(.63,1.,d/detailDistance);
   haze.xyz=mix(mix(vec3(.77,.865,.925),vec3(.96,.65,.5),sunset),vec3(.146,.156,.255),night);
   haze.w=1.-exp(-d*d*fog*fog);
   gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 light,base;varying float detail;
 varying vec2 st;
 varying vec4 haze;
 uniform sampler2D wardrobe;
 void main(){
   vec3 ink=base;
   #ifdef CLOSE
   ink=mix(base,texture2D(wardrobe,st).rgb,detail);
   #endif
   gl_FragColor=vec4(mix(ink*light,haze.xyz,haze.w),1.);
 }`
  })
}
export function crowd(U) {
  const bytes = Uint8Array.from(atob(window.files.crowd.split(',')[1]), (c) => c.charCodeAt(0))
  const near = fabric(U, true),
    other = fabric(U, false)
  const groups = decodeCrowd(bytes).map((lods) =>
    lods.map((g, i) => {
      const max = i === 0 ? 6 : 32
      g.setAttribute(
        'motion',
        new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage)
      )
      const m = new T.InstancedMesh(g, i === 0 ? near : other, max)
      m.frustumCulled = false
      m.count = 0
      return m
    })
  )
  // A single soft contact pass lets paving show through at every distance.
  const plane = new T.PlaneGeometry(1.02, 1.28)
  plane.rotateX(-Math.PI / 2)
  plane.translate(0, 0.021, 0)
  plane.setAttribute('motion', new T.InstancedBufferAttribute(new Float32Array(96), 1))
  const contact = new T.InstancedMesh(
    plane,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float motion;varying vec2 xy;varying float fade;
   void main(){xy=uv*2.-1.;fade=motion;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 xy;varying float fade;void main(){
    float d=max(0.,1.-dot(xy,xy));
    gl_FragColor=vec4(.046,.038,.036,d*d*.48*fade);
   }`
    }),
    96
  )
  contact.frustumCulled = false
  const dummy = new T.Object3D()
  const order = []
  let close = 0
  function update(town, walkers, time, dt, eye, dir, lite, eco) {
    const range = eco ? 7 : lite ? 11 : 16,
      mid = eco ? 19 : lite ? 29 : 42
    near.uniforms.detailDistance.value = range
    order.length = 0
    for (let i = 0; i < walkers.length; i++) {
      const w = stroll(town, walkers[i], time, dt)
      w.serial = i
      if (dt > 0 || w.blend === undefined)
        w.blend = (w.blend ?? +w.moving) + Math.min(1, dt * 6.5) * (+w.moving - (w.blend ?? +w.moving))
      const x = w.x - eye.x,
        z = w.z - eye.z,
        y = 0.91 - eye.y,
        d = Math.sqrt(x * x + y * y + z * z)
      w.distance = d
      if (
        d > (lite ? 96 : 178) ||
        (eco && (!dir || (i % 2 && d > 66))) ||
        (dir && d > 12 && x * dir.x + z * dir.z + y * dir.y < -10 - 0.2 * d)
      ) {
        w.lod = -1
        continue
      }
      w.priority = d - (w.lod === 0 ? 1.65 : 0)
      order.push(w)
    }
    order.sort((a, b) => a.priority - b.priority)
    close = 0
    for (const w of order) {
      const i = w.serial,
        h = height(i)
      if (dir && close < (eco ? 2 : lite ? 4 : 6) && w.priority < range) {
        w.lod = 0
        close++
      } else w.lod = dir && w.distance < mid + (w.lod === 1 ? 3 : 0) ? 1 : 2
      const group = groups[figure(i)][w.lod]
      const phase = (w.step * 2 * Math.PI) / ((1.23 * h) / 1.8) + i * 1.28
      group.geometry.attributes.motion.setXYZW(
        group.count,
        Math.cos(phase),
        Math.sin(phase),
        w.blend,
        i < 4 ? 0 : (((i * 7) % 9) - 4) * 0.28
      )
      dummy.position.set(w.x, 0.062, w.z)
      dummy.rotation.y = w.yaw
      dummy.scale.setScalar(h / 1.8)
      dummy.updateMatrix()
      group.setMatrixAt(group.count++, dummy.matrix)
      if (w.distance < 32 && dir) {
        plane.attributes.motion.setX(contact.count, Math.min(1, (32 - w.distance) / 9))
        contact.setMatrixAt(contact.count++, dummy.matrix)
      }
    }
  }
  return { groups: [...groups.flat(), contact], update, count: () => close }
}
