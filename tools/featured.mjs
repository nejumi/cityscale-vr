// Run tools/power.mjs and tools/cards.mjs in both locales first.
// The postcards are actual JPEGs downloaded with the game's Save JPEG button.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
mkdirSync('docs/images', { recursive: true })
async function prepare(from, to, width) {
  await sharp('review/' + from + '.jpg')
    .resize({ width })
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile('docs/images/' + to + '.jpg')
}
for (const lang of ['en', 'ja']) {
  for (const name of ['postcard', 'railcard', 'gallery', 'power-plan']) {
    const file = lang + '-' + name
    await prepare(file, file, name === 'power-plan' ? 1280 : 1080)
  }
}
await prepare('en-power-row', 'turbine', 1080)
await prepare('en-power-works', 'efficient', 1080)
await prepare('en-power-city', 'windfarm', 1320)
