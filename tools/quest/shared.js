import { language } from '../../src/locale.js'
import { tr, lang } from './i18n.js'
export const $ = (selector) => document.querySelector(selector)
const localeButton = $('#language')
localeButton.textContent = lang === 'ja' ? 'English' : '日本語'
localeButton.onclick = () => {
  language(lang === 'ja' ? 'en' : 'ja')
  location.reload()
}
if (lang === 'en') {
  document.title = document.body.classList.contains('send')
    ? 'Cityscale VR Link · Send'
    : 'Cityscale VR Link · Receive'
  for (const node of document.querySelectorAll('#heading, footer, details summary, details p, #pair label')) {
    node.textContent = tr(node.textContent)
  }
}
export const bytes = __LENGTH__
export const digest = __SHA__
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
export const format = (n) => [n.slice(0, 3), n.slice(3, 6), n.slice(6)].filter(Boolean).join(' ')

export function screen(title, instructions, main, action, second, other) {
  localeButton.hidden = !main || !!$('#number').textContent
  $('#deleteOld')?.remove()
  $('#receiveCity')?.remove()
  $('#heading').textContent = title
  $('#note').textContent = instructions
  $('#note').hidden = !instructions
  $('#bar').hidden = $('#number').hidden = $('#pair').hidden = $('#address').hidden = true
  for (const [id, label, handler] of [
    ['#go', main, action],
    ['#alt', second, other]
  ]) {
    const btn = $(id)
    btn.hidden = !label
    btn.textContent = label || ''
    btn.onclick = handler || null
  }
}
export function progress(n, total = bytes) {
  $('#bar').hidden = false
  $('#bar progress').value = n / total
  $('#bar span').textContent = Math.floor((100 * n) / total) + '%'
}
export const reload = () => location.reload()
export function fail(message) {
  screen(tr('もう一度接続しましょう'), message, tr('最初に戻る'), reload)
}
export function dial(id, ready, connect) {
  let peer,
    timer,
    link,
    stopped = false
  const key = 'cityscale-vr-1-'
  function stop(delay = 0) {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    if (delay > 0) setTimeout(() => peer?.destroy(), delay)
    else peer?.destroy()
  }
  function error(message) {
    if (stopped) return
    stop()
    fail(message)
  }
  function arm(
    ms = 45000,
    message = tr('通信が進みません。両方の端末で同じ Wi-Fi につなぎ、画面を開いたままにしてください。')
  ) {
    clearTimeout(timer)
    if (!stopped) timer = setTimeout(() => error(message), ms)
  }
  const session = {
    arm,
    stop,
    finish: () => stop(1000),
    error,
    get active() {
      return !stopped
    }
  }
  function bind(c) {
    if (stopped || link || !c || c.serialization !== 'raw') {
      c?.close()
      return
    }
    link = c
    arm()
    c.on('close', () => error(tr('接続が切れました。新しい番号でやり直してください。')))
    c.on('error', () => error(tr('端末間で通信できませんでした。同じ Wi-Fi に接続してください。')))
    connect(c, session)
  }
  try {
    arm(30000, tr('接続先が見つかりません。Wi-Fi とインターネット接続を確認してください。'))
    peer = new window.Peer(ready ? key + id : undefined, {
      debug: 0,
      config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
    })
    peer.on('error', (e) => {
      if (link?.open) return
      error(
        e.type === 'peer-unavailable'
          ? tr('該当する Quest が見つかりません。今表示されている番号を確かめてください。')
          : tr('接続を開始できません。インターネット接続を確認して、もう一度お試しください。')
      )
    })
    peer.on('call', (c) => c.close())
    peer.on('connection', (c) => (ready ? bind(c) : c.close()))
    peer.once('open', () => {
      if (stopped) return
      if (ready) {
        ready()
        arm(300000, tr('番号の有効期限が切れました。新しい番号を発行してください。'))
      } else bind(peer.connect(key + id, { serialization: 'raw', reliable: true }))
    })
    window.addEventListener('pagehide', stop, { once: true })
  } catch {
    error(tr('このブラウザーで直接接続を開始できません。'))
  }
}
