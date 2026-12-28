import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, readdirSync, mkdirSync } from 'node:fs'
let files = {}
for (let f of readdirSync('assets').filter((f) => !f.startsWith('.'))) {
  let [k, t] = f.split('.'),
    mime =
      t === 'bin'
        ? 'application/octet-stream'
        : t === 'mp3'
          ? 'audio/mpeg'
          : 'image/' + (t === 'jpg' ? 'jpeg' : t)
  files[k] = 'data:' + mime + ';base64,' + read('assets/' + f).toString('base64')
}
const font = 'data:font/woff2;base64,' + read('fonts/jp.woff2').toString('base64')
const credits = read('credits.txt', 'utf8') + '\nCityscale VR\n' + read('LICENSE', 'utf8')
let script = (
  await build({
    entryPoints: ['src/main.js'],
    minify: true,
    write: false,
    format: 'iife',
    bundle: true,
    target: 'es2022'
  })
).outputFiles[0].text
let data = read('index.html', 'utf8')
  .replace('/*CSS*/', () => read('style.css', 'utf8').replace('JPURL', font))
  .replace('/*FILES*/', () => 'window.files=' + JSON.stringify(files))
  .replace('/*JS*/', () => script.replace(/<\/script/gi, '<\\/script'))
  .replace('CREDITS', () => credits.replaceAll('&', '&amp;').replaceAll('<', '&lt;'))
mkdirSync('dist', { recursive: true })
write('dist/Cityscale-VR.html', data)
