import { tr } from './i18n.js'
import { $, bytes, digest, wait, format, screen, progress, fail, reload, dial } from './shared.js'

const field = $('#pair input')
const digits = () => field.value.normalize('NFKC').replace(/\D/g, '').slice(0, 10)
function start() {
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
      sent = false
    c.on('data', async (msg) => {
      if (!s.active) return
      if (sent && msg === 'ok') {
        s.stop()
        screen(
          tr('Quest に届きました'),
          tr(
            'Quest で「保存して遊ぶ」か「今回だけ遊ぶ」を選んでください。このウィンドウは閉じて大丈夫です。'
          ),
          tr('別の端末に送る'),
          reload
        )
        return
      }
      if (verified) return s.error(tr('Quest で確認できませんでした。受け取り画面を開き直してください。'))
      if (typeof msg !== 'string' || msg.slice(0, -4) !== 'hello/' + digest + '/') {
        s.error(tr('バージョンが違います。最新の送信用ファイルと受け取り画面を開いてください。'))
        return
      }
      if (msg.slice(-4) !== code.slice(-4)) {
        s.error(tr('番号が一致しないため送信しませんでした。Quest で新しい番号を出してください。'))
        return
      }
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
        const text = atob($('#bundle').textContent)
        const data = new Uint8Array(bytes)
        if (text.length !== bytes) throw Error()
        for (let i = 0; i < bytes; i++) data[i] = text.charCodeAt(i)
        // Limit the ordered channel's queue so a slow device can keep up.
        const dc = c.dataChannel
        for (let offset = 0; offset < bytes; offset += 16384) {
          while (s.active && dc.bufferedAmount > 524288) await wait(12)
          if (!s.active) return
          dc.send(data.subarray(offset, offset + 16384))
          if (offset % 262144 === 0) {
            s.arm()
            progress(offset)
          }
        }
        sent = true
        dc.send('done')
        progress(bytes)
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
    tr('Cityscale VR 0.13　Quest のブラウザーで下のアドレスを開き、受け取り番号を出してください。'),
    tr('このQuestに送る'),
    start
  )
  $('#address').hidden = $('#pair').hidden = false
  field.addEventListener('input', () => {
    const code = digits()
    field.value = format(code)
    $('#go').disabled = code.length !== 10
  })
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !$('#go').disabled) $('#go').click()
  })
  $('#go').disabled = true
  if (!window.RTCPeerConnection) fail(tr('このファイルを Mac の Chrome で開いてください。'))
}
