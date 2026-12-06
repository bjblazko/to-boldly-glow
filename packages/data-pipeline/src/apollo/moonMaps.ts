// The region round Tranquility Base the tour flies over low (degrees): from where Columbia comes
// round the limb to well past the site, a band about the equator its orbit stays near.
export const REGION = { west: -10, east: 60, south: -10, north: 12 }

// The pixels of an equirectangular whole-Moon map (longitude -180..180 left to right, latitude 90..
// -90 top to bottom) that hold the region.
export function regionPixels(width: number, height: number): { left: number; top: number; width: number; height: number } {
  const x = (lon: number) => Math.round(((lon + 180) / 360) * width)
  const y = (lat: number) => Math.round(((90 - lat) / 180) * height)
  return { left: x(REGION.west), top: y(REGION.north), width: x(REGION.east) - x(REGION.west), height: y(REGION.south) - y(REGION.north) }
}

// The region's relief for the tour's shader, from LOLA's heights at their full 64 pixels a degree
// (some 474 m): per pixel the slope east (red) and north (green), each 0.5 at most either way over
// the byte (a crater's wall at this size stays under it), and how far the ground stands over the
// coarse heights the tour already has (the region's mesh, sampled as the GPU does: bilinear between
// texel centres) in 2 m steps from 128 (blue) - with them, the heights for shadows under a low Sun
// to a few metres, where 8 bits over the region's 8.5 km would be 33 m steps. `raw` and the coarse
// heights: uint16 half-metres, rows north to south over the region.
const PIXEL_M = (1_737_400 * Math.PI) / 180 / 64
const MOST_SLOPE = 0.5
const OVER_STEP_M = 2

export interface HeightGrid {
  raw: Uint16Array
  width: number
  height: number
}

export function decodeSlope(byte: number): number {
  return ((byte - 127.5) / 127.5) * MOST_SLOPE
}

export function decodeHeightOver(byte: number): number {
  return (byte - 128) * OVER_STEP_M
}

const encodeSlope = (slope: number) => Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, slope / MOST_SLOPE)))

// The coarse heights (m) at a point given as fractions of the region (0..1), bilinear between
// texel centres and clamped at the edges, as a GPU's linear sampler reads them.
export function sampleGrid({ raw, width, height }: HeightGrid, u: number, v: number): number {
  const x = Math.min(width - 1, Math.max(0, u * width - 0.5))
  const y = Math.min(height - 1, Math.max(0, v * height - 0.5))
  const [x0, y0] = [Math.floor(x), Math.floor(y)]
  const [x1, y1] = [Math.min(width - 1, x0 + 1), Math.min(height - 1, y0 + 1)]
  const [fx, fy] = [x - x0, y - y0]
  const at = (i: number, j: number) => raw[j * width + i] * 0.5
  return (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) + (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy
}

export function moonRelief(raw: Uint16Array, width: number, height: number, coarse: HeightGrid): { rgb: Uint8Array } {
  const at = (x: number, y: number) => raw[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))] * 0.5
  const rgb = new Uint8Array(width * height * 3)
  for (let y = 0; y < height; y++) {
    const latitude = (REGION.north - ((y + 0.5) / height) * (REGION.north - REGION.south)) * (Math.PI / 180)
    for (let x = 0; x < width; x++) {
      const east = (at(x + 1, y) - at(x - 1, y)) / (2 * PIXEL_M * Math.cos(latitude))
      const north = (at(x, y - 1) - at(x, y + 1)) / (2 * PIXEL_M)
      const over = (at(x, y) - sampleGrid(coarse, (x + 0.5) / width, (y + 0.5) / height)) / OVER_STEP_M
      rgb.set([encodeSlope(east), encodeSlope(north), Math.max(0, Math.min(255, Math.round(128 + over)))], (y * width + x) * 3)
    }
  }
  return { rgb }
}
