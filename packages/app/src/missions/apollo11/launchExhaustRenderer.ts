import { mat4, vec3 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { createUniformBinding, writeUniforms, type UniformBinding } from '../../gpu/buffers'
import { BILLBOARD_PRIMITIVE, createScenePipeline } from '../../gpu/scenePipeline'
import type { Vec3 } from '../../math/tuples'
import { MAX_PUFFS, type Puff } from './launchExhaust'

// The exhaust's clouds round the pad (launchExhaust.ts) as billowing puffs facing the camera - each
// its own pattern of lumps, ragged at the rim - lit as if they were lumpy balls (the Sun's side
// brighter, the sky's light all round), their young fire glowing; laid over the picture from the farthest to the nearest (depth tested, not written). In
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
  @location(2) @interpolate(flat) near: f32,
}

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32, @builtin(instance_index) instance: u32) -> VertexOutput {
  var corners = array<vec2f, 4>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, 1.0));
  let corner = corners[vertexIndex];
  let p = uni.places[instance];
  // A flat disc would cut through the ground and the launcher behind it and vanish where it does: it
  // is drawn pulled toward the camera by most of its size, shrunk to look the same size.
  let distance = max(length(p.xyz), 0.001);
  let pull = min(p.w * 0.8, distance * 0.5);
  let centre = p.xyz * ((distance - pull) / distance);
  let size = p.w * (distance - pull) / distance;
  var out: VertexOutput;
  out.position = uni.viewProjection * vec4f(centre + (uni.right.xyz * corner.x + uni.up.xyz * corner.y) * size, 1.0);
  // Gone soft as the camera comes into it: never a cloud's rim swept across the picture.
  out.near = smoothstep(p.w * 0.9, p.w * 2.2, distance);
  out.corner = corner;
  out.index = instance;
  return out;
}

fn hash2(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

fn noise2(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2f(1.0, 0.0)), u.x), mix(hash2(i + vec2f(0.0, 1.0)), hash2(i + vec2f(1.0, 1.0)), u.x), u.y);
}

// Billows: big lumps with smaller ones on them.
fn billows(p: vec2f) -> f32 {
  return noise2(p) * 0.55 + noise2(p * 2.3 + 5.1) * 0.3 + noise2(p * 5.1 + 9.7) * 0.15;
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let r2 = dot(in.corner, in.corner);
  if (r2 >= 1.0) { discard; }
  // Its own pattern, turned and moved by its seed.
  let seed = uni.fires[in.index].y;
  let turn = seed * 2.39996;
  let c = mat2x2f(cos(turn), sin(turn), -sin(turn), cos(turn)) * in.corner;
  let q = c * 2.4 + vec2f(seed * 7.31, seed * 3.17);
  let n = billows(q);
  // The lumps lean the surface: the sides toward the Sun of each brighter, the others in shade.
  let e = 0.08;
  let slope = vec2f(billows(q + vec2f(e, 0.0)) - n, billows(q + vec2f(0.0, e)) - n) / e;
  let ball = vec2f(in.corner.x, in.corner.y) + slope * 0.35;
  let normal = normalize(uni.right.xyz * ball.x + uni.up.xyz * ball.y + uni.toward.xyz * sqrt(max(1.0 - r2, 0.05)));
  let sunlit = max(dot(normal, uni.sun.xyz), 0.0);
  let light = uni.sun.w * (0.36 + 0.85 * sunlit) * (0.8 + 0.4 * n);
  let colour = uni.colours[in.index];
  let fire = uni.fires[in.index].x;
  // Thick in the middle, broken into billows toward the rim.
  let density = (1.0 - r2) * 1.1 + (n - 0.5) * 1.2;
  let edge = smoothstep(0.08, 0.5, density);
  let alpha = colour.a * edge * in.near;
  // The fire glows in its billows, hottest in their thick, yellower there.
  let hot = clamp(density - 0.15, 0.0, 1.0) * (0.3 + 1.4 * n * n);
  let flame = mix(vec3f(1.0, 0.42, 0.12), vec3f(1.0, 0.75, 0.4), hot) * fire * 6.0 * hot;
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
      values.set([puff.fire, puff.seed ?? 0, 0, 0], base + (2 * MAX_PUFFS + i) * 4)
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
