import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
let code = await build({
  stdin: {
    contents: `
import * as T from 'three'
import {bodyPaint,exterior} from './src/exterior.js'
import {fleet} from './src/models.js'
let renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(1184,384);document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1184/384,.1,150)
scene.background=new T.Color(0xa2c3df)
const floor=new T.Mesh(new T.PlaneGeometry(150,150).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x646971}));scene.add(floor)
let tex=new T.TextureLoader().load(window.url,()=>{window.ready=true})
const paint=bodyPaint(tex,{eye:{value:camera.position},sunset:{value:0},fog:{value:.001}})
let obj=null;window.render=(kind,face)=>{
 if(obj)scene.remove(obj)
 obj=fleet(exterior(kind),1,[0xffffff],paint);obj.count=1
 obj.setMatrixAt(0,new T.Matrix4().makeTranslation(0,.005,0));scene.add(obj)
 const d=kind==='auto'?3.45:kind==='rail'?8.89:6.64
 camera.position.set(.82*d,.437*d,face*1.08*d);camera.lookAt(0,.167*d,.253*face*d)
 renderer.render(scene,camera)
}
`,
    resolveDir: process.cwd()
  },
  write: false,
  bundle: true,
  minify: true,
  format: 'iife'
})
let browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  let p = await browser.newPage({
    locale: process.env.TEST_LOCALE || 'ja-JP',
    viewport: { width: 1184, height: 384 }
  })
  p.on('pageerror', (e) => console.log(e.message))
  await p.setContent(
    '<body style="margin:0"><script>window.url="data:image/webp;base64,' +
      readFileSync('assets/fleet.webp').toString('base64') +
      '"</script></body>'
  )
  await p.addScriptTag({ content: code.outputFiles[0].text })
  await p.waitForFunction(() => window.ready)
  for (let name of ['auto', 'rail', 'bus'])
    for (let q of [1, -1]) {
      await p.evaluate(([n, q]) => render(n, q), [name, q])
      await p.screenshot({ path: 'review/' + name + q + '.jpg', quality: 95 })
    }
} finally {
  await browser.close()
}
