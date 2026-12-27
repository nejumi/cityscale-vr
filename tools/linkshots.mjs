// Use only the saved-game and confirmation screens. No pairing screens or codes.
import sharp from 'sharp'
for (const lang of ['en', 'ja'])
  for (const view of ['saved', 'confirm']) {
    const file = lang + '-transfer-' + view + '.jpg'
    await sharp('review/' + file)
      .resize({ width: 1216 })
      .jpeg({ quality: 90, mozjpeg: true })
      .toFile('docs/images/' + file)
  }
