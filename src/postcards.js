import * as T from 'three'
import { tr } from './i18n.js'
import { stampArt } from './stamp-art.js'

// Photos live outside the city save, in the current tab only.
const key = 'cityscale.postcards.1'
let photos,
  index = 0,
  preview = null,
  busy = false,
  failed = false
function album() {
  if (photos) return photos
  photos = []
  try {
    const items = JSON.parse(sessionStorage.getItem(key) || '[]')
    if (Array.isArray(items))
      photos = items
        .slice(0, 3)
        .filter(
          (s) =>
            typeof s === 'string' &&
            s.length < 1200000 &&
            /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(s)
        )
  } catch {
    /* Some local file contexts disable storage. */
  }
  return photos
}
function remember() {
  try {
    sessionStorage.setItem(key, JSON.stringify(photos))
  } catch {
    try {
      sessionStorage.removeItem(key)
    } catch {
      /* Memory-only album. */
    }
  }
}
function jpeg(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('JPEG'))
        const r = new FileReader()
        r.onload = () => resolve(r.result)
        r.onerror = () => reject(r.error)
        r.readAsDataURL(blob)
      },
      'image/jpeg',
      0.93
    )
  })
}
// One monoscopic render on demand. Restore the headset target and all
// controllers before yielding to the browser, even if readback fails.
async function eyeView(renderer, scene, camera, hide) {
  const w = 1026,
    h = 540
  const lens = new T.PerspectiveCamera(51, w / h, camera.near, camera.far)
  renderer.xr.getCamera().matrixWorld.decompose(lens.position, lens.quaternion, lens.scale)
  const target = new T.WebGLRenderTarget(w, h)
  const visible = hide.filter((item) => item?.visible)
  const previous = renderer.getRenderTarget(),
    enabled = renderer.xr.enabled
  const pixels = new Uint8Array(w * h * 4)
  let done
  try {
    try {
      for (const obj of visible) obj.visible = false
      renderer.xr.enabled = false
      renderer.setRenderTarget(target)
      renderer.render(scene, lens)
      done = renderer.readRenderTargetPixelsAsync(target, 0, 0, w, h, pixels)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.xr.enabled = enabled
      for (const obj of visible) obj.visible = true
    }
    await done
  } finally {
    target.dispose()
  }
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const g = out.getContext('2d'),
    image = g.createImageData(w, h)
  for (let y = 0; y < h; y++) image.data.set(pixels.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4)
  g.putImageData(image, 0, 0)
  return out
}

function print(view, small, { name, date, pop, seal }) {
  const card = document.createElement('canvas')
  const scale = small ? 0.75 : 1
  card.width = 1440 * scale
  card.height = 960 * scale
  const g = card.getContext('2d')
  g.scale(scale, scale)
  g.fillStyle = '#fff8e8'
  g.fillRect(0, 0, 1440, 960)
  const w = Math.min(view.width, view.height * 1.9),
    h = w / 1.9
  g.imageSmoothingQuality = 'high'
  g.drawImage(view, (view.width - w) / 2, (view.height - h) / 2, w, h, 36, 36, 1368, 720)
  g.fillStyle = '#133f49'
  g.font = 'bold 79px Georgia,JP,serif'
  g.fillText(name, 52, 857, 733)
  g.fillStyle = '#447171'
  g.font = 'bold 31px Arial,JP,sans-serif'
  g.fillText(date + '     /     ' + tr('人口') + '  ' + pop.toLocaleString('en-US'), 56, 917, 740)
  g.textAlign = 'right'
  g.fillStyle = '#bf5433'
  g.font = 'bold 37px Arial'
  g.fillText('CITYSCALE  VR', 1176, 916)
  g.strokeStyle = '#bf5433'
  g.lineWidth = 3
  for (let i = 0; i < 3; i++) {
    const y = 807 + 18 * i
    g.beginPath()
    g.moveTo(896, y)
    for (let x = 896; x < 1260; x += 96) g.bezierCurveTo(x + 38, y - 22, x + 58, y + 22, x + 96, y)
    g.stroke()
  }
  g.translate(1300, 852)
  g.rotate(0.135)
  g.drawImage(stampArt(seal), -91, -91, 182, 182)
  return jpeg(card)
}
export function cardState() {
  const url = album()[index]
  return {
    url,
    count: photos.length,
    index,
    busy,
    failed,
    image: preview?.src === url && preview?.naturalWidth ? preview : null
  }
}
export async function selectCard(step, refresh) {
  if (busy) return
  const list = album()
  if (step && list.length) index = (index + step + list.length) % list.length
  failed = false
  if (!list.length || preview?.src === list[index]) return refresh()
  const img = new Image()
  img.src = list[index]
  try {
    await img.decode()
  } catch {
    failed = true
  }
  if (list[index] === img.src) {
    preview = img
    refresh()
  }
}
export async function takePhoto(view, caption, refresh) {
  if (busy) return
  busy = true
  failed = false
  try {
    const { xr, renderer, scene, camera, hide } = view
    const frame = xr ? await eyeView(renderer, scene, camera, hide) : renderer.domElement
    const data = await print(frame, xr, caption)
    const image = new Image()
    image.src = data
    await image.decode()
    album().unshift(data)
    photos.length = Math.min(3, photos.length)
    remember()
    index = 0
    preview = image
  } catch {
    failed = true
  } finally {
    busy = false
    refresh()
  }
}
export function downloadCard() {
  const url = album()[index]
  if (!url) return
  const a = document.createElement('a')
  a.href = url
  a.download = 'Cityscale-VR-postcard.jpg'
  a.click()
}
export const cardTitle = () => tr('街の絵はがき')
const hint = () => tr('このタブで最新の3枚を見返せます。')
const shootLabel = () => (busy ? tr('現像中…') : tr('今の景色を撮る'))
const caption = () =>
  failed ? tr('撮影できませんでした。もう一度お試しください。') : tr('好きな景色を絵はがきにしよう。')
