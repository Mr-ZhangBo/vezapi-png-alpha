import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export async function inspect(bytes) {
  const image = sharp(bytes, { limitInputPixels: 4096 * 4096 })
  const { format, width, height, pages = 1 } = await image.metadata()
  if (format !== 'png' || pages !== 1) throw Error('Expected a single PNG')
  const alpha = await image.toColourspace('srgb').ensureAlpha()
    .extractChannel('alpha').raw().toBuffer()
  if (alpha.length !== width * height) throw Error('Unexpected alpha plane')
  let clear = 0, solid = 0, edge = 0
  for (let i = 0; i < alpha.length; i++) {
    const a = alpha[i]
    if (a === 0) clear++
    if (a === 255) solid++
    const x = i % width
    if (a > 0 && (i < width || i >= alpha.length - width ||
      x === 0 || x === width - 1)) edge++
  }
  const partial = alpha.length - clear - solid
  let status = 'candidate'
  if (clear === alpha.length) status = 'empty'
  else if (solid === alpha.length) status = 'opaque'
  else if (edge > 0) status = 'review-border'
  else if (solid === 0) status = 'review-translucent'
  return { width, height, clear, partial, solid, edge, status }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = process.argv.slice(2)
  if (!paths.length) {
    console.error('Usage: node check.mjs FILE.png [FILE.png ...]')
    process.exitCode = 2
  }
  for (const file of paths) {
    try {
      const result = await inspect(await readFile(file))
      console.log(JSON.stringify({ file, ...result }))
      if (result.status !== 'candidate') process.exitCode ||= 1
    } catch (error) {
      console.error(JSON.stringify({ file, error: error.message }))
      process.exitCode = 2
    }
  }
}
