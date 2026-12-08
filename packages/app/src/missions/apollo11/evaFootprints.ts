import type { ModelData } from '../../spacecraft/modelFile'
import { footprints, type Footprint } from './evaTimeline'
import type { Site } from './lunarGround'
import { placeOnSite } from './sitePlace'

// The moonwalk's boot prints as one model on the ground (the data pipeline's footprint.png: trodden
// regolith, darker than the ground round it). The renderer shows a model's assemblies, not single
// prints: the prints are grouped by when they were made, the groups' edges at the tour's takes on
// the ground (apollo11Stations.ts), so each group shows when its last print is made - within a
// take, a few seconds after the boot.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

export const PRINT_GROUP_EDGES = [T(109, 24, 25), T(109, 24, 40), T(109, 24, 55), T(109, 25, 15), T(109, 43, 57), T(110, 10, 35), T(110, 10, 55), T(110, 59, 5), T(110, 59, 20)]
export const FOOTPRINT_TEXTURE = 'footprint.png'

// A boot's sole (m; x across, z along, toe forward), heel to toe round its edge.
const SOLE: [number, number][] = [[0, -0.16], [0.05, -0.14], [0.06, -0.06], [0.068, 0.06], [0.06, 0.13], [0.03, 0.165], [-0.03, 0.165], [-0.06, 0.13], [-0.068, 0.06], [-0.06, -0.06], [-0.05, -0.14]]
// A little over the terrain's height there (its mesh and the height lookup differ by centimetres).
const LIFT = 0.04

export function groupOf(get: number): number {
  return PRINT_GROUP_EDGES.filter((edge) => edge <= get).length
}

// When each group is all made (shown from then on).
export function groupTimes(prints: readonly Footprint[] = footprints()): number[] {
  const times = new Array<number>(PRINT_GROUP_EDGES.length + 1).fill(Infinity)
  for (const print of prints) {
    const group = groupOf(print.get)
    times[group] = times[group] === Infinity ? print.get : Math.max(times[group], print.get)
  }
  return times
}

export function footprintModel(site: Site, heightAt: (east: number, north: number) => number | null): ModelData {
  const vertices = footprints().flatMap((print) => printVertices(site, print, heightAt))
  const count = vertices.length / 9
  const groups = PRINT_GROUP_EDGES.length + 1
  return {
    description: {
      vertexCount: count,
      indexCount: count,
      indexFormat: 'uint32',
      assemblies: Array.from({ length: groups }, (_, i) => ({ id: `prints${i}`, explode: [0, 0, 0] as [number, number, number] })),
      draws: [{ texture: FOOTPRINT_TEXTURE, firstIndex: 0, indexCount: count }],
      anchors: {},
      bounds: { min: [-1e4, -1e4, -1e4], max: [1e4, 1e4, 1e4] },
    },
    vertices: new Float32Array(vertices),
    indices: Uint32Array.from({ length: count }, (_, i) => i),
  }
}

// A print's triangles (a fan round its middle), each corner: place, normal (up), uv, group.
function printVertices(site: Site, print: Footprint, heightAt: (east: number, north: number) => number | null): number[] {
  const frame = placeOnSite(site, { east: print.east, north: print.north, height: (heightAt(print.east, print.north) ?? 0) + LIFT, facing: print.facing })
  const corner = ([x, z]: [number, number]) => [0, 1, 2].map((k) => frame[k] * x + frame[8 + k] * z + frame[12 + k])
  const normal = [frame[4], frame[5], frame[6]]
  const group = groupOf(print.get)
  const point = (p: number[]) => [...p, ...normal, 0.5, 0.5, group]
  const middle = corner([0, 0])
  return SOLE.flatMap((_, i) => [...point(middle), ...point(corner(SOLE[(i + 1) % SOLE.length])), ...point(corner(SOLE[i]))])
}