export function cardHTML(pill) {
  const { url, count, index } = cardState()
  return (
    (url
      ? '<img class="postcard" style="display:block;width:100%;border-radius:5px" alt="' +
        cardTitle() +
        '" src="' +
        url +
        '">'
      : '') +
    (!url || failed ? '<p>' + caption() + '</p>' : '') +
    (count > 1 ? pill('cardNext', tr('次の1枚') + '　' + (index + 1) + ' / ' + count) : '') +
    pill('shoot', shootLabel() + '<small>0</small>') +
    (url ? pill('frameCard', tr('執務室に飾って見に行く')) : '') +
    (url ? pill('cardSave', tr('JPEGを保存')) : '') +
    '<p>' +
    hint() +
    '</p>'
  )
}
export function cardXR({ g, text, btn, back, shutter, frameCard, refresh }) {
  const { image, count, index } = cardState()
  if (image) g.drawImage(image, 35, 250, 744, 496)
  else text(62, 476, caption(), 34, '#ffdf99', 681)
  text(815, 307, cardTitle(), 40, '#75ead0', 413)
  text(817, 363, hint(), 27, '#c3d6e2', 410)
  btn(811, 388, 424, 76, shootLabel(), shutter, true)
  if (image) btn(811, 571, 424, 76, tr('執務室に飾って見に行く'), frameCard)
  if (count > 1)
    btn(811, 479, 424, 75, tr('次の1枚') + '　' + (index + 1) + ' / ' + count, () => selectCard(1, refresh))
  if (failed && image) text(44, 722, caption(), 29, '#ff966c', 713)
  btn(811, 662, 424, 75, tr('視察に戻る'), back)
}

// A single replaceable canvas, independent of the album and city data.
// The same wall print stays up if a later photo displaces it from the album.
export function framedPrint(world) {
  const surface = document.createElement('canvas')
  surface.width = 768
  surface.height = 512
  const tex = new T.CanvasTexture(surface)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const picture = new T.Mesh(new T.PlaneGeometry(3.84, 2.56), new T.MeshBasicMaterial({ map: tex }))
  picture.rotation.y = Math.PI / 2
  picture.visible = false
  picture.name = 'Office postcard'
  world.add(picture)
  return {
    picture,
    set(image) {
      const g = surface.getContext('2d')
      const wood = g.createLinearGradient(0, 0, 233, 476)
      wood.addColorStop(0, '#855439')
      wood.addColorStop(0.5, '#422519')
      wood.addColorStop(1, '#613521')
      for (const [pad, color] of [
        [0, '#291e12'],
        [2, wood],
        [7, '#bc8c50'],
        [9, wood],
        [14, '#362215'],
        [18, '#f1c788'],
        [20, '#5b4230'],
        [23, '#efe2c9'],
        [32, '#ccbd9e']
      ]) {
        g.fillStyle = color
        g.fillRect(pad, pad, 768 - 2 * pad, 512 - 2 * pad)
      }
      g.imageSmoothingQuality = 'high'
      g.fillStyle = '#efe2c9'
      g.fillRect(33, 33, 702, 446)
      g.drawImage(image, 51, 34, 666, 444)
      tex.needsUpdate = true
    }
  }
}
