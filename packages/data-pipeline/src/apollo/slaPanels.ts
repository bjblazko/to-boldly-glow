import type { Hinge } from '../../../app/src/spacecraft/modelHinge'
import type { MeshPrimitive } from '../spacecraft/glbMesh'
import { latheMesh, type ProfilePoint } from './latheMesh'
import { PAINT_TEXTURE, PALETTE_TEXTURE, SWATCHES } from './saturnVParts'
import { HEIGHTS, SHELLS, TOTAL_HEIGHT } from './saturnVProfile'
import { swatchUv } from './palette'

// The spacecraft-lunar module adapter as it came apart at the separation (Apollo 11, 3:15:23): its
// fixed ring, 7 ft tall on the instrument unit, and the four panels above, each hinged at its foot.
// The panels swung out and were thrown off (some 8 km/h). The same cone as the Saturn V's adapter,
// with its paint (one image round the rocket, saturnVParts.ts), so it can take its place at a cut-free
// moment; the panels' insides a plain grey. The seams between the panels are where the paint and
// relief draw them (saturnVRelief.ts: 45 degrees off the axes).

export const SLA_ASSEMBLIES = ['ring', 'panel0', 'panel1', 'panel2', 'panel3'] as const
export type SlaAssembly = (typeof SLA_ASSEMBLIES)[number]

export const SLA_SPLIT = HEIGHTS.iuTop + 7 * 0.3048
// How far a panel swings out when fully opened.
const OPENED = Math.PI / 4
const SEGMENTS = 96
const QUARTER = SEGMENTS / 4

const [[BOTTOM_RADIUS, BOTTOM], [TOP_RADIUS, TOP]] = SHELLS.sla
const radiusAt = (height: number) => BOTTOM_RADIUS + ((TOP_RADIUS - BOTTOM_RADIUS) * (height - BOTTOM)) / (TOP - BOTTOM)
const SPLIT_RADIUS = radiusAt(SLA_SPLIT)

// The outside painted as the Saturn V's (the image's u running against the sweep), from `start`
// round by `sweep` (radians).
function painted(profile: ProfilePoint[], start: number, sweep: number, segments: number): MeshPrimitive {
  const uv = (_radius: number, height: number, around: number): [number, number] => [1 - (start + around * sweep) / (2 * Math.PI), 1 - height / TOTAL_HEIGHT]
  return latheMesh(profile, { texture: PAINT_TEXTURE, uv, segments, startAngle: start, sweep, sharp: true })
}

// The inside: the surface a wall's thickness in (the panels' honeycomb, some 4 cm; on the outside's
// own place the two flicker through each other), facing the axis (its profile run downward), grey.
const WALL = 0.04
function inside(profile: ProfilePoint[], start: number, sweep: number, segments: number): MeshPrimitive {
  const grey = swatchUv(SWATCHES, 'tunnel')
  return latheMesh(profile.map(([radius, height]): ProfilePoint => [radius - WALL, height]).reverse(), { texture: PALETTE_TEXTURE, uv: () => grey, segments, startAngle: start, sweep, sharp: true })
}

const middleOf = (index: number) => (index * Math.PI) / 2

export function slaParts(): Map<SlaAssembly, MeshPrimitive[]> {
  const ring: ProfilePoint[] = [[BOTTOM_RADIUS, BOTTOM], [SPLIT_RADIUS, SLA_SPLIT]]
  const panel: ProfilePoint[] = [[SPLIT_RADIUS, SLA_SPLIT], [TOP_RADIUS, TOP]]
  const panels = [0, 1, 2, 3].map((index): [SlaAssembly, MeshPrimitive[]] => {
    const start = middleOf(index) - Math.PI / 4
    return [`panel${index}` as SlaAssembly, [painted(panel, start, Math.PI / 2, QUARTER), inside(panel, start, Math.PI / 2, QUARTER)]]
  })
  return new Map<SlaAssembly, MeshPrimitive[]>([['ring', [painted(ring, 0, 2 * Math.PI, SEGMENTS), inside(ring, 0, 2 * Math.PI, SEGMENTS)]], ...panels])
}

// Each panel's hinge along its foot (turning its top outward) and the way it is thrown: out, a
// little up (a metre per unit of explode).
export function slaAssemblies(): { id: SlaAssembly; explode: [number, number, number]; hinge?: Hinge }[] {
  const panels = [0, 1, 2, 3].map((index) => {
    const [c, s] = [Math.cos(middleOf(index)), Math.sin(middleOf(index))]
    const hinge: Hinge = { pivot: [SPLIT_RADIUS * c, SLA_SPLIT, SPLIT_RADIUS * s], axis: [s, 0, -c], angle: OPENED }
    return { id: `panel${index}` as SlaAssembly, explode: [c, 0.25, s] as [number, number, number], hinge }
  })
  return [{ id: 'ring', explode: [0, 0, 0] }, ...panels]
}
