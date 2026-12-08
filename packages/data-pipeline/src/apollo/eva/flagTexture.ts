import sharp from 'sharp'

// The United States flag of 1969 (public domain), drawn here: 13 stripes and a canton of 50 stars
// in nine rows of six and five. Proportions after Executive Order 10834 (hoist 1, fly 1.9).

const [WIDTH, HEIGHT] = [760, 400]
const RED = '#b22234'
const BLUE = '#3c3b6e'

function star(cx: number, cy: number, radius: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const r = i % 2 === 0 ? radius : radius * 0.38
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`
  })
  return `<polygon points="${points.join(' ')}" fill="#fff"/>`
}

function stars(width: number, height: number): string[] {
  const [dx, dy] = [width / 12, height / 10]
  return Array.from({ length: 9 }, (_, row) => {
    const count = row % 2 === 0 ? 6 : 5
    return Array.from({ length: count }, (_, i) => star(dx * (2 * i + (row % 2 === 0 ? 1 : 2)), dy * (row + 1), dy * 0.4))
  }).flat()
}

export function flagTexture(): Promise<Buffer> {
  const stripe = HEIGHT / 13
  const canton = { width: WIDTH * 0.4, height: stripe * 7 }
  const stripes = Array.from({ length: 13 }, (_, i) => `<rect x="0" y="${(i * stripe).toFixed(2)}" width="${WIDTH}" height="${(stripe + 0.5).toFixed(2)}" fill="${i % 2 === 0 ? RED : '#fff'}"/>`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${stripes.join('')}<rect width="${canton.width}" height="${canton.height}" fill="${BLUE}"/>${stars(canton.width, canton.height).join('')}</svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}
