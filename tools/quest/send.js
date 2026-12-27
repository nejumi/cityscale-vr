import { tr } from './i18n.js'
import { $, bytes, digest, wait, format, screen, progress, fail, reload, dial } from './shared.js'

import { encodeCity, decodeCity, maxSaveBytes } from '../../src/save.js'
import { fingerprint, frameSize } from './parcel.js'

const field = $('#code')
let attached = null,
  reading = false
function updateButton() {
  $('#go').disabled = reading || digits().length !== 10
  $('#attach').disabled = reading
  $('#attach').textContent = reading
    ? tr('街を確認中')
    : attached
      ? tr('選んだ街を外す')
      : tr('＋ 街の記録を選ぶ（任意）')
  $('#go').textContent = attached ? tr('街を含めて送る') : tr('このQuestに送る')
}
function resetAttachment(message = '') {
  attached = null
  $('#cityNote').hidden = !message
  $('#cityNote').textContent = message
  $('#cityFile').value = ''
  updateButton()
}
async function attachCity(file) {
  if (!file || reading) return
  reading = true
  resetAttachment()
  try {
    if (file.size > maxSaveBytes) throw Error()
    const city = decodeCity(await file.text())
    const body = new TextEncoder().encode(encodeCity(city))
    const hash = await fingerprint(body)
    attached = { body, hash }
    $('#cityNote').textContent =
      city.name + ' · ' + Object.keys(city.map).length + tr('区画　Questで入れ替えを確認できます。')
    $('#cityNote').hidden = false
  } catch {
    resetAttachment(tr('Cityscale VRで書き出した街のJSONを選んでください。'))
  } finally {
    reading = false
    updateButton()
  }
}
const digits = () => field.value.normalize('NFKC').replace(/\D/g, '').slice(0, 10)
function start() {
  if (reading) return
  const save = attached
  const code = digits()
  if (code.length !== 10) {
    field.focus()
    return
  }
  field.value = ''
  screen(
    tr('Quest を確認中'),
    tr('Quest の受け取り画面を開いたままにしてください。'),
    null,
    null,
    tr('中止'),
    reload
  )
  dial(code.slice(0, 6), null, (c, s) => {
    let verified = false,
      sent = false,
      reuse = false
    c.on('data', async (msg) => {
      if (!s.active) return
      if (sent && msg === 'ok') {
        s.stop()
        screen(
          tr('Quest に届きました'),
          save
            ? tr('Questで街の内容を確認してください。入れ替えるまでは元の街が残ります。')
            : tr(
                'Quest で「保存して遊ぶ」か「今回だけ遊ぶ」を選んでください。このウィンドウは閉じて大丈夫です。'
              ),
          tr('別の端末に送る'),
          reload
        )
        return
      }
      if (verified) return s.error(tr('Quest で確認できませんでした。受け取り画面を開き直してください。'))
      reuse = typeof msg === 'string' && msg.slice(0, -4) === 'reuse/' + digest + '/'
      if (!reuse && (typeof msg !== 'string' || msg.slice(0, -4) !== 'hello/' + digest + '/')) {
        s.error(tr('バージョンが違います。最新の送信用ファイルと受け取り画面を開いてください。'))
        return
      }
      if (msg.slice(-4) !== code.slice(-4)) {
        s.error(tr('番号が一致しないため送信しませんでした。Quest で新しい番号を出してください。'))
        return
      }
      if (reuse && !save)
        return s.error(
          tr('Questで街だけの受け取りを選んでいます。Macで街を選び、新しい番号で送り直してください。')
        )
      verified = true
      screen(
        tr('Quest に送っています'),
        tr('両方の画面を開いたままお待ちください。'),
        null,
        null,
        tr('中止'),
        reload
      )
      progress(0)
      try {
        const chunks = []
        if (!reuse) {
          const text = atob($('#bundle').textContent)
          const data = new Uint8Array(bytes)
          if (text.length !== bytes) throw Error()
          for (let i = 0; i < bytes; i++) data[i] = text.charCodeAt(i)
          chunks.push(data)
        }
        if (save) chunks.push(save.body)
        const total = (reuse ? 0 : bytes) + (save?.body.length || 0)
        // Limit the ordered channel's queue so a slow device can keep up.
        const dc = c.dataChannel
        if (save) dc.send('city/' + save.body.length + '/' + save.hash)
        let count = 0
        for (const data of chunks)
          for (let offset = 0; offset < data.length; offset += frameSize) {
            while (s.active && dc.bufferedAmount > 524288) await wait(12)
            if (!s.active) return
            const frame = data.subarray(offset, offset + frameSize)
            dc.send(frame)
            count += frame.length
            if (offset % 262144 === 0) {
              s.arm()
              progress(count, total)
            }
          }
        sent = true
        dc.send('done')
        progress(total, total)
        $('#note').textContent = tr('Quest が受け取ったデータを確認中です。')
      } catch {
        s.error(tr('送信が止まりました。両方の画面を開き直してください。'))
      }
    })
  })
}
if (location.protocol !== 'file:') {
  screen(tr('ファイルから開いてください'), tr('送信用ファイルは公開せず、Mac 上で直接開いてください。'))
} else {
  screen(
    tr('Cityscale VR を Quest に送る'),
    tr('Cityscale VR 0.16　Quest のブラウザーで下のアドレスを開き、受け取り番号を出してください。'),
    tr('このQuestに送る'),
    start
  )
  $('#address').hidden = $('#pair').hidden = false
  field.addEventListener('input', () => {
    const code = digits()
    field.value = format(code)
    updateButton()
  })
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !$('#go').disabled) $('#go').click()
  })
  $('#attach').onclick = () => (attached ? resetAttachment() : $('#cityFile').click())
  $('#cityFile').onchange = (e) => attachCity(e.target.files[0])
  updateButton()
  if (!window.RTCPeerConnection) fail(tr('このファイルを Mac の Chrome で開いてください。'))
}
