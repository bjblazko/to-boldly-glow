import { createUniformBinding, writeUniforms, type UniformBinding } from '../gpu/buffers'
import { ALPHA_BLEND, createScenePipeline, SOLID_SPHERE_PRIMITIVE } from '../gpu/scenePipeline'
import { worldViewProjection, type Viewpoint } from '../camera/viewpoint'
import { drawSphere, needsFineSphere, SPHERE_VERTEX_BUFFERS, type SphereMeshBuffers } from '../bodies/sphereMesh'
import { sunlightDirection } from '../bodies/litBodyUniforms'
import { bodyWorldMatrix, type PlanetPose, type SceneLayout } from '../scene/sceneLayout'
import type { Rgb } from '../math/tuples'
import { ATMOSPHERE_SHELL_UNIFORM_FLOAT_COUNT, atmosphereShellShaderCode } from './atmosphereShellShader'

// How each planet's atmosphere looks from space, beyond what its surface shows: how high the shell
// reaches above what the planet shows as its surface (to scale), how sharply it gathers at the limb, whether it still glows on the
// night side (the gas giants' deep atmospheres) or only where sunlit (Earth's thin one), and the
// color it turns along the terminator.
interface ShellProfile {
  // Kilometres above the surface drawn: Earth's ground; for Venus and the giants, their cloud tops.
  heightKm: number
  rimExponent: number
  nightLight: number
  // How brightly it glows when backlit by the Sun (forward scattering).
  backlitGlow: number
  sunset?: { color: Rgb; strength: number }
}

// The heights are the air that shows at the limb, roughly: Earth's up to the Kármán line (100 km);
// Venus's haze above its clouds (to about 90 km over the ground, the clouds drawn as its surface);
// over the giants' cloud tops, the hazes seen at their limbs in spacecraft images - a few hundred
// km, a few scale heights (Jupiter ~27 km, Saturn ~60 km, Uranus and Neptune ~25 km). All well
// under one percent of the radius but Earth's and Venus's (1.6 and 1.5 percent).
const GAS_GIANT = { rimExponent: 2, nightLight: 0.3, backlitGlow: 0.5 }
const SHELLS: Readonly<Record<string, ShellProfile>> = {
  venus: { heightKm: 90, rimExponent: 2.5, nightLight: 0, backlitGlow: 1.2, sunset: { color: [1, 0.7, 0.4], strength: 0.4 } },
  earth: { heightKm: 100, rimExponent: 4, nightLight: 0, backlitGlow: 1, sunset: { color: [1, 0.45, 0.2], strength: 0.8 } },
  jupiter: { heightKm: 300, ...GAS_GIANT },
  saturn: { heightKm: 400, ...GAS_GIANT },
  uranus: { heightKm: 200, ...GAS_GIANT },
  neptune: { heightKm: 200, ...GAS_GIANT },
}

// The shell's radius in the planet's radii.
export function shellRadiusFactor(planet: { id: string; radiusKm: number }): number {
  return 1 + (SHELLS[planet.id]?.heightKm ?? 0) / planet.radiusKm
}

// Seen from close by (low orbit, the Apollo tour's Earth orbit) the shell's far look - a glow
// gathering toward its own edge - would stand as a band with a hard top 100 km up: a second
// horizon. There the air is drawn as it is, per pixel: how much of it the line of sight crosses in
// an atmosphere thinning with height (scale height 8 km, its optical depth straight up 0.12) - a
// haze hugging the horizon, dense at the ground, gone well under the shell's top; over the ground,
// thicker toward the horizon.
export const AIR_SCALE_HEIGHT_KM = 8
export const AIR_VERTICAL_DEPTH = 0.12

// How opaque the air is along a line of sight passing `tangentKm` over the ground at its lowest.
export function limbOpacity(tangentKm: number, radiusKm = 6371): number {
  const depth = AIR_VERTICAL_DEPTH * Math.sqrt((2 * Math.PI * radiusKm) / AIR_SCALE_HEIGHT_KM) * Math.exp(-tangentKm / AIR_SCALE_HEIGHT_KM)
  return 1 - Math.exp(-depth)
}

// How much the close look takes over (0 to 1) at a distance from the planet's centre.
export function nearAirWeight(distance: number, radius: number): number {
  const t = Math.min(1, Math.max(0, (distance - 1.5 * radius) / (1.5 * radius)))
  return 1 - t * t * (3 - 2 * t)
}

