// Two independently checked payloads share an ordered, raw WebRTC channel.
// The executable is always bound to the release digest in receive.js.
// An optional save can only become a bounded UTF-8 string for the import dialog.
export const maxCityBytes = 2 * 1024 * 1024
export const frameSize = 16384

export async function fingerprint(data) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('')
}

function requireValid(ok) {
  if (!ok) throw Error('Invalid transfer')
}

export function parcel(gameSize, saved = null) {
  const game = saved || new Uint8Array(gameSize)
  requireValid(game instanceof Uint8Array && game.length === gameSize)
  const start = saved ? 0 : gameSize
  let offset = 0,
    city = null,
    hash = '',
    done = false
  return {
    get size() {
      return start + (city?.length || 0)
    },
    get offset() {
      return offset
    },
    push(part) {
      requireValid(!done)
      if (typeof part === 'string') {
        requireValid(!city && !offset && part.length <= 82)
        const data = /^city\/([1-9][0-9]{0,6})\/([a-f0-9]{64})$/.exec(part)
        requireValid(data && Number(data[1]) <= maxCityBytes)
        city = new Uint8Array(Number(data[1]))
        hash = data[2]
        return
      }
      requireValid(part instanceof ArrayBuffer && part.byteLength > 0 && part.byteLength <= frameSize)
      const target = offset < start ? game : city
      const pos = offset < start ? offset : offset - start
      requireValid(target && pos + part.byteLength <= target.length)
      target.set(new Uint8Array(part), pos)
      offset += part.byteLength
    },
    async finish(releaseHash) {
      requireValid(!done && offset === this.size && (!saved || city))
      done = true
      requireValid((await fingerprint(game)) === releaseHash)
      if (!city) return { game, city: null }
      requireValid((await fingerprint(city)) === hash)
      const text = new TextDecoder('utf-8', { fatal: true }).decode(city)
      const file = JSON.parse(text)
      requireValid(
        file?.format === 'cityscale-vr' && file.schema === 1 && typeof file.city?.name === 'string'
      )
      return { game, city: text }
    }
  }
}
