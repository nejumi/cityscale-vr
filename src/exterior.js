import * as T from 'three'
import { Batch } from './graphics.js'

// Photographic UV coordinates are in pixels in the 1254 x 1254 atlas.
// A section tapers the bodywork at the sill, shoulder and roof.
export function exterior(type, distant = false) {
  const b = new Batch(),
    rail = type === 'rail',
    auto = type === 'auto'
  const W = auto ? 0.912 : rail ? 1.432 : 1.2,
    L = auto ? 4.54 : rail ? 12 : 9.55
  const [left, right, bottom, top] = auto
    ? [22, 696, 1123, 942]
    : rail
      ? [26, 819, 739, 557]
      : [29, 793, 358, 151]
  const front = auto ? [735, 970, 1120, 948] : rail ? [850, 1027, 738, 552] : [832, 1015, 352, 146]
  const rear = auto ? [1005, 1238, 1119, 948] : rail ? [1057, 1235, 738, 552] : [1049, 1235, 351, 146]
  const y0 = auto ? 0.144 : rail ? 0.735 : 0.244,
    H = auto ? 1.496 : rail ? 3.45 : 2.84
  const pos = (u) => L * (0.5 - (u - left) / (right - left)),
    height = (v) => y0 + ((bottom - v) * (H - y0)) / (bottom - top)
  function skin(a, c, d, e, uv, kind = 9) {
    b.quad(a, c, d, e, 0xffffff, kind)
    for (let i = 0; i < 8; i += 2) {
      b.uv[b.uv.length - 8 + i] = uv[i] / 1254
      b.uv[b.uv.length - 7 + i] = 1 - uv[i + 1] / 1254
    }
  }
  function side(q, ring) {
    const points = ring.map(([u, v, w = 1]) => [W * q * w, height(v), pos(u)])
    if (q < 0) {
      points.reverse()
      ring = ring.slice().reverse()
    }
    skin(
      ...points,
      ring.flatMap((x) => x.slice(0, 2))
    )
  }
  function strip(uv, z1, z2, y1, y2, w1, w2, v1, v2, back = false) {
    let [l, r] = uv
    if (back) [l, r] = [r, l]
    const h = (r - l) * 0.5,
      m = l + h
    skin(
      [-W * w1, y1, z1],
      [W * w1, y1, z1],
      [W * w2, y2, z2],
      [-W * w2, y2, z2],
      [m - h * w1, v1, m + h * w1, v1, m + h * w2, v2, m - h * w2, v2]
    )
  }
  function tires(u, v, r, radius) {
    const z = pos(u)
    // Wheel and rim in one disk; recessed inner tire bridges the sidewall.
    for (let q of [-1, 1]) {
      const x = q * (W + 0.013),
        cy = radius
      let N = auto ? 10 : 12
      for (let j = 0; j < N; j += 2) {
        let arc = [j, j + 1, j + 2].map((k) => (2 * Math.PI * k) / N)
        let pt = (a) => [x, cy + radius * Math.sin(a), z + radius * Math.cos(a)]
        let tc = (a) => [u - r * Math.cos(a), v - r * Math.sin(a)]
        skin([x, cy, z], ...arc.map(pt), [u, v, ...arc.flatMap(tc)], auto ? 10 : 11)
      }
      b.quad(
        [x, 0, z - radius * 0.55],
        [x, 0, z + radius * 0.55],
        [x - 0.27 * q, 0.035, z + radius * 0.55],
        [x - 0.27 * q, 0.035, z - radius * 0.55],
        0x13171a
      )
    }
  }
  if (distant) {
    // Large surfaces still use the original atlas. Small body panels, mirrors,
    // HVAC fins and individual wheels disappear once the vehicle is far away.
    if (auto) {
      const profile = [
        [23, 1051, 0.91],
        [223, 1007, 1],
        [361, 948, 0.81],
        [529, 958, 0.83],
        [694, 1014, 0.94]
      ]
      for (let i = 1; i < profile.length; i++) {
        const [u, v, w] = profile[i - 1],
          [u2, v2, w2] = profile[i]
        for (const q of [-1, 1])
          side(q, [
            [u, bottom, 0.94],
            [u2, bottom, 0.94],
            [u2, v2, w2],
            [u, v, w]
          ])
        if (i === 3) b.floor(0, height(v), 0.5 * (pos(u) + pos(u2)), 2 * W * w, pos(u) - pos(u2), 0xebeef1)
        else strip(i < 3 ? front : rear, pos(u), pos(u2), height(v), height(v2), w, w2, v, v2, i > 3)
      }
      strip(front, L / 2, L / 2, y0, height(1051), 0.94, 0.91, bottom, 1041)
      strip(rear, -L / 2, -L / 2, y0, height(1014), 0.94, 0.94, bottom, 1018, true)
    } else {
      for (const q of [-1, 1]) {
        const uv = q > 0 ? front : rear
        side(q, [
          [left, bottom],
          [right, bottom],
          [right, top],
          [left, top]
        ])
        strip(uv, (q * L) / 2, (q * L) / 2, y0, H, 1, 1, uv[2], uv[3], q < 0)
        b.wall(q * W * 0.84, 0.11, 0, L * 0.97, y0, (q * Math.PI) / 2, 0x313b40)
      }
      b.floor(0, H, 0, W * 2, L, 0xdbdedf)
      b.floor(0, H + 0.03, 0, 1.55, 3.21, 0x8c999a)
    }
    b.floor(0, 0.008, 0, W * 1.87, L * 0.98, 0x292c30)
    return b
  }
  if (auto) {
    // Glazed roof follows the windscreen in five cross-sections.
    const rings = [
      [23, 1051, 0.895],
      [70, 1033, 0.99],
      [223, 1007, 1],
      [338, 957, 0.824],
      [410, 946, 0.784],
      [491, 951, 0.801],
      [552, 963, 0.856],
      [629, 996, 0.973],
      [687, 1005, 0.96],
      [695, 1055, 0.916]
    ]
    for (let i = 0; i < rings.length - 1; i++) {
      let a = rings[i],
        d = rings[i + 1]
      for (let q of [-1, 1]) {
        let u = a[0],
          v = d[0],
          wa = i === 0 ? 0.895 : i === 8 ? 0.96 : 1,
          wd = i === 8 ? 0.916 : i === 7 ? 0.96 : 1
        let c = [u, Math.max(1015, a[1]), wa],
          e = [v, Math.max(1015, d[1]), wd]
        side(q, [[u, bottom, wa * 0.97], [v, bottom, wd * 0.97], e, c])
        if (a[1] < 1015 || d[1] < 1015) side(q, [c, e, d, a])
      }
      let rearward = i >= 5,
        tex = rearward ? rear : front
      let vs = [1041, 1023, 1004, 960, 950, 947, 957, 996, 1019, 1054]
      if (i === 3 || i === 4 || i === 5) {
        b.quad(
          [-W * a[2], height(a[1]), pos(a[0])],
          [W * a[2], height(a[1]), pos(a[0])],
          [W * d[2], height(d[1]), pos(d[0])],
          [-W * d[2], height(d[1]), pos(d[0])],
          0xf5f7fa
        )
      } else
        strip(tex, pos(a[0]), pos(d[0]), height(a[1]), height(d[1]), a[2], d[2], vs[i], vs[i + 1], rearward)
    }
    strip(front, pos(23), pos(23), y0, height(1051), 0.87, 0.895, 1119, 1041)
    strip(rear, pos(695), pos(695), y0, height(1055), 0.887, 0.916, 1117, 1054, true)
    for (let q of [-1, 1]) b.box(q * 0.941, 0.967, 0.656, 0.185, 0.088, 0.112, 0xf2f6fc)
    tires(155, 1101, 50, 0.337)
    tires(556, 1101, 50, 0.337)
  } else {
    let bevel = rail ? 0.163 : 0.112,
      y1 = H - bevel
    const rings = [
      [left, 0.92],
      [left + 12, 1],
      [right - 9, 1],
      [right, 0.93]
    ]
    for (let i = 0; i < 3; i++) {
      const [u, wa] = rings[i],
        [v, wd] = rings[i + 1]
      for (let q of [-1, 1]) {
        side(q, [
          [u, bottom, wa],
          [v, bottom, wd],
          [v, top + 10, wd],
          [u, top + 10, wa]
        ])
        side(q, [
          [u, top + 10, wa],
          [v, top + 10, wd],
          [v, top + 3, wd * 0.927],
          [u, top + 3, wa * 0.927]
        ])
      }
      b.quad(
        [-W * wa * 0.927, height(top + 3), pos(u)],
        [W * wa * 0.927, height(top + 3), pos(u)],
        [W * wd * 0.927, height(top + 3), pos(v)],
        [-W * wd * 0.927, height(top + 3), pos(v)],
        0xdfe1de
      )
    }
    for (let q of [-1, 1]) {
      const uv = q > 0 ? front : rear,
        w = q > 0 ? 0.92 : 0.93
      strip(uv, q * L * 0.5, q * L * 0.5, y0, height(top + 10), w, w, uv[2], uv[3] + 10, q < 0)
      strip(
        uv,
        q * L * 0.5,
        q * L * 0.5,
        height(top + 10),
        height(top + 3),
        w,
        w * 0.927,
        uv[3] + 10,
        uv[3] + 4,
        q < 0
      )
    }
    // Air conditioner, louvres and traction gear read well from above.
    b.box(0, H - 0.062, 0, 1.58, 0.235, 3.18, 0xc1c8c9)
    for (let q of [-1, 1]) {
      b.floor(0, H + 0.181, 0.71 * q, 1.27, 1.13, 0x788593)
      for (let i = -2; i <= 2; i++) b.floor(0, H + 0.188, 0.71 * q + 0.2 * i, 1.27, 0.055, 0xc2cccc)
      b.box(0, H - 0.052, q * L * 0.35, 1.24, 0.088, 0.44, 0xd4d9da)
      if (!rail) {
        b.box(q * 1.255, 2.43, L * 0.5, 0.26, 0.048, 0.055, 0x242931)
        b.box(q * 1.354, 2.09, L * 0.5, 0.108, 0.352, 0.106, 0x242832)
      }
    }
    if (rail) {
      for (let q of [-1, 1])
        side(q, [
          [57, 780, 0.866],
          [807, 780, 0.866],
          [807, 741, 0.866],
          [57, 741, 0.866]
        ])
      for (let q of [-1, 1]) {
        b.box(0, 0.136, q * L * 0.328, 2.17, 0.609, 2.44, 0x282a30)
        b.box(0, 0.32, q * L * 0.5, 0.56, 0.294, 0.213, 0x43505b)
        b.box(0, 0.183, q * (L * 0.5 - 0.29), 2.39, 0.557, 0.58, 0x65717e)
      }
    } else {
      b.wall(0, height(179), L / 2 + 0.015, 1.57, height(151) - height(179), 0, 0xffffff, 12)
      tires(203, 341, 40, 0.499)
      tires(596, 341, 40, 0.499)
    }
  }
  b.floor(0, 0.008, 0, W * 1.887, L * 0.985, 0x292c30)
  return b
}
export function bodyPaint(atlas, U) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      atlas: { value: atlas },
      sunset: U.sunset,
      night: U.night ?? { value: 0 },
      eye: U.eye,
      fog: U.fog
    },
    vertexShader: `
 attribute vec4 tint;attribute vec3 motion; varying float braking;varying vec3 coat;
 uniform vec3 eye;uniform float sunset,fog,night;
 varying vec2 coord; varying vec4 color; varying vec3 varnish;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  vec3 dir=p.xyz-eye;
  float dist=length(dir);
  dir/=max(.1,dist);
  vec3 n=normalize(mat3(instanceMatrix)*normal);
  float shade=.86+.13*max(n.y,0.)+.075*dot(n,vec3(.7,.2,.6));
  float edge=1.-abs(dot(n,dir));
  coat=instanceColor;
  color=vec4(tint.rgb*shade*mix(vec3(1.),vec3(1.,.81,.69),sunset),tint.a);
  if(tint.a<.5&&tint.r>.81)color.rgb*=coat;
  if (night>.001){
    vec2 st=p.xz-24.*floor(p.xz/24.+.5);
    float spread=min(length(st-vec2(-5.,4.5)),length(st+vec2(4.5,5.)));
    float lamp=1.-smoothstep(1.,11.,spread);
    color.rgb*=mix(vec3(1.),vec3(.305,.397,.586)+vec3(.31,.273,.166)*lamp,night);
  }
  varnish=vec3(.095*edge*edge*smoothstep(.3,1.,position.y)*(1.-.66*sunset),1.-exp(-dist*dist*fog*fog),sunset);
  braking=tint.a==12.?motion.z:motion.y;
  coord=uv;
  // Rotate the wheel UVs around their own axle inside the shared atlas.
  if(tint.a>9.5&&tint.a<11.5){
    vec2 hub=tint.a<10.5?vec2(position.z>0.?155.:556.,1101.):vec2(position.z>0.?203.:596.,341.);
    hub=vec2(hub.x/1254.,1.-hub.y/1254.);
    float c=cos(motion.x),s=sin(motion.x);
    coord=hub+mat2(c,s,-s,c)*(uv-hub);
  }
  gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,
    fragmentShader: `
 varying vec2 coord;varying vec4 color;varying vec3 varnish;
 uniform float night;
 uniform sampler2D atlas; varying float braking;varying vec3 coat;
 float lamp(vec2 p,vec2 center,vec2 extent){
    return 1.-smoothstep(.72,1.14,length((p-center)/extent));
 }
 // Segment bitmasks run clockwise from the top, with the centre last.
 float numberLed(vec2 uv,float id){
   const int glyph[11]=int[11](63,6,91,79,102,109,125,7,127,111,124);
   float places=id>999.5?4.:id>99.5?3.:2.;
   float column=(uv.x-.5)*7.6+(places+1.)*.5;
   if(column<0.||column>places+1.)return 0.;
   float i=floor(column);
   int digit=i<.5?10:int(mod(floor((id+.1)/pow(10.,places-i)),10.));
   vec2 p=vec2(fract(column),uv.y);
   vec2 r=abs(p-.5);
   int bar=r.y>.26? (p.y>.5?0:3):6;
   int edge=p.x>.5?(p.y>.5?1:2):(p.y>.5?5:4);
   float line=abs(r.y-(bar==6?0.:.357));
   bool h=(glyph[digit]&(1<<bar))!=0 && line<.053 && r.x<.31;
   bool v=(glyph[digit]&(1<<edge))!=0 && abs(r.x-.282)<.077 && r.y<.354;
   return h||v?1.:0.;
 }
 void main(){
  vec3 base=color.rgb;
  if(color.a==7.){
    float panel=fract(coord.x*20.);
    float rib=1.-smoothstep(.16,.28,abs(panel-.31));
    float trim=smoothstep(.46,.48,max(abs(coord.x-.5),abs(coord.y-.5)));
    base*=.833+.176*rib-.17*trim;
    if(coord.x<.19&&coord.x>.056&&coord.y>.61&&coord.y<.83)base=mix(base,vec3(.94,.9,.81),.89);
  }else if(color.a==6.){
    base=mix(vec3(1.,.92,.72),vec3(.91,.13,.053),braking);
  }else if(color.a>11.5){
    base=vec3(.083,.102,.119)+vec3(.95,.57,.076)*numberLed(coord,braking);
  }else if(color.a>8.){
    vec3 skin=texture2D(atlas,coord).rgb;
    vec2 px=vec2(coord.x,1.-coord.y)*1254.;
    // Tint the bright, neutral body panels. Spokes, tires, glass, lamps
    // and the grille retain their original colors and reflected scenery.
    if(px.y>930.&&color.a<9.5){
      float paint=smoothstep(.365,.72,min(skin.r,min(skin.g,skin.b)));
      vec3 reflections=.08*vec3(.42,.66,.93)*(1.-paint)*smoothstep(.09,.32,skin.b);
      skin=skin*mix(vec3(1.),coat,paint)+reflections;
    }
    base*=skin;
    // Warm carriage and bus interiors. Leave pillars, sliding doors,
    // handrails and colored seats visible through the original windows.
    if(night>.001&&color.a==9.&&px.y<751.){
      float x=px.x,y=px.y;
      bool glass=false;
      if(y<371.){
        glass=x<791.&&y>186.&&y<269.;
        if(x>822.)glass=y>180.&&y<(x<1040.?281.:228.);
        if(((x>51.&&x<143.)||(x>382.&&x<478.))&&y>189.&&y<321.)glass=true;
      }else if(x<823.){
        bool door=(x>136.&&x<207.)||(x>658.&&x<734.);
        bool bay=(x>245.&&x<625.)||(x>42.&&x<70.);
        glass=(door||bay)&&y>605.&&y<(door?666.:671.);
      }else if(x<1022.)glass=x>857.&&y>564.&&y<664.;
      if(glass){
         float window=smoothstep(.053,.277,skin.g);
         float light=(.177+.539*window)*smoothstep(.055,.148,skin.g);
         vec3 lit=vec3(1.,.926,.676)*light+skin*vec3(.323,.355,.493);
         base=mix(base,lit,night);
      }
    }
    // Brake lights, dusk headlights and the tail cab use the original UVs.
    if(px.x>730.){
      float red=0.,beam=0.;
      if(px.y>930.){
        red=lamp(vec2(abs(px.x-1121.5),px.y),vec2(77.,1026.),vec2(31.,5.7))*(.7*braking+.31*varnish.z);
        beam=lamp(vec2(abs(px.x-852.5),px.y),vec2(87.,1047.),vec2(19.,5.3))*varnish.z;
      }else if(px.y<370.){
        red=lamp(vec2(abs(px.x-1143.),px.y),vec2(78.,281.),vec2(8.,14.))*(.76*braking+.27*varnish.z);
        beam=lamp(vec2(abs(px.x-923.5),px.y),vec2(74.,322.),vec2(10.,8.))*varnish.z;
      }else{
        float lens=lamp(vec2(abs(px.x-938.),px.y),vec2(57.,700.),vec2(8.,8.));
        red=lens*braking;
        beam=lens*(1.-braking)*(.4+.6*varnish.z);
        base*=1.-.9*lens*braking;
      }
      base+=vec3(1.,.047,.019)*red+vec3(1.,.957,.82)*beam;
    }
  }
  vec3 haze=mix(vec3(.77,.865,.925),vec3(.96,.65,.5),varnish.z);
  haze=mix(haze,vec3(.146,.156,.255),night);
  gl_FragColor=vec4(mix(base+varnish.x*vec3(.69,.84,1.),haze,varnish.y),1.);
 }`
  })
}
