// Optional local guide. Keep it alongside the desktop game and sender.
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import pkg from '../package.json' with { type: 'json' }
import { execFileSync } from 'node:child_process'
const slides = ['day', 'terminal', ['en-train', 'ja-train'], ['en-nightfront', 'ja-nightfront'], 'fireworks']
const urls = new Map()
function image(file) {
  if (!urls.has(file))
    urls.set(
      file,
      'data:image/jpeg;base64,' + readFileSync('docs/images/' + file + '.jpg').toString('base64')
    )
  return urls.get(file)
}
const shots = slides.map((slide) => (Array.isArray(slide) ? slide.map(image) : [image(slide)]))
const html = readFileSync('tools/start.html', 'utf8')
  .replace('<!--LICENSE-->', () => '<!--\n' + readFileSync('LICENSE', 'utf8') + '-->')
  .replaceAll('{{version}}', pkg.version)
  .replace('PHOTO_ARRAY', () => JSON.stringify(shots))
mkdirSync('dist', { recursive: true })
writeFileSync('dist/Cityscale-VR-Start.html', html)
execFileSync(process.execPath, ['tools/charter.mjs'])
copyFileSync('review/Cityscale-Gold-City.json', 'dist/Cityscale-Gold-City.json')
console.log('Created dist/Cityscale-VR-Start.html and sample city')
