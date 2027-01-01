import type { Hinge } from '../../../app/src/spacecraft/modelHinge'
import type { MeshPrimitive } from '../spacecraft/glbMesh'
import { readOrbiterMesh } from '../spacecraft/orbiterMesh'
import { NASSP_MESHES, nasspFile } from './nassp'
import { PartsBuilder, points } from './nasspParts'
import { ascentAssembly, cockpitAssembly, descentAssembly, foldingHinge, linkHinge, outsideFoil, stageLifts, toLmFrame } from './lmNassp'
import type { Rgb } from './palette'

// Eagle's outside and cockpit from Project Apollo - NASSP's meshes (lmNassp.ts): each assembly's
// triangles, one primitive per texture; the plain-coloured groups through a palette of their
// colours; the legs' hinges; the textures NASSP's DDS files turn into.

const LEG_AZIMUTH: Record<string, number> = { leg0: 0, leg1: 90, leg2: 180, leg3: 270 }

// NASSP's textures (and the palette of its plain colours) go into a folder of their own.
export const NASSP_PALETTE_TEXTURE = 'nassp/palette.png'

export interface NasspModels {
  outside: Map<string, MeshPrimitive[]>
  cockpit: Map<string, MeshPrimitive[]>
  hinges: Record<string, Hinge>
  // The DDS files the models draw with, by the name we write them under.
  textures: Map<string, string>
  palette: Rgb[]
}

async function mesh(path: string): Promise<ReturnType<typeof readOrbiterMesh>> {
  return readOrbiterMesh((await nasspFile(path)).toString('latin1'))
}

export async function nasspModels(): Promise<NasspModels> {
  const [descent, ascent, cockpit] = await Promise.all([mesh(NASSP_MESHES.descent), mesh(NASSP_MESHES.ascent), mesh(NASSP_MESHES.cockpit)])
  const lifts = stageLifts(descent.groups)
  const builder = new PartsBuilder()
  const struts = new Map<string, [number, number, number][]>()
  descent.groups.forEach((group) => {
    const part = descentAssembly(group.label)
    const placed = toLmFrame(group, lifts.descent)
    if (group.label.startsWith('MainStrut') || part.startsWith('link')) struts.set(part, [...(struts.get(part) ?? []), ...points(placed.positions)])
    builder.add(part, outsideFoil(placed), descent.materials)
  })
  ascent.groups.forEach((group) => {
    const part = ascentAssembly(group.label)
    if (part) builder.add(part, outsideFoil(toLmFrame(group, lifts.ascent)), ascent.materials)
  })
  const outside = builder.parts()
  const inside = new PartsBuilder('nassp', builder)
  cockpit.groups.forEach((group) => inside.add(cockpitAssembly(group.label), toLmFrame(group, lifts.ascent), cockpit.materials))
  return { outside, cockpit: inside.parts(), hinges: legHinges(struts), textures: inside.textures, palette: inside.palette }
}

// Each leg's hinge, found on its primary strut; each leg's braces', from theirs (linkHinge).
function legHinges(struts: Map<string, [number, number, number][]>): Record<string, Hinge> {
  const legs: Record<string, Hinge> = Object.fromEntries(Object.entries(LEG_AZIMUTH).map(([leg, azimuth]) => [leg, foldingHinge(struts.get(leg) ?? [], azimuth)]))
  const links = Object.keys(LEG_AZIMUTH).map((leg): [string, Hinge] => [leg.replace('leg', 'link'), linkHinge(struts.get(leg.replace('leg', 'link')) ?? [], legs[leg])])
  return { ...legs, ...Object.fromEntries(links) }
}

