import { mat4, vec3 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { createUniformBinding, writeUniforms, type UniformBinding } from '../../gpu/buffers'
import { BILLBOARD_PRIMITIVE, createScenePipeline } from '../../gpu/scenePipeline'
import type { Vec3 } from '../../math/tuples'
import { MAX_PUFFS, type Puff } from './launchExhaust'

// The exhaust's clouds round the pad (launchExhaust.ts) as soft round puffs facing the camera, lit
// as if they were balls (the Sun's side brighter, the sky's light all round), their young fire
// glowing; laid over the picture from the farthest to the nearest (depth tested, not written). In
// the metre pass, after the craft and the pad.

const FLOATS = 16 + 4 * 4 + MAX_PUFFS * 12
const OVER: GPUBlendState = {
  color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
}

const shaderCode = /* wgsl */ `
struct Uniforms {
  viewProjection: mat4x4f,
  right: vec4f,
  up: vec4f,
  toward: vec4f,
  sun: vec4f,
  places: array<vec4f, ${MAX_PUFFS}>,
  colours: array<vec4f, ${MAX_PUFFS}>,
  fires: array<vec4f, ${MAX_PUFFS}>,
}

@group(0) @binding(0) var<uniform> uni: Uniforms;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) corner: vec2f,
  @location(1) @interpolate(flat) index: u32,
}

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32, @builtin(instance_index) instance: u32) -> VertexOutput {
  var corners = array<vec2f, 4>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, 1.0));
  let corner = corners[vertexIndex];
  let p = uni.places[instance];
  var out: VertexOutput;
  out.position = uni.viewProjection * vec4f(p.xyz + (uni.right.xyz * corner.x + uni.up.xyz * corner.y) * p.w, 1.0);
  out.corner = corner;
  out.index = instance;
  return out;
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let r2 = dot(in.corner, in.corner);
  if (r2 >= 1.0) { discard; }
  // The ball's surface facing the camera there, and how the Sun and the sky light it.
  let normal = uni.right.xyz * in.corner.x + uni.up.xyz * in.corner.y + uni.toward.xyz * sqrt(1.0 - r2);
  let sunlit = max(dot(normal, uni.sun.xyz), 0.0);
  let light = uni.sun.w * (0.42 + 0.75 * sunlit);
  let colour = uni.colours[in.index];
  let fire = uni.fires[in.index].x;
  // Soft at the rim, a little lumpy.
  let edge = (1.0 - smoothstep(0.35, 1.0, r2)) * (0.85 + 0.15 * sin(in.corner.x * 7.0 + in.corner.y * 5.0));
  let alpha = colour.a * edge;
  let flame = vec3f(1.0, 0.55, 0.18) * fire * 6.0 * (1.0 - r2);
  return vec4f((colour.rgb * light * (1.0 - fire) + flame) * alpha, alpha);
}
`

export class LaunchExhaustRenderer {
  private count = 0

  private constructor(
    private readonly device: GPUDevice,
    private readonly pipeline: GPURenderPipeline,
    private readonly uniforms: UniformBinding,
  ) {}

  static async create(device: GPUDevice, format: GPUTextureFormat): Promise<LaunchExhaustRenderer> {
    const pipeline = await createScenePipeline(device, { label: 'launch exhaust', code: shaderCode, format, blend: OVER, primitive: BILLBOARD_PRIMITIVE, depth: { write: false, compare: 'less' } })
    return new LaunchExhaustRenderer(device, pipeline, createUniformBinding(device, pipeline, { label: 'launch exhaust', floatCount: FLOATS }))
  }

  // `world`: the launcher's frame in camera-relative metres; `toSun` among the stars; `light`: how
  // bright the day is on them.
  update(viewpoint: Viewpoint, world: mat4, puffs: readonly Puff[], sun: { toSun: Vec3; light: number }): void {
    const placed = puffs.map((puff) => ({ puff, at: vec3.transformMat4(vec3.create(), puff.at, world) }))
    // The farthest first (the camera is at the origin).
    placed.sort((a, b) => vec3.length(b.at) - vec3.length(a.at))
    const view = viewpoint.view
    const values = new Float32Array(FLOATS)
    values.set(viewpoint.viewProjection, 0)
    values.set([view[0], view[4], view[8], 0, view[1], view[5], view[9], 0, view[2], view[6], view[10], 0], 16)
    values.set([...sun.toSun, sun.light], 28)
    const base = 32
    placed.slice(0, MAX_PUFFS).forEach(({ puff, at }, i) => {
      values.set([at[0], at[1], at[2], puff.size], base + i * 4)
      values.set([...puff.colour, puff.cover], base + (MAX_PUFFS + i) * 4)
      values.set([puff.fire, 0, 0, 0], base + (2 * MAX_PUFFS + i) * 4)
    })
    this.count = Math.min(placed.length, MAX_PUFFS)
    writeUniforms(this.device, this.uniforms, values)
  }

  draw(pass: GPURenderPassEncoder): void {
    if (this.count === 0) return
    pass.setPipeline(this.pipeline)
    pass.setBindGroup(0, this.uniforms.bindGroup)
    pass.draw(4, this.count)
  }
}
