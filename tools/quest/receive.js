import { tr } from './i18n.js'
import { fingerprint, parcel } from './parcel.js'
import { $, bytes, digest, wait, format, screen, progress, reload, dial } from './shared.js'

async function verified(data, size = bytes, expected = digest) {
  if (!(data instanceof Uint8Array) || data.length !== size) return false
  return (await fingerprint(data)) === expected
}
// The only thing stored is a copy of the verified bundle, local to this browser.
function cache(op, data) {
  return new Promise((resolve, reject) => {
    // Preserve local game bundles from the previous name.
    const req = indexedDB.open('shiomi-bay-local', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('package')
    req.onerror = req.onblocked = () => reject(Error())
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction('package', op === 'get' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('package')
      const query = op === 'put' ? store.put(data, 'current') : store[op]('current')
      tx.oncomplete = () => resolve(query.result)
      tx.onabort = () => reject(Error())
      db.close()
    }
  })
}
function remove() {
  screen(
    tr('この端末から削除しますか？'),
    tr('街の記録は残ります。遊ぶには Mac から再転送してください。'),
    tr('戻る'),
    reload,
    tr('削除する'),
    async () => {
      try {
        await cache('delete')
        reload()
      } catch {
        screen(
          tr('削除できませんでした'),
          tr('ブラウザーの設定からこのサイトのデータを削除してください。'),
          tr('戻る'),
          reload
        )
      }
    }
  )
}
async function launch(data, save = false, city = null) {
  screen(
    tr('起動しています'),
    save ? tr('このブラウザーにゲームを保存します。') : tr('読み込み中です。そのままお待ちください。')
  )
  if (save) {
    try {
      await cache('put', data)
    } catch {
      screen(
        tr('保存できませんでした'),
        tr('空き容量とブラウザーの設定を確認してください。今回は保存せずに遊べます。'),
        tr('今回だけ遊ぶ'),
        () => launch(data, false, city)
      )
      return
    }
  }
  try {
    await wait(80)
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
    const html = await new Response(stream).text()
    // Only reachable from verified(), including for locally stored data.
    // Stay in the top-level HTTPS context for immersive WebXR.
    document.open()
    // A save is strictly data. The game reads it once and validates it again.
    // Never concatenate the save with the trusted document or cache it here.
    if (city) Object.defineProperty(window, '__cityscaleDelivery', { value: city, configurable: true })
    document.write(html)
    document.close()
  } catch {
    screen(
      tr('起動できませんでした'),
      tr('ほかのタブを閉じ、ブラウザーを更新してください。'),
      tr('戻る'),
      reload
    )
  }
}
function begin(saved = null) {
  const random = crypto.getRandomValues(new Uint32Array(2))
  const id = String(100000 + (random[0] % 900000))
  const pin = String(random[1] % 10000).padStart(4, '0')
  screen(tr('番号を準備中'), tr('しばらくお待ちください。'), null, null, tr('中止'), reload)
  dial(
    id,
    () => {
      screen(
        tr('受け取り番号'),
        saved
          ? tr('Macの送信画面で街の記録を選び、この番号を入力してください。番号は5分間有効です。')
          : tr('この10桁を Mac の送信画面に入力してください。番号は5分間有効です。'),
        null,
        null,
        tr('中止'),
        reload
      )
      $('#number').textContent = format(id + pin)
      $('#number').hidden = false
    },
    (c, s) => {
      let finishing = false,
        packet
      c.on('open', () => {
        if (!s.active) return
        screen(
          saved ? tr('街の記録を受け取り中') : tr('ゲームを受け取り中'),
          tr('この画面を開いたままにしてください。'),
          null,
          null,
          tr('中止'),
          reload
        )
        progress(0)
        packet = parcel(bytes, saved)
        c.send((saved ? 'reuse/' : 'hello/') + digest + '/' + pin)
      })
      c.on('data', async (part) => {
        if (finishing || !s.active) return
        if (part === 'done') {
          finishing = true
          screen(tr('受け取り完了まであと少し'), tr('データが正しいか確認しています。'))
          let result
          try {
            result = await packet.finish(digest)
          } catch {
            return s.error(tr('データが一致しません。ゲームは起動していません。'))
          }
          if (!s.active) return
          const { game: data, city } = result
          c.send('ok')
          // A receipt may close the channel before the user's next click.
          s.finish()
          if (saved) {
            screen(
              tr('街の記録が届きました'),
              tr('ゲームを開いて、届いた街を確認しましょう。入れ替えはキャンセルできます。'),
              tr('街を確認する'),
              () => launch(data, false, city),
              tr('受け取りをやめる'),
              reload
            )
            return
          }
          screen(
            tr('Cityscale VR が届きました'),
            city
              ? tr('街の記録も届きました。ゲームを開いたら入れ替える前に内容を確認してください。')
              : tr('保存すると、次回はここから遊べます。起動後は「VR」を選んでください。'),
            tr('保存して遊ぶ'),
            () => launch(data, true, city),
            tr('今回だけ遊ぶ'),
            () => launch(data, false, city)
          )
          return
        }
        try {
          packet.push(part)
        } catch {
          return s.error(tr('データの形式が違います。Mac で送信用ファイルを確認してください。'))
        }
        const { offset, size } = packet
        if (offset % 262144 === 0 || offset === size || offset === bytes) {
          s.arm()
          progress(offset, size)
        }
      })
    }
  )
}
async function init() {
  if (!window.isSecureContext || !crypto.subtle || !window.DecompressionStream) {
    screen(
      tr('ブラウザーを確認してください'),
      tr('最新の Quest ブラウザーで、https から始まる受け取りページを開いてください。')
    )
    return
  }
  try {
    const data = await cache('get')
    if (await verified(data)) {
      screen(
        tr('Cityscale VR を遊ぶ'),
        tr('このブラウザーに保存済みです。Mac への接続は不要です。'),
        tr('ゲームを開く'),
        () => launch(data),
        tr('ゲーム本体を削除'),
        remove
      )
      const city = document.createElement('button')
      city.id = 'receiveCity'
      city.textContent = tr('街だけを受け取る')
      city.onclick = () => begin(data)
      $('#alt').before(city)
      return
    }
    const savedVersions = [
      ['0.17.1', 5808102, '510f3307f0c43c0b19a0844e1629c237bd929edd89a2f41c2eceaf672141a21f'],
      ['0.17.0', 5808139, '7298abe677188ceb6742eaeab2a193dfca111b9de98c14e277e6582b285ac6fe'],
      ['0.16', 5081623, '1696d0dda42a107ecc0b13c0a5c30be5f3fd91af4d268ac6b022146c71f8e7ee'],
      ['0.15', 5072132, 'e251bba8ddcb36874230969d081bca7773ef7c373f857daec26058cf2043becc'],
      ['0.14', 5072041, 'b4500196603f1ac7185e9f99a7c5c74d9bc9a448fa70df89e98f3b2d64810d76'],
      ['0.13', 5069161, '933bce409f2de29812e31b26bdc49a73d68683bcbaaaff64e4be935eafd796b7'],
      ['0.12', 5057648, '22d8bed9aed28df4ac7c46056e46f48cf0354c81ea90629a5f0c699dfba4b4e5'],
      ['0.11', 5046558, '61fb6844c63efdec88a1fb12d6d0e26ea1c939da4ca35171fe8c98ea477fb916'],
      ['0.10', 5037973, 'd21b081bfec1ed503202786b371b8f3730da4067be54b8aa23681bd0fb635ff0'],
      ['0.9', 5028331, 'b4cc2f2ef5abc001d5b2a8cc3499e04a09d69e04a42dde680eb4fe68552db637'],
      ['0.8', 5011351, 'c3cbe9e4dbf7d113486dd3fc9ede2c76b153ccd8854bffdd2fdc72d1dc0e56d1'],
      ['0.7', 4996445, '5d61450b63dbeb0b800ad8570e36697e9cfcac4e377a0a9209f1bdf98a5ee9a2'],
      ['0.6', 4985412, 'beb5940e0fcdef7c8a6aed7afa8c3a34379ee79f5a4c6c31427f8d181b3b0829'],
      ['0.5', 4756769, 'f545bfde70984f2167bf95e00841eb9efeb804a75a764cdf10c9170bcd8fd0de'],
      ['0.4', 4736868, '9f27bc6a20fced65fc02e63eefde123af9857bf06ba3623e7d745678058c6531'],
      ['0.3', 4719578, '13c0b5f9e2005f8a80091a160f756dc4764c021b6424dedc4cff2b1c362aac9c'],
      ['0.2', 4706415, '81e6d2498d5df3a39bc7a4298a36bdc1219c6d87cf4e5b0426b729b5fee5db78'],
      ['0.1', 3769126, '260a1f10716e24d6dd987bf5b152055e8f65ee7a1b697e4b829df49e2759b916']
    ]
    let prior = ''
    for (const [label, length, hash] of savedVersions) {
      if (await verified(data, length, hash)) {
        prior = label
        break
      }
    }
    if (prior) {
      screen(
        tr('Cityscale VR 0.17 への更新'),
        tr(
          'このブラウザーには旧版があります。街の記録を引き継いで遊べます。Mac で最新版の送信用ファイルを開いてください。'
        ),
        tr('受け取り番号を出す'),
        () => begin(),
        tr('保存済みの旧版を開く') + ' (' + prior + ')',
        () => launch(data)
      )
      return
    }
    if (data) {
      screen(
        tr('ゲームを更新しましょう'),
        tr('保存版と新しいバージョンが異なります。Mac で最新の送信用ファイルを開いてください。'),
        tr('受け取り番号を出す'),
        () => begin(),
        tr('ゲーム本体を削除'),
        remove
      )
      return
    }
  } catch {}
  screen(
    tr('Cityscale VR を受け取る'),
    tr('Cityscale VR 0.17　Mac と同じ Wi-Fi に接続し、ここで発行した番号を Mac 側に入力してください。'),
    tr('受け取り番号を出す'),
    () => begin()
  )
}
init()
