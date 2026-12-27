import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
let receive = await browser.newPage({
    locale: process.env.TEST_LOCALE || 'ja-JP',
    viewport: { width: 1024, height: 690 }
  }),
  send = await browser.newPage({
    locale: process.env.TEST_LOCALE || 'ja-JP',
    viewport: { width: 1152, height: 720 }
  })
for (const p of [receive, send]) {
  p.on('pageerror', (e) => console.log('error', e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 180))
  })
  p.setDefaultTimeout(16000)
}
const english = (process.env.TEST_LOCALE || 'ja-JP').startsWith('en')
try {
  await receive.goto(process.argv[2] || 'http://127.0.0.1:5241/')
  await send.goto('file://' + resolve('dist/Cityscale-VR-Quest-Send.html'))
  await receive.locator('#go').waitFor()
  await receive.screenshot({ path: 'review/receive.jpg' })
  await send.screenshot({ path: 'review/send.jpg' })
  await receive.locator('#go').click()
  await receive.locator('output').waitFor()
  let id = (await receive.locator('output').textContent()).replaceAll(' ', '')
  assert.match(id, /^\d{10}$/)
  await send.locator('input').fill(id)
  await send.locator('#go').click()
  await receive
    .getByText(english ? 'Save and play' : '保存して遊ぶ', { exact: true })
    .waitFor({ timeout: 38000 })
  console.log('received and verified')
  await receive.locator('#go').click()
  await receive.locator('#walk').waitFor()
  assert.equal(await receive.locator('html').getAttribute('lang'), english ? 'en' : 'ja')
  await receive.locator('#walk').click()
  await receive.locator('#feet').waitFor()
  await receive.reload()
  await receive.getByText(english ? 'Launch game' : 'ゲームを開く', { exact: true }).click()
  await receive.locator('#walk').waitFor()
  console.log('reopened from IndexedDB')
} catch (e) {
  console.log('failure', e.message.slice(0, 210))
  for (let p of [receive, send]) console.log(await p.locator('#heading, #note').allTextContents())
  process.exitCode = 1
} finally {
  await browser.close()
}