// A slightly larger, translucent sphere around each planet with a substantial atmosphere, thin
// when seen straight down and thicker toward the limb, glowing past the planet's edge - the look of
// an atmosphere seen from space.
export class AtmosphereShells {
  private constructor(
    private readonly device: GPUDevice,
    private readonly pipeline: GPURenderPipeline,
    // The bodies' sphere, and their fine one for a shell the camera is close to (its horizon round).
    private readonly spheres: { mesh: SphereMeshBuffers; fine: () => SphereMeshBuffers },
    private readonly shells: Map<string, UniformBinding>,
  ) {}

  private readonly close = new Set<string>()

  static async create(device: GPUDevice, format: GPUTextureFormat, sphereMesh: SphereMeshBuffers, fineSphere: () => SphereMeshBuffers = () => sphereMesh): Promise<AtmosphereShells> {
    const pipeline = await createScenePipeline(device, {
      label: 'atmosphere shell',
      code: atmosphereShellShaderCode,
      format,
      buffers: SPHERE_VERTEX_BUFFERS,
      blend: ALPHA_BLEND,
      primitive: SOLID_SPHERE_PRIMITIVE,
      depth: { write: false, compare: 'less' },
    })
    const shells = Object.keys(SHELLS).map(
      (id) => [id, createUniformBinding(device, pipeline, { label: `${id} atmosphere shell`, floatCount: ATMOSPHERE_SHELL_UNIFORM_FLOAT_COUNT })] as const,
    )
    return new AtmosphereShells(device, pipeline, { mesh: sphereMesh, fine: fineSphere }, new Map(shells))
  }

  update(layout: SceneLayout, viewpoint: Viewpoint): void {
    this.close.clear()
    for (const planet of this.shelledPlanets(layout)) {
      const { atmosphereColor, atmosphereIntensity, id } = planet.definition
      const profile = SHELLS[id]
      const world = bodyWorldMatrix(planet, planet.radius * shellRadiusFactor(planet.definition))
      const uniforms = new Float32Array(ATMOSPHERE_SHELL_UNIFORM_FLOAT_COUNT)
      uniforms.set(worldViewProjection(viewpoint, world), 0)
      uniforms.set(world, 16)
      uniforms.set([...atmosphereColor!, atmosphereIntensity!], 32)
      uniforms.set([...sunlightDirection(planet.position), 0], 36)
      uniforms.set([...viewpoint.position, 0], 40)
      uniforms.set([profile.rimExponent, profile.nightLight, profile.nightLight > 0 ? 0 : 1, profile.backlitGlow], 44)
      if (profile.sunset) uniforms.set([...profile.sunset.color, profile.sunset.strength], 48)
      this.setNear(uniforms, planet, viewpoint)
      writeUniforms(this.device, this.shells.get(id)!, uniforms)
    }
  }

  // The air from close by (its settings at 52), and whether the shell needs the fine sphere.
  private setNear(uniforms: Float32Array, planet: PlanetPose, viewpoint: Viewpoint): void {
    const distance = Math.hypot(...[0, 1, 2].map((k) => planet.position[k] - viewpoint.position[k]))
    const scale = planet.radius / planet.definition.radiusKm
    // The close look is Earth's (the only planet the app flies low over; its air from its ground up).
    const weight = planet.definition.id === 'earth' ? nearAirWeight(distance, planet.radius) : 0
    uniforms.set([planet.radius, AIR_SCALE_HEIGHT_KM * scale, weight, AIR_VERTICAL_DEPTH], 52)
    if (needsFineSphere(distance, planet.radius)) this.close.add(planet.definition.id)
  }

  // Translucent: drawn after all opaque geometry.
  draw(pass: GPURenderPassEncoder, layout: SceneLayout): void {
    pass.setPipeline(this.pipeline)
    for (const planet of this.shelledPlanets(layout)) {
      const mesh = this.close.has(planet.definition.id) ? this.spheres.fine() : this.spheres.mesh
      drawSphere(pass, mesh, this.shells.get(planet.definition.id)!.bindGroup)
    }
  }

  private shelledPlanets(layout: SceneLayout): PlanetPose[] {
    return layout.planets.filter(
      (planet) => this.shells.has(planet.definition.id) && planet.definition.atmosphereColor && planet.definition.atmosphereIntensity,
    )
  }
}
