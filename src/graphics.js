import { moonlight, poolLighting } from './after-dark.js'
import { busBoard } from './bus-art.js'
import { signalHalf, green, amber } from './roads.js'
import { stationBoard } from './rail-art.js'
import { lang } from './locale.js'
import * as T from 'three'
const V = T.Vector3
export async function graphics(renderer) {
  const U = {},
    set = (k, v) => (U[k] = { value: v })
  const loader = new T.TextureLoader()
  await Promise.all(
    [
      'day',
      'dawn',
      'fleet',
      'wardrobe',
      'denim',
      'oak',
      'tile',
      'tree',
      'facade',
      'cladding',
      'storefront',
      'houses',
      'street',
      'stone',
      'grass'
    ].map(async (k) => {
      let tx = await loader.loadAsync(window.files[k])
      if (k === 'wardrobe') tx.flipY = false
      tx.wrapS = tx.wrapT = T.RepeatWrapping
      tx.anisotropy = k === 'tree' ? 1 : 4
      set(k, tx)
    })
  )
  let can = document.createElement('canvas')
  can.width = 1024
  can.height = 1024
  let ctx = can.getContext('2d')
  function paint(name, lines, frequency) {
    let root = name.replace(/市$/, '') || name
    const base = Array.from(root).join(' ')
    const signText =
      lang === 'ja'
        ? [
            base + ' 市 役 所',
            base + ' 総 合 病 院',
            '市 立 小 学 校',
            base + ' 中 央',
            'み な と 公 園',
            '西 工 業 団 地',
            '汐 風 線',
            base + ' バ ス',
            '汐 風 信 金',
            base + ' 書 店',
            'シーサイド薬局',
            'みなと不動産',
            root + '中央通り',
            null,
            base + ' 工 業',
            null
          ]
        : [
            root + ' City Hall',
            root + ' General Hospital',
            'Public School',
            root + ' Central',
            'Harbor Park',
            'West Industrial',
            'Sea Breeze Line',
            root + ' Transit',
            'Seabreeze Bank',
            root + ' Books',
            'Seaside Pharmacy',
            'Harbor Realty',
            root + ' Main St',
            null,
            root + ' Industries',
            null
          ]
    signText.forEach((s, i) => {
      if (s === null) return
      let x = (i % 2) * 512,
        y = Math.floor(i / 2) * 128
      ctx.fillStyle = [
        '#214459',
        '#248c98',
        '#714c42',
        '#105568',
        '#105568',
        '#105568',
        '#105568',
        '#e9b247',
        '#325694',
        '#b35737',
        '#5b9062',
        '#294d70',
        '#27779a',
        '#26769f',
        '#5c6469',
        '#203e52'
      ][i]
      ctx.fillRect(x, y, 512, 128)
      if (i === 6) {
        // Split the local train cell between generic and South Pier stations.
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(1, 0.5)
        stationBoard(ctx, 0, 0, s, i)
        stationBoard(ctx, 0, 128, lang === 'ja' ? '南 ふ 頭' : 'South Pier', 7)
        ctx.restore()
        return
      }
      if (i >= 3 && i < 6) return stationBoard(ctx, x, y, s, i)
      ctx.fillStyle = '#fffcf2'
      ctx.font = 'bold 58px JP, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(s, x + 256, y + 65, 485)
    })
    busBoard(ctx, root, lines, frequency)
  }
  let signs = new T.CanvasTexture(can)
  signs.anisotropy = 4
  set('signs', signs)
  signs.paint = (name, lines, frequency) => {
    paint(name, lines, frequency)
    signs.needsUpdate = true
  }
  set('civic', new T.Vector2(24, 48))
  set('time', 0)
  set('trafficTime', 0)
  set('wake', new T.Vector4())
  set('wash', 0)
  set('sunset', 0)
  set('night', 0)
  set('headlamps', new T.Vector4(0, 0, 0, 0))
  set('afterglow', new V())
  set('eye', new V())
  set('fog', 0.00125)
  set('cut', 0)
  const shadowSize = /Quest|Android/.test(navigator.userAgent) ? 2048 : 4096
  const rt = new T.WebGLRenderTarget(shadowSize, shadowSize)
  rt.depthTexture = new T.DepthTexture(shadowSize, shadowSize, T.UnsignedIntType)
  rt.depthTexture.compareFunction = T.LessEqualCompare
  rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.LinearFilter
  set('depth', rt.depthTexture)
  set('px', 1 / shadowSize)
  const light = new T.OrthographicCamera(-390, 390, 390, -390, 1, 2000)
  light.position.set(400, 730, 300)
  light.lookAt(-35, 0, 0)
  light.updateMatrixWorld()
  set('sun', new V(435, 730, 300).normalize())
  set('lightVP', new T.Matrix4().multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse))
  const vert = `
 uniform float time;
 attribute vec4 tint;
 varying vec4 hue;
 varying vec3 p,n;
 varying vec2 v;
 void main(){
   n=normal;v=uv;p=position;hue=vec4(tint.rgb*(1./255.),tint.a);
   if(hue.a>=128.){
     hue.a-=128.;
     v=(uv+15.*max(uv-32768.,vec2(0.)))/4096.;
   }
   #ifdef USE_INSTANCING
   n=mat3(instanceMatrix)*n;
   p=(instanceMatrix*vec4(position,1.)).xyz;
   #endif
   if(hue.a==72.&&p.y>.382)p.y=.542;
   if(hue.a==82.){
     vec2 hub=vec2(29.2,24.*floor(p.z/24.+.5));
     float angle=.728*time+.43*floor(p.x/24.)+.031*hub.y;
     float c=cos(angle),s=sin(angle);
     mat2 roll=mat2(c,s,-s,c);
     p.yz=hub+roll*(p.yz-hub);
     n.yz=roll*n.yz;
   }
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
  const skyFn = `
 uniform sampler2D day,dawn;
 uniform float sunset,time,fog,night;
 uniform vec3 eye,afterglow;
 vec3 haze(){return mix(mix(vec3(.77,.865,.925),vec3(.96,.65,.5),sunset),vec3(.146,.156,.255)+afterglow*.025,night);}
 ${moonlight}
 vec3 sky(vec3 d){
   vec2 uv=vec2(atan(d.x,d.z)*.159155+.47,clamp(asin(clamp(d.y,0.,1.))*.63662,.001,.999));
   // Avoid a bright vertical stripe along the wrap of atan at -Z.
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   dx.x-=round(dx.x);dy.x-=round(dy.x);
   vec3 s=mix(textureGrad(day,uv,dx,dy).rgb,textureGrad(dawn,uv,dx,dy).rgb,sunset);
   if(night>.001){
      vec3 nightSky=s*vec3(.041,.083,.146)+vec3(.009,.019,.055);
      nightSky+=vec3(.096,.039,.093)*exp(-7.*max(.0,d.y));
      nightSky+=moon(d);
      nightSky+=afterglow*.023*max(0.,d.x);
      s=mix(s,nightSky,night);
   }
   return mix(haze(),s,smoothstep(-.08,.25,d.y));
 }`
  const mat = new T.ShaderMaterial({
    uniforms: U,
    side: T.DoubleSide,
    vertexShader: vert,
    fragmentShader:
      skyFn +
      `
 precision highp sampler2DShadow;
 uniform sampler2D oak,tile,facade,cladding,tree,storefront,houses,street,stone,grass,signs;
 uniform sampler2DShadow depth;
 uniform vec3 sun;uniform vec2 civic;
 uniform mat4 lightVP;
 uniform float px,trafficTime;
 uniform vec4 headlamps;
 varying vec4 hue;varying vec3 p,n; varying vec2 v;
 vec4 atlas(sampler2D tex,float k,vec2 dim,vec2 uv){
   vec2 cell=vec2(mod(k,dim.x),dim.y-1.-floor(k/dim.x));
   vec2 tc=(cell+.006+.988*fract(uv))/dim;
   return textureGrad(tex,tc,dFdx(uv)/dim,dFdy(uv)/dim);
 }
 float sh(vec3 pos){
   vec3 q=(lightVP*vec4(pos,1.)).xyz*.5+.5;
   if(abs(q.x-.5)>.498||abs(q.y-.5)>.498)return 1.;
   q.z-=.00026;
   if(length(pos-eye)>225.) return texture(depth,q);vec3 e=vec3(px*.6,px*.6,0.);
   return .25*(texture(depth,q+e)+texture(depth,q-e)+texture(depth,q+vec3(e.x,-e.y,0.))+texture(depth,q+vec3(-e.x,e.y,0.)));
 }
 void main(){
  float k=floor(hue.a+.5);
  float roadType=k-73.;
  if(k>=73.&&k<=81.)k=k<76.?1.:k<79.?2.:0.;
  vec3 d=p-eye;float dist=length(d);d/=max(.0001,dist);
  vec3 base=hue.rgb;
  if(k==6.)base*=texture2D(oak,v).rgb*1.3;
  if(k==7.)base*=texture2D(tile,v).rgb*1.43;
  if(k==8.){
    float air=clamp(.35+dist*.00032-.0012*max(p.y,0.),.44,.88);
    vec3 ridges=base*(.72+.23*n.y+.08*n.x)*mix(vec3(1.),vec3(.76,.59,.72),sunset);
    gl_FragColor=vec4(mix(ridges*(1.-night*.861),haze(),air),1.);
    return;
  }
  if(k==18.){
    float stride=abs(fract(v.x)-.5);
    if(stride>.26) discard;
  }
  // Pressed steel and locking bars. One quad per container face, with
  // contrast fading as the ribs become smaller than a pixel.
  if(k==63.&&dist<126.){
    float strength=1.-smoothstep(33.,123.,dist);
    vec2 edge=abs(v-.5);
    float rib=fract(v.x*29.+.02);
    float press=smoothstep(.03,.21,rib)-smoothstep(.58,.78,rib);
    float shade=.84+.21*press;
    if(abs(n.z)>.5){
      vec2 e=abs(fract(v*vec2(2.,5.))-.5);
      shade=1.-.23*smoothstep(.28,.4,e.y)+.095*step(.38,e.y)-.27*step(.471,e.x);
      if(abs(fract(v.x*4.)-.5)<.071)base=mix(base,vec3(.78,.81,.8),.89*strength);
    } else if(v.y>.56 && v.y<.83){
      if(v.x>.071 && v.x<.092 || v.x>.1 && v.x<.12 || v.x>.13 && v.x<.15)
         base=mix(base,vec3(.98,.967,.89),.88*strength);
      if(v.x>.91&&v.x<.964&&v.y>.66)base=mix(base,vec3(.99,.87,.42),.95*strength);
    }
    if(edge.x>.483||edge.y>.461) shade=.825;
    base*=mix(1.,shade*(.79+.27*v.y),strength);
  }
  if(k==19.&&dist<34.){
    vec2 bump=fract(v*2.)-.5;
    float r=length(bump);
    base*=.9+(.16-.32*bump.x+.31*bump.y)*(1.-smoothstep(.23,.38,r));
  }
  if(k==1.)base*=texture2D(street,v).rgb*1.04;
  if(k==2.)base*=texture2D(stone,v).rgb*1.9;
  if(k==3.)base*=texture2D(grass,v).rgb*1.41;
  if(k==4.){
    vec4 leaf=texture2D(tree,v); if(leaf.a<.49)discard;base*=leaf.rgb;
  }
  if(k>=10.&&k<14.)base*=atlas(facade,k-10.,vec2(2.),v).rgb;
  if(k>=14.&&k<18.)base*=atlas(cladding,k-14.,vec2(2.),v).rgb;
  if(k>=20.&&k<28.){
    vec2 room=v;
    if(k>=24.){
      // Crop the window and cladding from the lower floor. A side or rear
      // elevation has two bays per floor, with no entrance or balcony.
      vec2 q=fract(v*2.);
      float u=clamp(1.4*q.x-.2,0.,1.);
      room=vec2(mix(.388,.835,u),mix(.014,.467,q.y));
      if(k==25.)room.x=mix(.327,.97,u);
      if(k==26.)room.x=mix(.447,.895,u);
      if(k==27.)room.x=mix(.463,.875,u);
      float beam=1.-smoothstep(.013,.022,min(q.x,1.-q.x));
      base*=.928-.215*beam-.21*step(.953,q.y);
    }
    base*=atlas(houses,mod(k,4.),vec2(2.),room).rgb;
    base*=.74+.26*smoothstep(0.,.105,v.y);
    base*=1.-.29*smoothstep(.89,1.,v.y);
    if(k<24.&&v.y<.49)base*=1.-.179*smoothstep(.385,.49,v.y);
  }
  // The ceramic ridges fade out before the roof becomes subpixel.
  if(k==65.&&dist<87.){
    float u=abs(n.z)>.01?p.x:p.z;
    float grain=texture2D(stone,p.xz*.425).g;
    vec2 ridge=fract(vec2(u*3.74,p.y*9.));
    float seam=.084*(1.-smoothstep(.13,.39,abs(ridge.x-.22)))-.192*smoothstep(.855,.999,ridge.y);
    base*=mix(.819+.386*grain+seam,1.,smoothstep(32.,87.,dist));
  }
  if(k==66.){
    vec2 t=(v-vec2(.367,.5))*vec2(1.488,1.);
    float r=length(t);
    float grille=.17+.41*smoothstep(.665,.91,fract(r*24.));
    if(r<.431)base=vec3(.63,.732,.782)*(r<.087?.78:grille);
    else if(v.x>.694&&v.x<.93&&v.y>.778&&v.y<.892)base=vec3(.23,.46,.53);
    else base=vec3(.837,.85,.83);
  }
  if(k==68.){
    vec4 leaf=texture2D(tree,v*vec2(.83,.604)+vec2(.083,.391));
    if(leaf.a<.42)discard;
    base*=leaf.rgb*(.81+.64*v.y);
  }
  if(k==67.){
    vec2 uv=abs(n.y)>.5?p.xz:vec2(abs(n.z)>.5?p.x:p.z,p.y);
    base*=.32+1.65*texture2D(grass,uv*.77).g;
  }
  if(k>=30.&&k<40.)base*=atlas(storefront,k-30.,vec2(2.,4.),v).rgb;
  if(k==46.||k==64.){
    base*=atlas(signs,k==46.?12.:14.,vec2(2.,16.),v).rgb;
  }else if(k==53.||k==55.){
    vec2 origin=vec2(k==53.?512.:688.,0.);
    vec2 scale=vec2(k==53.?176.:336.,256.);
    base*=texture2D(signs,(origin+2.+v*(scale-4.))/1024.).rgb;
  }else if(k>=40.&&k<56.)base*=atlas(signs,k-40.,vec2(2.,8.),v).rgb;
  // The civic interior is covered by a solid roof. Use the baked-in room
  // layout for the soft lights instead of sampling the outdoor shadow map.
  vec3 o=vec3(p.x-civic.x,p.y,p.z-civic.y);
  if(abs(o.x)<9.31&&abs(o.z)<8.91&&o.y<4.2){
   vec2 spot=mod(o.xz+vec2(3.,.5),vec2(6.,3.))-vec2(3.,1.5);
   float light=exp(-dot(spot,spot)*.4)*.16;
   float edge=1.-smoothstep(0.,.82,min(9.36-abs(o.x),9.-abs(o.z)));
   float desk=length(max(abs(o.xz-vec2(.5,-5.1))-vec2(1.96,.76),0.));
   float reception=length(max(abs(o.xz-vec2(.36,1.58))-vec2(3.25,.64),0.));
   float model=length(max(abs(o.xz-vec2(6.43,3.55))-vec2(1.38,1.07),0.));
   float ao=1.-.50*(1.-smoothstep(.0,.77,min(model,min(desk,reception))))*(1.-smoothstep(.08,.33,o.y));
   ao*=1.-.35*edge*(1.-smoothstep(.06,1.33,o.y));
   float glow=pow(max(0.,-o.z/9.),2.)*.37;
   vec3 amb=vec3(.797,.746,.658)+vec3(1.,.84,.62)*light;
   vec3 reflected=mix(vec3(.72,.925,1.),vec3(1.,.53,.21),sunset);
   vec3 lamp=o-vec3(1.62,1.33,-4.73);
   vec3 pend=o-vec3(6.48,2.36,3.32);
   vec3 room=amb+reflected*glow;
   room+=vec3(1.,.79,.48)*(.41/(1.+dot(lamp,lamp)*5.)+.34/(1.+dot(pend,pend)*.44));
   vec3 interior=base*room*ao;
   if(k==5.)interior=base*1.29;
   if(o.y>4.05)interior+=vec3(.32,.26,.2)*light*3.;
   if(o.y<.156){
     interior*=.896+.14*texture2D(stone,p.xz*.28).r;
     if(o.z>-.5){
       float edge=abs(fract(o.x*.86)*2.-1.);
       float beam=pow(clamp(1.+d.y,0.,1.),4.);
       interior+=vec3(.99,.85,.65)*beam*.15*(.45+.55*smoothstep(.62,.76,edge));
     }
   }
   if(k==0.||k==6.)interior*=.855+.138*n.y+.076*n.x-.082*n.z;
   if(k==60.){
     vec2 cell=abs(fract(v*vec2(5.,1.))-.5);
     float pane=1.-smoothstep(.22,.4,max(cell.x*.71,cell.y));
     interior=base*(.93+.12*n.x-.21*n.z-.21*pane)*(.78+.31*smoothstep(.84,.95,o.y));
   }
   if(k==61.){
     vec3 ray=reflect(d,n);
     float rim=1.-min(1.,abs(dot(n,d)));
     interior=base*(.75+.33*ray.y+.27*rim)+vec3(.31,.28,.19)*(1.-smoothstep(.0,.23,abs(ray.y-.51)));
   }
   if(k==62.){
     vec2 st=abs(n.y)>.5?p.xz:vec2(abs(n.z)>.5?p.x:p.z,p.y);
     interior*=.75+.13*n.y+.11*n.x-.06*n.z+.28*texture2D(stone,st*1.12).r;
     interior+=vec3(.113,.102,.083)*pow(1.-min(1.,abs(dot(n,d))),3.);
   }
   if(o.y>.91&&o.y<.928&&desk<.01){
     float pad=length(max(abs(o.xz-vec2(.47,-5.12))-vec2(.72,.39),0.));
     float column=length(o.xz-vec2(-.4,-5.05));
     interior*=.7+.30*smoothstep(0.,.093,min(pad,column-.15));
   }
   gl_FragColor=vec4(interior,1.);
   return;
  }
  // Poured concrete and bridge soffits. Only nearby beams sample grain or
  // show formwork ties. The existing stone image supplies the aggregate.
  if(k>=56.&&k<60.&&dist<147.){
    vec2 st=abs(n.y)>.5?p.xz:vec2(abs(n.z)>.5?p.x:p.z,p.y);
    vec2 part=abs(fract((st+.062)/vec2(1.5,.92))-.5);
    float grain=texture2D(stone,st*vec2(.328,.299)).g;
    float seam=smoothstep(.485,.498,max(part.x,part.y));
    float amount=1.-smoothstep(33.,128.,dist);
    base*=mix(1.,.889+.31*grain-.127*seam,amount);
    if(dist<29.){
      vec2 hole=(part-vec2(.327,.274))*vec2(1.5,.92);
      base*=1.-.34*(1.-smoothstep(.012,.028,length(hole)));
    }
    if(k==59.){
      base*=.67+.33*smoothstep(.09,1.2,p.y);
      if(p.y>.19&&p.y<1.14){
        float stripe=step(.5,fract((p.y+st.x*.78)*2.63));
        base=mix(base,mix(vec3(.133,.143,.168),vec3(.9,.64,.14),stripe),.92*amount);
      }
      if(p.y>1.14&&p.y<1.19)base*=.6;
    }
    if(k==57.||k==58.){
      float u=k==57.?p.z:p.x;
      float a=abs(fract((u+.33)/.75)-.5);
      float side=1.-smoothstep(.24,.47,a);
      float bay=abs(fract(((k==57.?p.x:p.z)+12.)/24.)-.5);
      base*=mix(1.,.67+.29*side-.245*smoothstep(.45,.5,bay),amount);
    }
  }
  float lit=k==4.?.75:max(dot(sun,n),0.);
  float vis=lit>.01?sh(p+n*.16):0.;
  vec3 ambient=mix(vec3(.565,.636,.74),vec3(.47,.49,.61),sunset);
  vec3 beam=mix(vec3(.653,.577,.44),vec3(.68,.39,.2),sunset);
  vec3 color=base*(ambient+beam*lit*vis);
  if(night>.001)color*=mix(vec3(1.),vec3(.251,.3,.453)+.066*afterglow,night);
  ${poolLighting}
  // Window reflections only cost a sky lookup for reflective materials.
  if(k==10.||k==15.||k==16.){
    float glass=(k==16.?.42:1.)*smoothstep(.02,.18,base.b-base.r+.082);
    vec3 ref=reflect(d,n);
    float f=1.-abs(dot(n,d));
    color=mix(color,sky(ref)*vec3(.76,.91,1.),glass*(.115+.4*f*f*f)*smoothstep(0.,22.,p.y));
  }
  // Turn on individual rooms, preserving the mullions, shadows and balcony
  // rails. The same room keeps its light when crossing a district boundary.
  if(sunset>.002&&k>=10.&&k<18.){
    bool home=k==12.||k==14.||k==16.;
    float bays=home?3.:k==10.?8.:k==13.?4.:k==15.?7.:6.;
    vec2 cell=v*vec2(bays,4.);
    vec2 edge=abs(fract(cell)-.5);
    float row=fract(cell.y);
    vec2 id=floor(cell);
    float seed=dot(id,vec2(23.73,118.31))+floor(dot(p.xz,n.xz)*2.+.1);
    float light=fract(sin(seed)*10623.73);
    float pane=1.-smoothstep(.36,.49,edge.x);
    pane*=smoothstep(home?.37:.05,home?.54:.17,row)*(1.-smoothstep(.79,.95,row));
    float frame=smoothstep(.13,.26,base.b+.09)*(1.-smoothstep(.57,.88,base.r));
    if(k!=10.&&k!=15.)frame*=1.-smoothstep(.46,.73,(base.r+base.g)*.5);
    vec3 warmth=mix(vec3(1.,.59,.29),vec3(.82,.90,.9),home?.04:smoothstep(.78,.99,light));
    color+=warmth*(.34+.35*light)*frame*pane*step(home?.46:.60,light)*sunset;
  }
  if(sunset>.002&&k>=20.&&k<24.){
    bool top=v.y>.5;
    float x=top?.5:k==21.?.648:.635;
    vec2 a=abs(v-vec2(x,top?.779:.264));
    float glass=(1.-smoothstep(.15,.185,a.y))*(1.-smoothstep(top?.265:.155,top?.296:.189,a.x));
    float level=smoothstep(.16,.433,base.b);
    float intensity=fract(dot(floor((p.xz+1.)/12.),vec2(.54,.303))+(top?.37:0.));
    color+=vec3(1.,.57,.18)*sunset*(.19+.57*intensity)*glass*level;
  }
  if(k>=30.&&k<56.)color=mix(color,base*vec3(1.15,1.05,.93),.28+.48*sunset);
  if(k==5.)color=base*(1.+.4*sunset);
  if(k==9.){
    vec2 junction=floor(p.xz/24.+.5);
    float seconds=mod(trafficTime+dot(junction,vec2(3.,5.))+${signalHalf}. *abs(n.z),${2 * signalHalf}.);
    float phase=seconds<${green}.?0.:seconds<${green + amber}.?1.:2.;
    float lamp=floor(v.x*3.);
    vec3 lens=lamp==0.?vec3(.04,1.,.76):lamp==1.?vec3(1.,.71,.07):vec3(1.,.075,.05);
    vec2 led=vec2(fract(v.x*3.),v.y)-.5;
    float r=length(led);
    float shine=1.-smoothstep(.27,.36,r);
    float on=1.-step(.1,abs(lamp-phase));
    color=vec3(.13,.16,.19)*(.82+.37*v.y);
    color*=.63+.37*smoothstep(.36,.41,r);
    color+=shine*(lens*(.097+.85*on)+vec3(.18)*on*(1.-smoothstep(.02,.27,r)));
    color+=lens*on*(1.-smoothstep(.3,.524,r))*.26;
  }
  if(k==83.){
    vec2 q=abs(fract(v)-.5);
    float edge=smoothstep(.468,.493,max(q.x,q.y));
    vec2 line=abs(fract(6.*v)-.5);
    float seam=smoothstep(.45,.48,max(line.x,line.y))*(1.-smoothstep(21.,61.,dist));
    color+=vec3(.097,.163,.253)*(.48+.39*seam+.24*n.y)*(1.-night*.59);
    color=mix(color,vec3(.66,.739,.793)*(1.-.6*night),edge);
  }
  if(k==84.&&dist<67.){
    float rib=1.-smoothstep(.37,.464,abs(fract(v.y*17.)-.5));
    color*=.72+.47*rib;
    if(abs(v.x-.5)>.454||abs(v.y-.5)>.456)color+=vec3(.146);
  }
  if(k==69.){
    vec2 local=p.xz-24.*floor(p.xz/24.+.5);
    float r=length(local);
    vec2 micro=texture2D(street,local*.37+vec2(.043,-.056)*time).rg-.341;
    float splash=1.-smoothstep(.0,.43,abs(r-(p.y>1.?.87:1.537)));
    float rip=.5+.5*sin(r*25.-time*6.+micro.y*7.);
    float fres=pow(clamp(1.+d.y,0.,1.),3.);
    color=color*vec3(.67,.78,.81)+vec3(.119,.29,.25)*(.31+.86*micro.x)+vec3(.74,.88,.91)*(.46*fres+.21*rip*splash);
    color*=.83+.17*smoothstep(.0,.31,2.43-r);
  }
  if(k==71.){
    vec2 st=vec2(v.x*13.,v.y*2.36);
    float id=floor(st.x);
    vec2 t=vec2(fract(st.x)-.5,st.y-1.02-.74*fract(.428*id+p.x*.42));
    float r=length(t);
    float petal=sin(atan(t.x,t.y)*6.+id);
    if(r>.283+.1*petal){
      if(t.y>0.||abs(t.x)>.024)discard;
      color=vec3(.268,.412,.177);
    }else color=r<.112?vec3(.96,.75,.19):base*(.85+.22*petal+.28*t.y);
  }
  if(k==72.){
    vec2 q=v/vec2(.512,.82)-.5;
    float r=length(q);
    if(p.y<.38){
      if(r>.32)discard;
      color=vec3(.254,.249,.178)*(.87+.69*r);
    } else {
      vec2 local=p.xz-24.*floor(p.xz/24.+.5);
      if(dot(local,local)>5.81||q.y>.26||abs(r-.42-.033*sin(9.*q.y+time*4.))>.018)discard;
      color=vec3(.674,.865,.891);
    }
  }
  if(k==70.){
    float sheet=abs(v.x-.5);
    float pour=sin(62.*v.y-11.9*time+7.*sheet);
    float strand=fract(3.*v.x+pour*.13);
    if(sheet>.43+.062*pour||strand<.154)discard;
    color=mix(vec3(.34,.71,.865),vec3(.938,.998,1.),.39+.19*pour+.31*strand);
    color*=mix(vec3(1.),vec3(.97,.769,.65),sunset);
  }
  if(k==4.&&abs(dot(d,n))<mix(.42,.22,smoothstep(3.,12.,dist)))discard;
  if(k>=10.&&k<30.)color*=.82+.18*smoothstep(0.,12.,p.y);
  float f=1.-exp(-pow(dist*fog,1.85));
  gl_FragColor=vec4(mix(color,haze(),f),1.);
 }`
  })
  const shade = new T.ShaderMaterial({
    uniforms: { tree: U.tree, time: U.time },
    side: T.DoubleSide,
    vertexShader: vert,
    colorWrite: false,
    fragmentShader: `
 uniform sampler2D tree; varying vec4 hue; varying vec2 v;
 void main(){if(hue.a==4.&&texture2D(tree,v).a<.5)discard;gl_FragColor=vec4(1.);}`
  })
  function bake(city, x = -35, z = 0) {
    light.position.set(x + 435, 730, z + 300)
    light.lookAt(x, 0, z)
    light.updateMatrixWorld()
    U.lightVP.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    const save = renderer.getRenderTarget(),
      xr = renderer.xr.enabled
    renderer.xr.enabled = false
    city.overrideMaterial = shade
    renderer.setRenderTarget(rt)
    renderer.clear()
    renderer.render(city, light)
    city.overrideMaterial = null
    renderer.setRenderTarget(save)
    renderer.xr.enabled = xr
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(2050, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: U,
      depthWrite: false,
      vertexShader: `
  varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}`,
      fragmentShader:
        skyFn +
        `varying vec3 dir;void main(){gl_FragColor=vec4(sky(normalize(dir)),1.);
       if(night>.1&&dir.y>0.){
         vec3 u=normalize(dir);
         // Stable cells in the upper hemisphere, even when facing north or south.
         vec2 st=u.xz*(223./(1.+u.y));
         float seed=fract(sin(dot(floor(st),vec2(17.13,81.2)))*137.21);
         float stars=step(.978,seed)*(1.-smoothstep(.017,.24,length(fract(st)-.5)));
         gl_FragColor.rgb+=vec3(.57,.567,.426)*stars*night*smoothstep(.0,.31,u.y);
       }}`
    })
  )
  dome.frustumCulled = false
  dome.renderOrder = 20
  const water = new T.Mesh(
    new T.PlaneGeometry(4300, 4300).rotateX(-Math.PI / 2).translate(0, -1.25, 0),
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader: `
 varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        skyFn +
        `
 varying vec3 p;
 uniform sampler2D street;
 uniform vec4 wake;
 uniform float wash;
 uniform highp sampler2DShadow depth;
 uniform mat4 lightVP;
 void main(){
 vec3 r=p-eye;float dist=length(r);r=normalize(r);vec2 uv=p.xz*vec2(.006,.03);
 vec2 a=texture2D(street,uv+time*.006).rg-.36;
 vec2 b=texture2D(street,uv.yx*2.-time*.009).gr-.36;
 vec3 n=normalize(vec3(a.x+b.x,1.,a.y+b.y));
 vec3 ref=reflect(r,n);
 float f=pow(max(0.,1.+r.y),3.);
 vec3 c=mix(mix(vec3(.035,.345,.426),vec3(.145,.265,.35),sunset),sky(ref),.15+f*.68);
 c+=.02*sin(.2*p.z+.37*p.x+a.x*2.+time*.5)*vec3(.14,.45,.7);
 c+=vec3(1.,.84,.63)*pow(max(0.,dot(ref,normalize(vec3(.58,.72,.36)))),200.)*.8;
 // Reuse the surface roughness for broken, diverging trails along the hull.
 if(wash>.02&&dist<38.){
   vec2 delta=p.xz-wake.xy;
   float aft=dot(delta,wake.zw)+5.3;
   float side=abs(dot(delta,vec2(wake.w,-wake.z)));
   float channel=abs(side-.89-.32*aft+(a.x+b.y)*1.3);
   float foam=1.-smoothstep(.14,.65+.06*max(aft,0.),channel);
   foam*=smoothstep(.2,2.6,aft)*(1.-smoothstep(5.,29.,aft));
   c=mix(c,vec3(.76,.89,.89),wash*foam*clamp(.47+a.x-b.x,.12,.9));
 }
 // Reuse the city bake. Darken the water below the bridge and pontoons.
 vec3 q=(lightVP*vec4(p,1.)).xyz*.5+.5;
 float fade=1.-smoothstep(.44,.5,max(abs(q.x-.5),abs(q.y-.5)));
 if(fade>0.)c*=1.-.38*fade*(1.-texture(depth,q));
 if(night>.001){
    vec3 water=c*vec3(.221,.36,.541);
    float shimmer=clamp(1.1+5.3*(a.y+b.y),0.,1.);
    float ripples=.58+.42*sin(8.*p.x+4.*p.z+4.8*time+a.y*64.);
    float lamps=pow(max(0.,cos(44.*r.z+3.*a.y)),4.);
    water+=vec3(.148,.254,.477)*shimmer*ripples*lamps;
    float band=pow(max(0.,r.x+.15*a.x),11.);
    float glint=max(0.,dot(ref,luna));
    water+=vec3(.64,.776,.927)*pow(glint,79.)*(.11+.88*ripples);
    water+=afterglow*vec3(.58,.63,.766)*shimmer*band*(.11+.89*ripples);
    c=mix(c,water,night);
 }
 gl_FragColor=vec4(mix(c,haze(),smoothstep(450.,1460.,dist)),1.);
 }`
    })
  )
  water.renderOrder = 15
  return { mat, bake, dome, water, U }
}
const white = 0xffffff
// Batch the static city into indexed surfaces, with material region stored per vertex.
export class Batch {
  constructor() {
    this.pos = []
    this.colors = []
    this.norm = []
    this.uv = []
    this.index = []
    this.x = 0
    this.z = 0
  }
  move(x, z) {
    this.x = x
    this.z = z
  }
  quad(a, b, c, d, col = white, k = 0, u = 1, v = 1) {
    let start = this.pos.length / 3
    const m = new V()
      .fromArray(b)
      .sub(new V().fromArray(a))
      .cross(new V().fromArray(c).sub(new V().fromArray(a)))
      .normalize()
    for (let j of [a, b, c, d]) {
      this.pos.push(j[0] + this.x, j[1], j[2] + this.z)
      this.norm.push(m.x, m.y, m.z)
      this.colors.push((col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, k)
    }
    this.uv.push(0, 0, u, 0, u, v, 0, v)
    this.index.push(start, start + 1, start + 2)
    // Caps and pitched gables sometimes use only the first triangle.
    if (
      !(d[0] === c[0] && d[1] === c[1] && d[2] === c[2]) &&
      !(d[0] === a[0] && d[1] === a[1] && d[2] === a[2])
    )
      this.index.push(start, start + 2, start + 3)
  }
  floor(x, y, z, w, d, col, k = 0, scale = 5) {
    let l = x - w / 2,
      r = x + w / 2,
      t = z - d / 2,
      b = z + d / 2
    this.quad([l, y, b], [r, y, b], [r, y, t], [l, y, t], col, k, w / scale, d / scale)
  }
  wall(x, y, z, w, h, angle, col, k = 0, u = 1, v = 1) {
    let X = (Math.cos(angle) * w) / 2,
      Z = (-Math.sin(angle) * w) / 2
    this.quad(
      [x - X, y, z - Z],
      [x + X, y, z + Z],
      [x + X, y + h, z + Z],
      [x - X, y + h, z - Z],
      col,
      k,
      u,
      v
    )
  }
  box(x, y, z, w, h, d, col, k = 0, u = 1, v = 1, top = col, underside = 0) {
    if (h <= 0) return
    this.wall(x, y, z + d / 2, w, h, 0, col, k, u, v)
    this.wall(x + w / 2, y, z, d, h, Math.PI / 2, col, k, u, v)
    this.wall(x, y, z - d / 2, w, h, Math.PI, col, k, u, v)
    this.wall(x - w / 2, y, z, d, h, -Math.PI / 2, col, k, u, v)
    this.floor(x, y + h, z, w, d, top)
    if (y > 0.2)
      this.quad(
        [x - w / 2, y, z - d / 2],
        [x + w / 2, y, z - d / 2],
        [x + w / 2, y, z + d / 2],
        [x - w / 2, y, z + d / 2],
        col,
        underside
      )
  }
  beam(a, b, r, col, sides = 5, rt = r) {
    let A = new V(...a),
      B = new V(...b),
      dir = B.clone().sub(A).normalize()
    let n = new V(0, 1, 0)
    if (Math.abs(dir.y) > 0.96) n.set(1, 0, 0)
    n.cross(dir).normalize()
    let l = A.clone().addScaledVector(n, r),
      t = B.clone().addScaledVector(n, rt)
    for (let j = 1; j <= sides; j++) {
      n.applyAxisAngle(dir, (2 * Math.PI) / sides)
      let L = A.clone().addScaledVector(n, r),
        T = B.clone().addScaledVector(n, rt)
      this.quad(l.toArray(), L.toArray(), T.toArray(), t.toArray(), col)
      if (r > 0.75) this.quad(t.toArray(), T.toArray(), B.toArray(), B.toArray(), col)
      l = L
      t = T
    }
  }
  geo() {
    let g = new T.BufferGeometry()
    for (let [name, array, n] of [
      ['position', this.pos, 3],
      ['uv', this.uv, 2],
      ['normal', this.norm, 3],
      ['tint', this.colors, 4]
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(array, n))
    g.setIndex(this.index)
    return g
  }
  cityMesh(mat, compact = false) {
    // One bit of the material byte selects a piecewise fixed-point scale.
    // Signs, windows and walls use 1/4096. Long runs of paving and tactile
    // strips exceeding eight repeats use 1/256. Positions keep full precision.
    const fixed =
      compact &&
      this.uv.every((n) => n >= 0 && n <= 135.996) &&
      this.colors.every((n, i) => (i & 3) !== 3 || n < 128)
    const g = new T.BufferGeometry()
    const tint = new Uint8Array(this.colors.length)
    for (let i = 0; i < tint.length; i++)
      tint[i] = (i & 3) === 3 ? this.colors[i] + (fixed ? 128 : 0) : Math.round(this.colors[i] * 255)
    const normals = new Int8Array(this.norm.length)
    for (let i = 0; i < normals.length; i++) normals[i] = Math.round(this.norm[i] * 127)
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
    g.setAttribute('tint', new T.BufferAttribute(tint, 4))
    if (fixed) {
      const uv = new Uint16Array(this.uv.length)
      for (let i = 0; i < uv.length; i++) {
        const n = this.uv[i]
        uv[i] = Math.round(n <= 8 ? n * 4096 : 32768 + (n - 8) * 256)
      }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    } else g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.index)
    return new T.Mesh(g, mat)
  }
  mesh(mat) {
    return new T.Mesh(this.geo(), mat)
  }
}
