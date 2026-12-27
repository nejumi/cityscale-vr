import assert from 'node:assert/strict'
import test from 'node:test'
import { parcel, fingerprint, maxCityBytes, frameSize } from '../tools/quest/parcel.js'
import { create } from '../src/sim.js'
import { decodeCity, encodeCity, maxSaveBytes } from '../src/save.js'
const data = new TextEncoder().encode('synthetic game package')
const digest = await fingerprint(data)
const save = encodeCity({ ...create(), name: '北浜市' })
const raw = new TextEncoder().encode(save)
const header = 'city/' + raw.length + '/' + (await fingerprint(raw))
function frames(p, bytes) {
  for (let i = 0; i < bytes.length; i += 1024) p.push(bytes.slice(i, i + 1024).buffer)
}

test('a checked executable is delivered alone, with a city or reused for a city-only delivery', async () => {
  assert.equal(maxCityBytes, maxSaveBytes)
  for (const [bundle, attach] of [
    [true, false],
    [true, true],
    [false, true]
  ]) {
    const p = parcel(data.length, bundle ? null : data)
    if (attach) p.push(header)
    if (bundle) frames(p, data)
    if (attach) frames(p, raw)
    assert.equal(p.offset, p.size)
    const result = await p.finish(digest)
    assert.deepEqual(result.game, data)
    if (attach) assert.equal(decodeCity(result.city).name, '北浜市')
    else assert.equal(result.city, null)
    await assert.rejects(p.finish(digest))
    assert.throws(() => p.push(header))
  }
})
test('a city cannot enlarge, overwrite or replace the executable', async () => {
  const p = () => parcel(data.length)
  for (const part of [
    'city/200',
    'city/-1/' + digest,
    'city/0/' + digest,
    'city/' + (maxSaveBytes + 1) + '/' + digest,
    'city/4/' + digest + '/',
    null,
    new ArrayBuffer(0),
    new ArrayBuffer(frameSize + 1),
    new ArrayBuffer(data.length + 1)
  ])
    assert.throws(() => p().push(part))
  const q = p()
  q.push(header)
  assert.throws(() => q.push(header))
  assert.throws(() => q.push(new ArrayBuffer(data.length + 1)))
  frames(q, data)
  await assert.rejects(q.finish(digest))
  const late = p()
  frames(late, data)
  assert.throws(() => late.push(header))
  const swapped = p()
  frames(swapped, new Uint8Array(data.length))
  await assert.rejects(swapped.finish(digest))
  const cached = parcel(data.length, data)
  await assert.rejects(cached.finish(digest))
})
test('a corrupt, non-UTF8, incomplete or unrelated save is rejected separately', async () => {
  for (const bytes of [
    new Uint8Array(raw.length),
    new Uint8Array([0xff]),
    new TextEncoder().encode('{"unrelated":true}'),
    raw.slice(1)
  ]) {
    const q = parcel(data.length, data)
    q.push(bytes.length === raw.length ? header : 'city/' + bytes.length + '/' + (await fingerprint(bytes)))
    frames(q, bytes)
    await assert.rejects(q.finish(digest))
  }
})
