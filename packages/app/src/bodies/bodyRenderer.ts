import { createUniformBinding, writeUniforms, type UniformBinding } from '../gpu/buffers'
import { createScenePipeline, SOLID_SPHERE_PRIMITIVE } from '../gpu/scenePipeline'
import type { TextureLoader } from '../gpu/textureLoader'
import type { Viewpoint } from '../camera/viewpoint'
import { PLANETS, SUN } from '../solarSystem/bodies'
import { MOONS } from '../solarSystem/moons'
import { saturnRingRadii } from '../saturnRing/saturnRing'
import { bodyWorldMatrix, type MoonPose, type PlanetPose, type SceneLayout } from '../scene/sceneLayout'
import { LIT_UNIFORM_FLOAT_COUNT, litSphereShaderCode } from './litBodyShader'
import { packLitBodyUniforms, sunlightDirection, type Occluder } from './litBodyUniforms'
import { nearAirWeight } from '../atmosphereShell/atmosphereShell'
import { createSphereMeshBuffers, drawSphere, FINE_SPHERE_SEGMENTS, generateSphereMesh, needsFineSphere, SPHERE_VERTEX_BUFFERS, type SphereMeshBuffers } from './sphereMesh'
import { SUN_UNIFORM_FLOAT_COUNT, sunShaderCode } from './sunShader'
import { SunSurface } from './sunSurface'
import { createBodySampler } from './bodySampler'
import { albedoTint, surfaceMaterialOf } from './surfaceMaterial'

interface TexturedBody {
  id: string
  textureUrl?: string
  bumpMapUrl?: string
  nightLightsUrl?: string
}

// A lit body's maps beyond its color: relief, and the lights on its night side.
interface SurfaceMaps {
  height: GPUTexture
  nightLights: GPUTexture
}

// How bright Earth's brightest city lights shine on its night side (linear; 1 = the picture's white).
const CITY_LIGHTS_BRIGHTNESS = 1.2

interface BindingContext {
  device: GPUDevice
  textures: TextureLoader
  sampler: GPUSampler
}

// Finer maps for a body, loaded only when something needs them (the Apollo 11 tour's low orbits):
// at the start every body gets maps light enough for software rendering to mipmap in time.
export interface FinerMaps {
  textureUrl?: string
  bumpMapUrl?: string
}

export interface BodySharpener {
  sharpen(bodyId: string, maps: FinerMaps): Promise<void>
}

interface LitBindings {
  sun: UniformBinding
  litBodies: Map<string, UniformBinding>
  // What a body's binding is made anew from (sharpen).
  context: BindingContext
  maps: Map<string, SurfaceMaps>
}

// Draws the Sun (self-lit) and every planet and moon (sunlit, shadowed by their moons or parent)
// that the frame's scene layout contains.
export class BodyRenderer implements BodySharpener {
  private readonly sunSurface = new SunSurface()
  // The bodies the camera is close to this frame (drawn with the fine sphere).
  private readonly closeBodies = new Set<string>()
  private fine: SphereMeshBuffers | null = null
  private readonly sharpened = new Set<string>()

  private constructor(
    private readonly device: GPUDevice,
    private readonly pipelines: { sun: GPURenderPipeline; lit: GPURenderPipeline },
    readonly sphereMesh: SphereMeshBuffers,
    private readonly bindings: LitBindings,
  ) {}

