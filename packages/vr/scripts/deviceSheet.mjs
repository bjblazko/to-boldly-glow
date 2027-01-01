// The headset's pictures of a tour (tour.sh), the left eye's side by side, in
// its folder's sheet.jpg: node scripts/deviceSheet.mjs [folder] [every how manieth].
import { readdirSync } from 'node:fs'
import process from 'node:process'
import sharp from 'sharp'

const FOLDER = process.argv[2] ?? 'out/tour/'
const EVERY = Number(process.argv[3] ?? 1)
const [WIDTH, ACROSS] = [560, 4]
const files = readdirSync(FOLDER).filter((name) => name.endsWith('.png')).sort().filter((_, i) => i % EVERY === 0)
const pictures = []
for (const file of files) {
  try {
    const { width, height } = await sharp(FOLDER + file).metadata()
    pictures.push(await sharp(FOLDER + file).removeAlpha().extract({ left: 0, top: 0, width: width >> 1, height }).resize(WIDTH, 600, { fit: 'fill' }).jpeg().toBuffer())
  } catch (error) {
    process.stderr.write(`${file} ${error}\n`)
  }
}
const rows = Math.max(1, Math.ceil(pictures.length / ACROSS))
await sharp({ create: { width: WIDTH * ACROSS, height: rows * 600, channels: 3, background: '#222' } })
  .composite(pictures.map((input, i) => ({ input, left: (i % ACROSS) * WIDTH, top: Math.floor(i / ACROSS) * 600 })))
  .jpeg({ quality: 85 })
  .toFile(`${FOLDER}sheet.jpg`)
process.stdout.write(`${files.join(' ')}\n`)
