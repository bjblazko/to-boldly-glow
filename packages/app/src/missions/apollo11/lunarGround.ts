import type { ModelData } from '../../spacecraft/modelFile'

// The ground round Tranquility Base until its terrain comes (spec 2026-11-23): a cap of the Moon
// at the site's own radius, curved as the Moon is (so its horizon is where it was), its rings closer
// together near the site, and the Moon's map on it where the Moon has it. In metres, in the Moon's
// own axes (x: 0° E, y: 90° E, z: north), from the site.

const DEG = Math.PI / 180
// Out to 1.5 degrees (some 45 km): far past the horizon of a camera at a few hundred metres.
const RINGS = 48
const SEGMENTS = 96
const REACH_RADIANS = 1.5 * DEG
const INNERMOST_RADIANS = 0.00002

export interface Site {
  latitude: number
  longitude: number
  radiusKm: number
}

function point(site: Site, angle: number, bearing: number): { position: number[]; lat: number; lon: number } {
  // From the site, `angle` along the ground (radians) toward `bearing` (from north).
  const [la, lo] = [site.latitude * DEG, site.longitude * DEG]
  const lat = Math.asin(Math.sin(la) * Math.cos(angle) + Math.cos(la) * Math.sin(angle) * Math.cos(bearing))
  const lon = lo + Math.atan2(Math.sin(bearing) * Math.sin(angle) * Math.cos(la), Math.cos(angle) - Math.sin(la) * Math.sin(lat))
  const r = site.radiusKm * 1000
  return { position: [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat)], lat, lon }
}

type Hole = { latitude: number; longitude: number; radius: number }
// A region's maps (degrees) laid on the cap instead of the whole Moon's (moonRegion.ts).
type Bounds = { west: number; east: number; south: number; north: number }

// Where a point lies on the map: the whole Moon's, or the region's.
function mapUv(lat: number, lon: number, bounds?: Bounds): [number, number] {
  if (!bounds) return [0.5 + lon / (2 * Math.PI), 0.5 - lat / Math.PI]
  return [(lon / DEG - bounds.west) / (bounds.east - bounds.west), (bounds.north - lat / DEG) / (bounds.north - bounds.south)]
}

// The ring's angle from the site (radians): crowded near it, out to the cap's reach.
const ringAngle = (ring: number) => (ring === 0 ? 0 : INNERMOST_RADIANS * (REACH_RADIANS / INNERMOST_RADIANS) ** ((ring - 1) / (RINGS - 1)))

// The direction from one place toward another (radians from north).
function bearing(from: { lat: number; lon: number }, to: { lat: number; lon: number }): number {
  const d = to.lon - from.lon
  return Math.atan2(Math.sin(d) * Math.cos(to.lat), Math.cos(from.lat) * Math.sin(to.lat) - Math.sin(from.lat) * Math.cos(to.lat) * Math.cos(d))
}

// A point of the cap, moved out to the hole's edge if it falls within it (along the line from the
// hole's middle): the cells across the edge then end on it, with no bare ring between the cap and
// the terrain.
function capPoint(site: Site, [angle, along]: [number, number], hole?: Hole): { position: number[]; lat: number; lon: number; inside: boolean } {
  const here = point(site, angle, along)
  if (!hole) return { ...here, inside: false }
  const middle = { lat: hole.latitude * DEG, lon: hole.longitude * DEG }
  const r = site.radiusKm * 1000
  const cosine = Math.sin(middle.lat) * Math.sin(here.lat) + Math.cos(middle.lat) * Math.cos(here.lat) * Math.cos(here.lon - middle.lon)
  if (r * Math.acos(Math.min(1, cosine)) >= hole.radius) return { ...here, inside: false }
  const onEdge = point({ latitude: hole.latitude, longitude: hole.longitude, radiusKm: site.radiusKm }, hole.radius / r, bearing(middle, here))
  return { ...onEdge, inside: true }
}

// The cap's points (position from the site, normal, uv, assembly) and which fell in the hole.
function capVertices(site: Site, hole?: Hole, bounds?: Bounds): { vertices: number[]; inside: boolean[] } {
  const centre = point(site, 0, 0).position
  const vertices: number[] = []
  const inside: boolean[] = []
  for (let ring = 0; ring <= RINGS; ring++) {
    for (let k = 0; k <= SEGMENTS; k++) {
      const { position, lat, lon, inside: within } = capPoint(site, [ringAngle(ring), (k / SEGMENTS) * 2 * Math.PI], hole)
      const length = Math.hypot(position[0], position[1], position[2])
      vertices.push(position[0] - centre[0], position[1] - centre[1], position[2] - centre[2], position[0] / length, position[1] / length, position[2] / length, ...mapUv(lat, lon, bounds), 0)
      inside.push(within)
    }
  }
  return { vertices, inside }
}

// Wound so their front faces up (the shader turns a back face's normal round); a cell wholly over
// the terrain left out (one across its edge kept, its inner corners on the edge).
function capIndices(inside: boolean[]): number[] {
  const indices: number[] = []
  for (let ring = 0; ring < RINGS; ring++) {
    for (let k = 0; k < SEGMENTS; k++) {
      const [a, b] = [ring * (SEGMENTS + 1) + k, (ring + 1) * (SEGMENTS + 1) + k]
      if (inside[a] && inside[a + 1] && inside[b] && inside[b + 1]) continue
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  return indices
}

// `hole`: where the terrain lies - the cap leaves out what falls within it (its middle and radius, m);
// `bounds`: the texture is the region's map, not the whole Moon's.
export function lunarGround(site: Site, texture = 'moon.jpg', hole?: Hole, bounds?: Bounds): ModelData {
  const { vertices, inside } = capVertices(site, hole, bounds)
  const indices = capIndices(inside)
  const extent = site.radiusKm * 1000 * REACH_RADIANS
  return {
    description: {
      vertexCount: vertices.length / 9,
      indexCount: indices.length,
      indexFormat: 'uint32',
      assemblies: [{ id: 'ground', explode: [0, 0, 0] }],
      draws: [{ texture, firstIndex: 0, indexCount: indices.length }],
      anchors: {},
      bounds: { min: [-extent, -extent, -extent], max: [extent, extent, extent] },
    },
    vertices: new Float32Array(vertices),
    indices: new Uint32Array(indices),
  }
}
