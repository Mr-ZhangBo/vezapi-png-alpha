import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { inspect } from './check.mjs'

const png = alpha => {
  const rgba = Buffer.from(alpha.flatMap(a => [20, 85, 145, a]))
  return sharp(rgba, { raw: { width: 3, height: 3, channels: 4 } }).png().toBuffer()
}
const grid = (center, border = 0) => [
  border, 0, 0,
       0, center, 0,
       0, 0, 0
]

test('solid center with clear perimeter', async () => {
  assert.deepEqual(await inspect(await png(grid(255))), {
    width: 3, height: 3, clear: 8, partial: 0, solid: 1, edge: 0, status: 'candidate'
  })
})
test('one faint corner is counted once', async () => {
  const r = await inspect(await png(grid(255, 1)))
  assert.equal(r.status, 'review-border')
  assert.equal(r.edge, 1)
  assert.equal(r.partial, 1)
})
test('any nonzero perimeter sample triggers review', async () => {
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue
    const a = grid(255)
    a[i] = 127
    assert.equal((await inspect(await png(a))).status, 'review-border')
  }
})
test('empty cutout', async () => {
  assert.equal((await inspect(await png(grid(0)))).status, 'empty')
})
test('translucent center', async () => {
  assert.equal((await inspect(await png(grid(128)))).status, 'review-translucent')
})
test('opaque RGBA', async () => {
  assert.equal((await inspect(await png(Array(9).fill(255)))).status, 'opaque')
})
test('RGB without alpha', async () => {
  const bytes = await sharp({ create: {
    width: 3, height: 3, channels: 3, background: 'white'
  } }).png().toBuffer()
  assert.equal((await inspect(bytes)).status, 'opaque')
})
test('reject an incorrectly labelled JPEG and invalid input', async () => {
  const jpeg = await sharp(await png(grid(255))).jpeg().toBuffer()
  await assert.rejects(inspect(jpeg), /Expected a single PNG/)
  await assert.rejects(inspect(Buffer.from('unreadable')))
})
