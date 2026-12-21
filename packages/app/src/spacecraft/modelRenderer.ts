import { mat4, vec3 } from 'gl-matrix'
import type { Viewpoint } from '../camera/viewpoint'
import { createScenePipeline } from '../gpu/scenePipeline'
import type { TextureLoader } from '../gpu/textureLoader'
import type { Vec3 } from '../math/tuples'
import { MODEL_VERTEX_FLOATS, type ModelData } from './modelFile'
import { packHinges } from './modelHinge'
import { ASSEMBLY_KIND_CODE, MAX_ASSEMBLIES, MAX_LAMPS, MODEL_UNIFORM_FLOAT_COUNT, modelShaderCode } from './modelShader'
import { createShadowPipeline, lampViewProjection, ModelShadowMap, SHADOW_FORMAT, type ShadowCaster, type ShadowMesh } from './modelShadow'

const MODEL_VERTEX_BUFFERS: GPUVertexBufferLayout[] = [
  {
    arrayStride: MODEL_VERTEX_FLOATS * 4,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' },
      { shaderLocation: 2, offset: 24, format: 'float32x2' },
      { shaderLocation: 3, offset: 32, format: 'float32' },
    ],
  },
  // Its hard edges, for its used look (modelFile.ts's edges; zeros: none).
  { arrayStride: 8, attributes: [{ shaderLocation: 4, offset: 0, format: 'float16x4' }] },
]

// How a model is shown this frame.
export interface ModelPose {
  // Model (metres, its own frame) to world.
  world: mat4
  // Toward the Sun, in world space.
  toSun: Vec3
  // 0: assembled, 1: taken fully apart (each assembly moved by its offset).
  explode: number
  // How strongly the relief map (the detail texture) tilts the light (bumpShader.ts); none if absent.
  bump?: number
  // The assembly picked out (-1: none), and how strongly (0 hides the effect).
  highlight: { assembly: number; strength: number }
  // How strong the sunlight and the shadowless fill are; a texture that is a photo of something
  // already lit (the Golden Record) wants mostly fill, so it isn't darkened twice.
  // `wear`: grime, streaks and uneven paint drawn over surfaces in the model's own frame (0: none,
  // 1: a vehicle that has stood on the pad), for models whose textures are plain colours.
  light?: { sun: number; fill: number; wear?: number }
  // How far it is cut open (0: closed, 1: open from the bottom to the top of the exploded view).
  cut?: number
  // How visible each assembly is (0 to 1, by index; 1 where not given): parts thrown off fade.
  visibility?: readonly number[]
  // Lamps lighting it from near by (a cabin's floodlights), in world space.
  lamps?: readonly Lamp[]
  // Each assembly's material, by index (a soft plastic sheen where not given).
  materials?: readonly (Material | undefined)[]
  // Each assembly's fold about its hinge, by index (see modelHinge.ts; none: nothing folds).
  hinges?: readonly Float32Array[]
  // A craft in space: the Sun casts its shadows (a model made with shadows), and the body near by
  // throws light back - toward it (world), how strongly, its colour and its apparent radius.
  // `regolith`: lunar ground, its fine detail made up in the shader; `relief`: the Moon's region from
  // orbit, shaded from its relief map (the model's detail texture; reliefShader.ts).
  // With both and `blend`: lunar ground of its own inside the region, handing over to it (Blend).
  space?: { bounce: { direction: Vec3; strength: number; color: Vec3; cosRadius: number } | null; regolith?: boolean; relief?: Relief; blend?: Blend }
  // Where the Sun's shadow map is spent (world): a part of a large model near the camera, sharp,
  // rather than all of it, coarse. The whole model where not given.
  shadowFocus?: { centre: Vec3; radius: number }
  // On the Earth's ground too the Sun casts its shadows (a model made with shadows): the pad's.
  sunShadows?: boolean
  // A deck standing over the model's ground (an assembly of kind 'ground'), hiding the sky from
  // what is under it (groundShader.ts; model frame, m): its extent across, the square hole in it
  // round the origin (half its side), its underside's height and the ground's flat top's.
  deck?: { x: [number, number]; z: [number, number]; hole: number; underside: number; top: number }
}

// How a surface shines: how tight its highlight is and how strong; a mirror-like one (the command
// module's aluminized skin) also reflects its surroundings, as strongly as it shines.
// The relief map's region (degrees) and its lowest point (m over 1727.4 km, as its coarse heights
// count from).
export interface Relief {
  bounds: { west: number; east: number; south: number; north: number }
  lowestM: number
}