  static async create(device: GPUDevice, format: GPUTextureFormat, textures: TextureLoader): Promise<BodyRenderer> {
    const sunPipeline = await createScenePipeline(device, sphereSpec('sun', sunShaderCode, format))
    const litPipeline = await createScenePipeline(device, sphereSpec('lit sphere', litSphereShaderCode, format))
    const context: BindingContext = { device, textures, sampler: createBodySampler(device) }
    const sun = await createTexturedBinding(context, sunPipeline, SUN)
    const flatHeight = textures.flatHeight()
    const unlit = textures.black()
    const litBodies = await Promise.all(
      [...PLANETS, ...MOONS].map(async (body) => {
        const maps = {
          height: body.bumpMapUrl ? await textures.loadHeight(body.bumpMapUrl) : flatHeight,
          nightLights: 'nightLightsUrl' in body && body.nightLightsUrl ? await textures.loadEmission(body.nightLightsUrl) : unlit,
        }
        return [body.id, { maps, binding: await createTexturedBinding(context, litPipeline, body, maps) }] as const
      }),
    )
    const bindings = { sun, litBodies: new Map(litBodies.map(([id, lit]) => [id, lit.binding])), context, maps: new Map(litBodies.map(([id, lit]) => [id, lit.maps])) }
    return new BodyRenderer(device, { sun: sunPipeline, lit: litPipeline }, createSphereMeshBuffers(device), bindings)
  }

  // A body's finer maps, once: its binding made anew with them when they have loaded (until then it
  // keeps its own).
  async sharpen(bodyId: string, finer: FinerMaps): Promise<void> {
    const body = [...PLANETS, ...MOONS].find((each) => each.id === bodyId)
    const maps = this.bindings.maps.get(bodyId)
    if (!body || !maps || this.sharpened.has(bodyId)) return
    this.sharpened.add(bodyId)
    const { context } = this.bindings
    const height = finer.bumpMapUrl ? await context.textures.loadHeight(finer.bumpMapUrl) : maps.height
    const binding = await createTexturedBinding(context, this.pipelines.lit, { ...body, textureUrl: finer.textureUrl ?? body.textureUrl }, { ...maps, height })
    this.bindings.litBodies.set(bodyId, binding)
  }

  // sunBrightness > 1 pushes the Sun past the bloom pass's threshold (see bloom/bloom.ts).
  update(layout: SceneLayout, viewpoint: Viewpoint, frame: BodyRendererFrame): void {
    const sunUniforms = this.sunSurface.uniforms(layout.sun, viewpoint, { brightness: frame.sunBrightness, daysSinceEpoch: frame.daysSinceEpoch })
    writeUniforms(this.device, this.bindings.sun, sunUniforms)
    const bodyFrame = { layout, viewpoint, timeSeconds: frame.timeSeconds, clouds: frame.clouds }
    for (const planet of layout.planets) this.writePlanet(planet, bodyFrame)
    for (const moon of layout.moons) this.writeMoon(moon, bodyFrame)
    this.closeBodies.clear()
    for (const body of [...layout.planets, ...layout.moons]) {
      const [x, y, z] = [body.position[0] - viewpoint.position[0], body.position[1] - viewpoint.position[1], body.position[2] - viewpoint.position[2]]
      if (needsFineSphere(Math.hypot(x, y, z), body.radius)) this.closeBodies.add(body.definition.id)
    }
  }

  draw(pass: GPURenderPassEncoder, layout: SceneLayout): void {
    pass.setPipeline(this.pipelines.sun)
    drawSphere(pass, this.sphereMesh, this.bindings.sun.bindGroup)
    pass.setPipeline(this.pipelines.lit)
    for (const body of [...layout.planets, ...layout.moons]) {
      const mesh = this.closeBodies.has(body.definition.id) ? this.fineSphere() : this.sphereMesh
      drawSphere(pass, mesh, this.bindings.litBodies.get(body.definition.id)!.bindGroup)
    }
  }

  // The fine sphere, made the first time a body is close.
  fineSphere(): SphereMeshBuffers {
    this.fine ??= createSphereMeshBuffers(this.device, generateSphereMesh(1, FINE_SPHERE_SEGMENTS / 2, FINE_SPHERE_SEGMENTS))
    return this.fine
  }

