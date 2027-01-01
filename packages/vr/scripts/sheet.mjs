// Lays the pictures of a folder side by side: sheet.jpg in it.
import { readdirSync } from 'node:fs'
import process from 'node:process'
import sharp from 'sharp'

const FOLDER = process.argv[2] ?? 'out/shots/'
const [WIDE, TALL, ACROSS] = [640, 480, 3]
const files = readdirSync(FOLDER).filter((name) => name.endsWith('.png')).sort()
const pictures = await Promise.all(files.map(async (name, i) => ({ input: await sharp(FOLDER + name).resize(WIDE, TALL, { fit: 'cover' }).toBuffer(), left: (i % ACROSS) * WIDE, top: Math.floor(i / ACROSS) * TALL })))
await sharp({ create: { width: WIDE * ACROSS, height: TALL * Math.ceil(files.length / ACROSS), channels: 3, background: '#000' } }).composite(pictures).jpeg({ quality: 86 }).toFile(`${FOLDER}sheet.jpg`)
process.stdout.write(`${files.join(' ')}\n`)