// Where lunar ground of its own hands over to the Moon's region round it (model frame, m): the
// Moon's centre, the ring's middle, and where across it the handing over begins and ends.
export interface Blend {
  moonCentre: Vec3
  middle: Vec3
  from: number
  to: number
}

// The Moon region's maps, for its ground or for ground inside it (moonRegionRenderer.ts).
export interface RegionTextures {
  relief: GPUTexture
  heights: GPUTexture
  colour: GPUTexture
}

export interface Material {
  shininess: number
  shine: number
  mirror?: boolean
}

// What the shader gets for a material (part.zw): a mirror-like one by a negative shininess.
export function materialCode({ shininess, shine, mirror }: Material): [number, number] {
  return [mirror ? -shininess : shininess, shine]
}

const PLAIN: Material = { shininess: 24, shine: 0.25 }

// A lamp: where it is, how far its light reaches (metres) and its colour times its strength.
export interface Lamp {
  place: Vec3
  reach: number
  color: Vec3
}

// A spacecraft in sunlight: the shadowed side stays dark, as in space, with a faint fill.
const SUNLIT: { sun: number; fill: number; wear?: number } = { sun: 1, fill: 0.07 }
const OFFSETS_AT = 48
const PARTS_AT = OFFSETS_AT + MAX_ASSEMBLIES * 4
const LAMPS_AT = PARTS_AT + MAX_ASSEMBLIES * 4
const SHADOW_AT = LAMPS_AT + MAX_LAMPS * 8
const HINGES_AT = SHADOW_AT + 20
const SPACE_AT = HINGES_AT + MAX_ASSEMBLIES * 12
const DECK_AT = SPACE_AT + 28

// What every model shares: the device, the scene's color format, the pipelines (both faces of
// every triangle drawn - a probe's thin sheets - or only the front - a scanned room, whose surfaces
// are not meant to be seen from behind), the texture loader and a sampler, and for lamps' shadows
// their depth-only pipeline, a comparing sampler and a map that shadows nothing (for models without).
export interface ModelContext {
  device: GPUDevice
  format: GPUTextureFormat
  pipelines: Record<'bothSides' | 'frontOnly', GPURenderPipeline>
  textures: TextureLoader
  sampler: GPUSampler
  shadows: { pipeline: GPURenderPipeline; sampler: GPUSampler; none: GPUTextureView }
  // The detail tile lunar ground is drawn with (a white texel for every other model).
  noDetail: GPUTextureView
}

