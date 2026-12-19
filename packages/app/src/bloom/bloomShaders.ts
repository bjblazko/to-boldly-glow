import { FULLSCREEN_TRIANGLE_VERTEX_WGSL } from '../gpu/fullscreenTriangle'
import { FILM_LOOK_WGSL } from './filmLook'
import { TONEMAP_WGSL } from './tonemapWgsl'

// Bright-pass: extracts the portion of the HDR scene color above THRESHOLD (per channel, not
// luminance — simpler, and sufficient for a single dominant bloom source like the Sun). Rendered
// into the bloom mip chain's base level, which is already half the canvas resolution.
const BLOOM_THRESHOLD = 1.0

export const brightPassShaderCode = /* wgsl */ `
${FULLSCREEN_TRIANGLE_VERTEX_WGSL}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTexture: texture_2d<f32>;

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let color = textureSampleLevel(inputTexture, inputSampler, in.uv, 0.0).rgb;
  let bright = max(color - vec3f(${BLOOM_THRESHOLD.toFixed(1)}), vec3f(0.0));
  return vec4f(bright, 1.0);
}
`

// The scene's picture as it is: added into a film frame's exposure (bloom.ts's expose) with a
// constant blend - the exposure kept the mean of the pictures added.
export const exposeShaderCode = /* wgsl */ `
${FULLSCREEN_TRIANGLE_VERTEX_WGSL}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTexture: texture_2d<f32>;

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  return vec4f(textureSampleLevel(inputTexture, inputSampler, in.uv, 0.0).rgb, 1.0);
}
`

// Dual-Kawase-style upsample: a 9-tap tent filter (weights 4/2/2/2/2/1/1/1/1, sum 16) sampling the
// smaller/blurrier mip level. The render pass this draws into uses additive blending and loadOp
// 'load', so this adds a widened, blurred copy of the level below onto whatever the downsample
// chain already wrote at this level — progressively accumulating blur from coarse to fine mips.
export const bloomUpsampleShaderCode = /* wgsl */ `
${FULLSCREEN_TRIANGLE_VERTEX_WGSL}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTexture: texture_2d<f32>;

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let texelSize = 1.0 / vec2f(textureDimensions(inputTexture));
  var sum = textureSampleLevel(inputTexture, inputSampler, in.uv, 0.0).rgb * 4.0;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(-texelSize.x, 0.0), 0.0).rgb * 2.0;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(texelSize.x, 0.0), 0.0).rgb * 2.0;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(0.0, -texelSize.y), 0.0).rgb * 2.0;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(0.0, texelSize.y), 0.0).rgb * 2.0;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(-texelSize.x, -texelSize.y), 0.0).rgb;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(texelSize.x, -texelSize.y), 0.0).rgb;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(-texelSize.x, texelSize.y), 0.0).rgb;
  sum += textureSampleLevel(inputTexture, inputSampler, in.uv + vec2f(texelSize.x, texelSize.y), 0.0).rgb;
  return vec4f(sum / 16.0, 1.0);
}
`

// Composite: adds the bloom mip chain's base level (already upsampled/accumulated back up to it)
// onto the full-resolution HDR scene color, then tonemaps it down to displayable [0,1] (see
// tonemapWgsl.ts) and gives it the scene's film look, if any (filmLook.ts), before writing to the
// swapchain. This is the only pass that touches the swapchain.
const BLOOM_INTENSITY = 0.6

export const bloomCompositeShaderCode = /* wgsl */ `
${FULLSCREEN_TRIANGLE_VERTEX_WGSL}
${TONEMAP_WGSL}
${FILM_LOOK_WGSL}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var hdrTexture: texture_2d<f32>;
@group(0) @binding(2) var bloomTexture: texture_2d<f32>;
@group(0) @binding(3) var<uniform> look: FilmLook;
@group(0) @binding(4) var depthMap: texture_depth_multisampled_2d;

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let hdrColor = focused(hdrTexture, inputSampler, depthMap, in.uv, look);
  let bloomColor = textureSampleLevel(bloomTexture, inputSampler, in.uv, 0.0).rgb;
  let combined = hdrColor * openness(depthMap, in.uv, look) + bloomColor * ${BLOOM_INTENSITY.toFixed(1)};
  return vec4f(filmLook(tonemap(combined), in.uv, look), 1.0);
}
`
