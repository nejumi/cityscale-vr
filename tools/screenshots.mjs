// Prepare matching English and Japanese screenshots for the two READMEs.
import { mkdirSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
mkdirSync('docs/images', { recursive: true })
for (const locale of ['en-US', 'ja-JP']) {
  const lang = locale.slice(0, 2)
  const shots = [
    'city-ui',
    'school',
    'clinic',
    'service-ui',
    'courses-ui',
    'office',
    'car',
    'guide-ui',
    'steering',
    'train',
    'policy-ui',
    'album-ui'
  ]
  if (lang === 'en') shots.push('day', 'gold', 'streets', 'gondola', 'glow', 'moorings')
  shots.push('mail-ui', 'proposal-ui', 'dispatch-ui', 'loads-ui', 'busfleet-ui', 'artery-ui', 'project-ui')
  shots.push('miniature', 'mayor', 'medal')
  const show = lang === 'en' ? ['fest-ui', 'fireworks'] : ['fest-ui']
  const views = ['nightfront']
  if (lang === 'en') views.push('nightday', 'nightbeacon', 'nightmoon')
  const port = ['route-ui', 'crane']
  if (lang === 'en') port.unshift('pond', 'homes', 'terminal', 'corridor')
  if (!process.argv.includes('--reuse'))
    execFileSync(process.execPath, ['tools/gallery.mjs', ...shots], {
      env: { ...process.env, TEST_LOCALE: locale },
      stdio: 'inherit'
    })
  if (!process.argv.includes('--reuse')) {
    execFileSync(process.execPath, ['tools/gallery.mjs', ...port], {
      env: { ...process.env, TEST_LOCALE: locale },
      stdio: 'inherit'
    })
    execFileSync(process.execPath, ['tools/gallery.mjs', ...show], {
      env: { ...process.env, TEST_LOCALE: locale },
      stdio: 'inherit'
    })
    execFileSync(process.execPath, ['tools/gallery.mjs', ...views], {
      env: { ...process.env, TEST_LOCALE: locale },
      stdio: 'inherit'
    })
    execFileSync(process.execPath, ['tools/charter-view.mjs'], {
      env: { ...process.env, TEST_LOCALE: locale },
      stdio: 'inherit'
    })
    copyFileSync('review/' + lang + '-gold-crest.jpg', 'review/' + lang + '-crest.jpg')
    execFileSync(process.execPath, ['tools/traffic.mjs'], {
      env: { ...process.env, TEST_LOCALE: locale },
      stdio: 'inherit'
    })
    copyFileSync('review/bus-front.jpg', 'review/' + lang + '-bus.jpg')
  }
  shots.push('bus', 'crest', ...port, ...show, ...views)
  for (const shot of shots) {
    let single = [
      'day',
      'fireworks',
      'nightday',
      'nightbeacon',
      'nightmoon',
      'streets',
      'gold',
      'gondola',
      'glow',
      'moorings',
      'terminal',
      'corridor',
      'pond',
      'homes'
    ].includes(shot)
    const width =
      shot === 'fireworks'
        ? 1440
        : shot === 'day' || shot === 'nightday'
          ? 1600
          : shot.includes('-ui')
            ? 1280
            : 960
    const path = 'docs/images/' + (single ? '' : lang + '-') + shot + '.jpg'
    await sharp('review/' + lang + '-' + shot + '.jpg')
      .resize({ width })
      .jpeg({ quality: 90, mozjpeg: true })
      .toFile(path)
  }
}