export async function createModelContext(device: GPUDevice, format: GPUTextureFormat, textures: TextureLoader): Promise<ModelContext> {
  const pipeline = (cullMode: GPUCullMode) =>
    createScenePipeline(device, {
      label: `textured model (${cullMode === 'none' ? 'both sides' : 'front only'})`,
      code: modelShaderCode,
      format,
      primitive: { topology: 'triangle-list', cullMode },
      depth: { write: true, compare: 'less' },
      buffers: MODEL_VERTEX_BUFFERS,
    })
  const [bothSides, frontOnly, shadowPipeline] = await Promise.all([pipeline('none'), pipeline('back'), createShadowPipeline(device)])
  // Repeating: some models tile a texture across a part (NASSP's lunar module's spars and radiator).
  const sampler = device.createSampler({ label: 'model sampler', addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 16 })
  const shadowSampler = device.createSampler({ label: 'model shadow sampler', compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' })
  const none = device.createTexture({ label: 'no shadow map', size: [1, 1], format: SHADOW_FORMAT, usage: GPUTextureUsage.TEXTURE_BINDING }).createView()
  return { device, format, pipelines: { bothSides, frontOnly }, textures, sampler, shadows: { pipeline: shadowPipeline, sampler: shadowSampler, none }, noDetail: textures.white().createView() }
}

interface Draw {
  bindGroup: GPUBindGroup
  firstIndex: number
  indexCount: number
}

// Draws one textured model (a spacecraft, the Golden Record): one draw per texture, all reading one
// uniform block.
export class ModelRenderer {
  private readonly values = new Float32Array(MODEL_UNIFORM_FLOAT_COUNT)

  private constructor(
    private readonly context: ModelContext,
    private readonly mesh: { pipeline: GPURenderPipeline; vertex: GPUBuffer; edges: GPUBuffer; index: GPUBuffer; format: GPUIndexFormat; indexCount: number; uniforms: GPUBuffer },
    private readonly draws: Draw[],
    private readonly shape: { cutaway: Cutaway; middle: Vec3; radius: number; shadowMap: ModelShadowMap | null; borrowed: boolean },
  ) {}

  // The model's textures are loaded from next to it (`textureBaseUrl`/<file>); `shadows`: lamps
  // will light it and the first casts shadows (a shadow map of its own); `detail`: lunar ground's
  // detail tile; `region`: the Moon region's maps; `colour`: a texture already loaded, drawn in
  // place of the model's own (shared with another model); `shadowSize`: its shadow map's size;
  // `shadowFrom`: another model whose (Sun's) shadow map it is shaded by too, drawn by that one.
  static async create(context: ModelContext, model: ModelData, textureBaseUrl: string, { shadows = false, detail, region, colour, shadowSize, shadowFrom }: { shadows?: boolean; detail?: GPUTexture; region?: RegionTextures; colour?: GPUTexture; shadowSize?: number; shadowFrom?: ModelRenderer } = {}): Promise<ModelRenderer> {
    const { device } = context
    const pipeline = model.description.oneSided ? context.pipelines.frontOnly : context.pipelines.bothSides
    const shadowMap = shadowFrom?.shape.shadowMap ?? (shadows ? ModelShadowMap.create(device, context.shadows.pipeline, shadowSize) : null)
    const uniforms = device.createBuffer({ label: 'model uniforms', size: MODEL_UNIFORM_FLOAT_COUNT * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    const draws = await Promise.all(
      model.description.draws.map(async ({ texture, firstIndex, indexCount }) => ({
        bindGroup: bindTexture(context, { pipeline, uniforms, shadowMap: shadowMap?.view ?? context.shadows.none, detail, region }, colour ?? (await context.textures.loadColor(`${textureBaseUrl}/${texture}`))),
        firstIndex,
        indexCount,
      })),
    )
    const { min, max } = model.description.bounds
    const middle: Vec3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
    const radius = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2
    return new ModelRenderer(context, { pipeline, ...uploadMesh(device, model), indexCount: model.description.indexCount, uniforms }, draws, { cutaway: cutawayOf(model), middle, radius, shadowMap, borrowed: Boolean(shadowFrom?.shape.shadowMap) })
  }

  // `offsets`: how far each assembly moves out when fully exploded (metres, model frame).
  update(viewpoint: Viewpoint, pose: ModelPose, offsets: readonly Vec3[]): void {
    const { values } = this
    values.set(viewpoint.viewProjection, 0)
    values.set(pose.world, 16)
    const light = pose.light ?? SUNLIT
    values.set([...pose.toSun, light.sun], 32)
    values.set([viewpoint.position[0], viewpoint.position[1], viewpoint.position[2], 1], 36)
    values.set([light.fill, light.wear ?? 0, pose.explode, pose.bump ?? 0], 40)
    const cut = pose.cut ?? 0
    const { cutaway } = this.shape
    values.set([pose.highlight.assembly, pose.highlight.strength, cut > 0 ? 1 : 0, cutaway.bottom + cut * cutaway.reach], 44)
    writeAssemblies(values, pose, cutaway.kinds, offsets)
    writeLamps(values, pose.lamps ?? [])
    writeSpace(values, pose, Boolean(this.shape.shadowMap))
    this.updateShadow(pose, offsets)
    this.context.device.queue.writeBuffer(this.mesh.uniforms, 0, values)
  }

  // Other models casting their shadows on this one (after update; with a shadow map of its own).
  castShadows(casters: readonly ShadowCaster[]): void {
    this.shape.shadowMap?.cast(casters)
  }

  // Its mesh, to cast its shadow into another model's map.
  get shadowMesh(): ShadowMesh {
    return this.mesh
  }

  // Before the scene's pass: the first lamp's shadow map, for a model that has one and a lamp.
  encodeShadow(encoder: GPUCommandEncoder): void {
    if (this.shape.shadowMap && !this.shape.borrowed && this.values[SHADOW_AT + 16] > 0) this.shape.shadowMap.encode(encoder, this.mesh)
  }

  // The first lamp looks at the model's middle; its projection goes to both shaders.
  private updateShadow(pose: ModelPose, offsets: readonly Vec3[]): void {
    const projection = this.shadowProjection(pose)
    const { shadowMap } = this.shape
    if (!shadowMap || !projection) {
      this.values.set([0, 0, 0, 0], SHADOW_AT + 16)
      return
    }
    if (!this.shape.borrowed) shadowMap.update(projection, pose.world, { amount: pose.explode, offsets, hinges: pose.hinges })
    this.values.set(projection, SHADOW_AT)
    this.values.set([1, 1 / shadowMap.size, 0, 0], SHADOW_AT + 16)
  }

  // Whose shadows: the Sun's for a craft in space or on sunlit ground, else the first lamp's (it looks at the model's
  // middle); none without a map or a lamp.
  private shadowProjection(pose: ModelPose): mat4 | null {
    const { shadowMap, middle, radius } = this.shape
    if (!shadowMap) return null
    const target = vec3.transformMat4(vec3.create(), middle, pose.world)
    if (pose.space || pose.sunShadows) return pose.shadowFocus ? sunViewProjection(vec3.fromValues(...pose.shadowFocus.centre), pose.toSun, pose.shadowFocus.radius) : sunViewProjection(target, pose.toSun, radius)
    const lamp = pose.lamps?.[0]
    return lamp ? lampViewProjection(lamp.place, [target[0], target[1], target[2]], lamp.reach) : null
  }

  draw(pass: GPURenderPassEncoder): void {
    pass.setPipeline(this.mesh.pipeline)
    pass.setVertexBuffer(0, this.mesh.vertex)
    pass.setVertexBuffer(1, this.mesh.edges)
    pass.setIndexBuffer(this.mesh.index, this.mesh.format)
    for (const { bindGroup, firstIndex, indexCount } of this.draws) {
      pass.setBindGroup(0, bindGroup)
      pass.drawIndexed(indexCount, 1, firstIndex)
    }
  }
}

// Each assembly's offset, its kind, how visible it is, its material and its fold.
function writeAssemblies(values: Float32Array, pose: ModelPose, kinds: readonly number[], offsets: readonly Vec3[]): void {
  offsets.slice(0, MAX_ASSEMBLIES).forEach((offset, index) => values.set([...offset, 0], OFFSETS_AT + index * 4))
  writeParts(values, pose, kinds)
  packHinges(values, HINGES_AT, pose.hinges, MAX_ASSEMBLIES)
}

function writeParts(values: Float32Array, { visibility, materials }: ModelPose, kinds: readonly number[]): void {
  for (let index = 0; index < MAX_ASSEMBLIES; index++) {
    values.set([kinds[index], visibility?.[index] ?? 1, ...materialCode(materials?.[index] ?? PLAIN)], PARTS_AT + index * 4)
  }
}

// Each lamp's place and reach, then its colour; the slots left over stay dark (reach 0).
function writeLamps(values: Float32Array, lamps: readonly Lamp[]): void {
  for (let index = 0; index < MAX_LAMPS; index++) {
    const lamp = lamps[index]
    values.set(lamp ? [...lamp.place, lamp.reach] : [0, 0, 0, 0], LAMPS_AT + index * 4)
    values.set(lamp ? [...lamp.color, 0] : [0, 0, 0, 0], LAMPS_AT + (MAX_LAMPS + index) * 4)
  }
}

// What the cut needs: each assembly's kind as the shader counts it, and the heights the cut sweeps
// over - from the model's bottom to its top with every part moved fully out.
interface Cutaway {
  kinds: number[]
  bottom: number
  reach: number
}

function cutawayOf({ description }: ModelData): Cutaway {
  const kinds = Array.from({ length: MAX_ASSEMBLIES }, (_, index) => ASSEMBLY_KIND_CODE[description.assemblies[index]?.kind ?? 'solid'])
  const highest = Math.max(0, ...description.assemblies.map((assembly) => assembly.explode[1]))
  const { min, max } = description.bounds
  return { kinds, bottom: min[1], reach: max[1] + highest - min[1] }
}

function bindTexture({ device, sampler, shadows, noDetail }: ModelContext, { pipeline, uniforms, shadowMap, detail, region }: { pipeline: GPURenderPipeline; uniforms: GPUBuffer; shadowMap: GPUTextureView; detail?: GPUTexture; region?: RegionTextures }, texture: GPUTexture): GPUBindGroup {
  return device.createBindGroup({
    label: `model ${texture.label}`,
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniforms } },
      { binding: 1, resource: sampler },
      { binding: 2, resource: texture.createView() },
      { binding: 3, resource: shadows.sampler },
      { binding: 4, resource: shadowMap },
      { binding: 5, resource: detail?.createView() ?? noDetail },
      ...regionEntries(region, noDetail),
    ],
  })
}

// Buffer sizes must be multiples of 4 bytes: an odd count of 16-bit indices is padded.
function uploadMesh(device: GPUDevice, { vertices, indices, description, edges }: ModelData): { vertex: GPUBuffer; edges: GPUBuffer; index: GPUBuffer; format: GPUIndexFormat } {
  const vertex = device.createBuffer({ label: 'model vertices', size: vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST })
  device.queue.writeBuffer(vertex, 0, vertices)
  // A model without edges gets zeros (a new buffer is): no edge anywhere.
  const edgeBuffer = device.createBuffer({ label: 'model edges', size: Math.max(8, description.vertexCount * 8), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST })
  if (edges) device.queue.writeBuffer(edgeBuffer, 0, edges)
  const indexBytes = Math.ceil(indices.byteLength / 4) * 4
  const index = device.createBuffer({ label: 'model indices', size: indexBytes, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST })
  const padded = new Uint8Array(indexBytes)
  padded.set(new Uint8Array(indices.buffer, indices.byteOffset, indices.byteLength))
  device.queue.writeBuffer(index, 0, padded)
  return { vertex, edges: edgeBuffer, index, format: description.indexFormat }
}

// The Moon region's maps (bindings 6 to 8), or the plain texel in their place.
function regionEntries(region: RegionTextures | undefined, none: GPUTextureView): GPUBindGroupEntry[] {
  const views = region ? [region.heights, region.relief, region.colour].map((texture) => texture.createView()) : [none, none, none]
  return views.map((resource, i) => ({ binding: 6 + i, resource }))
}

// How the shader draws ground: 3 its own inside the region handing over to it, 2 the region's, 1
// lunar ground of its own, 0 none.
const groundCode = (space: NonNullable<ModelPose['space']>) => (space.relief && space.blend ? 3 : space.relief ? 2 : space.regolith ? 1 : 0)

// In space: whether it is, the body near by and whether the shadow map is the Sun's (on the
// ground too, with sunShadows); and the deck over its ground.
function writeSpace(values: Float32Array, pose: ModelPose, shadows: boolean): void {
  const { space, deck } = pose
  values.set(deck ? [deck.x[0], deck.x[1], deck.z[0], deck.z[1], deck.hole, deck.underside, deck.top, 1] : [0, 0, 0, 0, 0, 0, 0, 0], DECK_AT)
  if (!space) {
    values.fill(0, SPACE_AT, SPACE_AT + 28)
    values[SPACE_AT + 2] = pose.sunShadows && shadows ? 1 : 0
    return
  }
  const bounce = space.bounce ?? { direction: [0, 0, 0], strength: 0, color: [0, 0, 0], cosRadius: 1 }
  values.set([1, bounce.cosRadius, shadows ? 1 : 0, groundCode(space)], SPACE_AT)
  values.set([...bounce.direction, bounce.strength], SPACE_AT + 4)
  values.set([...bounce.color, 1], SPACE_AT + 8)
  writeGround(values, space)
}

// The region's maps' place (and lowest point), and where ground of its own hands over to it.
function writeGround(values: Float32Array, { relief, blend }: NonNullable<ModelPose['space']>): void {
  values.set(relief ? [relief.bounds.west, relief.bounds.east, relief.bounds.south, relief.bounds.north, relief.lowestM, 0, 0, 0] : [0, 0, 0, 0, 0, 0, 0, 0], SPACE_AT + 12)
  values.set(blend ? [...blend.moonCentre, blend.from, ...blend.middle, blend.to] : [0, 0, 0, 0, 0, 0, 0, 0], SPACE_AT + 20)
}

// The Sun's shadow map: looking along its light at the model's middle, square and parallel, just
// big enough for the model (metres).
function sunViewProjection(middle: vec3, toSun: Vec3, radius: number): mat4 {
  const place = vec3.scaleAndAdd(vec3.create(), middle, toSun, radius * 2)
  const up: Vec3 = Math.abs(toSun[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]
  const view = mat4.lookAt(mat4.create(), place, middle, up)
  return mat4.multiply(mat4.create(), mat4.orthoZO(mat4.create(), -radius, radius, -radius, radius, radius * 0.5, radius * 3.5), view)
}
