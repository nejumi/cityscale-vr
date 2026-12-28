// Private sender and an independent, asset-free, public receiver. Never publish the sender.
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

const output = 'receiver'
const address = 'minato.nejumi-dqx.chatgpt.site'
const read = (f) => readFileSync(f, 'utf8')
const template = read('tools/quest/page.html')
const styles = read('tools/quest/style.css')
const library = read('tools/quest/lib/peerjs.min.js').replace(/\/\/# sourceMappingURL=.*/g, '')
const license = [
  'Cityscale VR\n' + read('LICENSE'),
  read('tools/quest/lib/peerjs.txt'),
  read('tools/quest/lib/peerjs-deps.txt')
]
  .join('\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const game = readFileSync('dist/Cityscale-VR.html')
assert(game.includes('window.files='))
const packed = gzipSync(game, { level: 6 })
const define = {
  __LENGTH__: String(packed.length),
  __SHA__: JSON.stringify(createHash('sha256').update(packed).digest('hex'))
}
async function page(side, fields) {
  const result = await build({
    entryPoints: ['tools/quest/' + side + '.js'],
    bundle: true,
    target: 'es2022',
    format: 'iife',
    minify: true,
    write: false,
    define
  })
  const script = (library + '\n;' + result.outputFiles[0].text).replace(/<\/script/gi, '<\\/script')
  const values = { side, styles, license, script, ...fields }
  return template.replace(/{{(\w+)}}/g, (_, k) => {
    assert(Object.hasOwn(values, k))
    return values[k]
  })
}
const receiver = await page('receive', {
  title: 'Cityscale VR Link | Quest 受け取り',
  input: '<div id="address" hidden></div><div id="pair" hidden></div>',
  footer: 'ゲームは Mac からこのブラウザーに直接届きます。',
  payload: ''
})
assert(Buffer.byteLength(receiver) < 180000)
assert(!/window\.files=|id="bundle"|data:.*?;base64,|fuji\.gz|\/Users\/|\/assets\//i.test(receiver))
mkdirSync(output, { recursive: true })
assert(
  readdirSync(output).every((n) => n === 'index.html'),
  'Unexpected file in public directory'
)
writeFileSync(output + '/index.html', receiver)
const sender = await page('send', {
  title: 'Cityscale VR Link | Mac から送信',
  input:
    '<span id="address" hidden>' +
    address +
    '</span><div id="pair" hidden><label for="code">Quest の受け取り番号</label><input id="code" inputmode="numeric" placeholder="000 000 0000" autocomplete="off" spellcheck="false"><input type="file" id="cityFile" accept=".json,application/json" hidden><button id="attach" type="button"></button><div id="cityNote" role="status" hidden></div></div>',
  footer: 'このファイルにはゲームが含まれています。公開しないでください。',
  payload: '<script id="bundle" type="application/octet-stream">' + packed.toString('base64') + '</script>'
})
writeFileSync('dist/Cityscale-VR-Quest-Send.html', sender)
console.log(
  'Public receiver',
  Buffer.byteLength(receiver),
  'bytes. Local sender',
  Buffer.byteLength(sender),
  'bytes. Transfer',
  packed.length,
  'bytes.'
)