  private writePlanet(planet: PlanetPose, { layout, viewpoint, timeSeconds, clouds }: BodyFrame): void {
    const { atmosphereColor, atmosphereIntensity, bumpIntensity } = planet.definition
    const moonShadows = layout.moons.filter((moon) => moon.parent === planet).map(occluderOf)
    const uniforms = packLitBodyUniforms(
      {
        world: bodyWorldMatrix(planet),
        color: albedoTint(planet.definition),
        lightDirection: sunlightDirection(planet.position),
        occluders: moonShadows,
        sunRadius: layout.sun.radius,
        ringRadii: saturnRingRadii(planet),
        atmosphere: atmosphereColor && atmosphereIntensity ? [...atmosphereColor, atmosphereIntensity * this.farAir(planet, viewpoint)] : undefined,
        bumpIntensity,
        hemisphereTints: planet.hemisphereTints,
        material: surfaceMaterialOf(planet.definition.id),
        nightLights: planet.definition.nightLightsUrl ? CITY_LIGHTS_BRIGHTNESS : 0,
        timeSeconds,
        clouds,
      },
      viewpoint,
    )
    writeUniforms(this.device, this.bindings.litBodies.get(planet.definition.id)!, uniforms)
  }

  // How much of the surface's own limb glow shows: none from close by over Earth, where its
  // atmosphere shell draws the air as the line of sight crosses it (atmosphereShell.ts) - from low
  // orbit nearly all the ground is "limb", and the glow veiled all of it.
  private farAir(planet: PlanetPose, viewpoint: Viewpoint): number {
    if (planet.definition.id !== 'earth') return 1
    const distance = Math.hypot(...[0, 1, 2].map((k) => planet.position[k] - viewpoint.position[k]))
    return 1 - nearAirWeight(distance, planet.radius)
  }

  // A moon is only ever shadowed by its parent (an eclipse of the moon by its planet).
  private writeMoon(moon: MoonPose, { layout, viewpoint, timeSeconds, clouds }: BodyFrame): void {
    const uniforms = packLitBodyUniforms(
      {
        world: bodyWorldMatrix(moon),
        color: albedoTint(moon.definition),
        lightDirection: sunlightDirection(moon.position),
        occluders: [occluderOf(moon.parent)],
        sunRadius: layout.sun.radius,
        bumpIntensity: moon.definition.bumpIntensity,
        earthshine: moon.earthshine,
        material: surfaceMaterialOf(moon.definition.id),
        timeSeconds,
        clouds,
      },
      viewpoint,
    )
    writeUniforms(this.device, this.bindings.litBodies.get(moon.definition.id)!, uniforms)
  }
}

export interface BodyRendererFrame {
  sunBrightness: number
  // Wall-clock seconds, for animation that runs at the same pace whatever the simulation's rate.
  timeSeconds: number
  // Simulated time, for what happens on the Sun's own clock.
  daysSinceEpoch: number
  clouds: boolean
}

interface BodyFrame {
  layout: SceneLayout
  viewpoint: Viewpoint
  timeSeconds: number
  clouds: boolean
}

function occluderOf(body: { position: readonly number[]; radius: number }): Occluder {
  return [body.position[0], body.position[1], body.position[2], body.radius]
}

function sphereSpec(label: string, code: string, format: GPUTextureFormat) {
  return { label, code, format, buffers: SPHERE_VERTEX_BUFFERS, primitive: SOLID_SPHERE_PRIMITIVE, depth: { write: true, compare: 'less' as const } }
}

// Bodies without a texture of their own (moons Voyager only partly imaged) get a white one, so their
// flat `color` tint shows unchanged. The Sun's pipeline declares no further maps, so it gets none.
async function createTexturedBinding(
  context: BindingContext,
  pipeline: GPURenderPipeline,
  body: TexturedBody,
  maps?: SurfaceMaps,
): Promise<UniformBinding> {
  const color = body.textureUrl ? await context.textures.loadColor(body.textureUrl) : context.textures.white()
  const resources: GPUBindingResource[] = [color.createView(), context.sampler]
  if (maps) resources.push(maps.height.createView(), maps.nightLights.createView())
  const floatCount = maps ? LIT_UNIFORM_FLOAT_COUNT : SUN_UNIFORM_FLOAT_COUNT
  return createUniformBinding(context.device, pipeline, { label: body.id, floatCount, resources })
}
