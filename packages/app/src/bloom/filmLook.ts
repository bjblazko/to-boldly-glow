// A film look over the finished picture, for scenes that want one (a lesson inside a spacecraft):
// contact shadows in creases and corners (ambient occlusion from the depth buffer, `occlusion`
// strong, looking `reach` metres around), the corners darkened (vignette), a fine grain moving from
// frame to frame, a grade - a little warmer, a little less saturated, the blacks lifted a touch -
// and depth of field: focused on what is in the middle of the picture, the rest blurred the more the
// farther it lies before or behind it (`blur`: the largest blur, in pixels). All 0: the picture as
// it is. `stock`: graded as on colour reversal film of the 1960s (Kodachrome's: dense blacks, a firm
// curve, rich reds and yellows, deep blue skies), and the grain as film's, strongest in the
// midtones; `letterbox`: of the picture's height, how much shows between black bars (1: none).
export interface FilmLook {
  vignette: number
  grain: number
  grade: number
  occlusion: number
  reach: number
  blur: number
  stock?: number
  letterbox?: number
}

export const NO_FILM_LOOK: FilmLook = { vignette: 0, grain: 0, grade: 0, occlusion: 0, reach: 0, blur: 0 }

// What the occlusion needs to know about the camera this frame: the projection's z terms (to turn a
// depth back into a distance) and how many pixels a metre spans at one metre's distance.
export interface FilmCamera {
  projection: ArrayLike<number>
  focalPixels: number
}

// The uniform block's floats (see FILM_LOOK_WGSL).
export function filmLookValues(look: FilmLook, seed: number, camera: FilmCamera): Float32Array<ArrayBuffer> {
  return Float32Array.from([look.vignette, look.grain, look.grade, seed % 1000, look.occlusion, look.reach, camera.projection[10], camera.projection[14], camera.focalPixels, look.blur, camera.projection[8], camera.projection[9], look.stock ?? 0, look.letterbox ?? 1, 0, 0])
}

export const FILM_LOOK_WGSL = /* wgsl */ `
struct FilmLook {
  // x: vignette, y: grain, z: grade, w: a seed that changes every frame (for the grain).
  strength: vec4f,
  // x: occlusion's strength, y: its reach (metres), z and w: the projection's z terms.
  occlusion: vec4f,
  // x: pixels per metre at one metre's distance, y: the depth of field's largest blur (pixels),
  // z and w: the projection's lens shift terms (minus where the view's pivot lies on screen, in NDC).
  screen: vec4f,
  // x: the film stock's grade, y: the letterbox (the height shown).
  film: vec4f,
}

// Colour reversal film (on display-encoded colour): dense blacks, a firm S curve, more colour, the
// shadows a little cool and the highlights warm.
fn filmStock(color: vec3f) -> vec3f {
  let luminance = dot(color, vec3f(0.2126, 0.7152, 0.0722));
  var c = mix(vec3f(luminance), color, 1.28);
  c *= mix(vec3f(0.95, 0.99, 1.07), vec3f(1.06, 1.0, 0.88), smoothstep(0.1, 0.8, luminance));
  c = max(c - vec3f(0.03), vec3f(0.0)) / 0.97;
  c = clamp(c, vec3f(0.0), vec3f(1.0));
  return mix(c, c * c * (3.0 - 2.0 * c), 0.45);
}

// How far the surface at a pixel is from the camera (metres), from the depth buffer: the depth is
// (A z + B) / -z for a point at view-space z, with A and B the projection's z terms.
fn distanceAt(depthMap: texture_depth_multisampled_2d, pixel: vec2i, look: FilmLook) -> f32 {
  let depth = textureLoad(depthMap, pixel, 0);
  return look.occlusion.w / (depth + look.occlusion.z);
}

// How open the surface at a pixel is (1: open, less in a crease or corner): pairs of neighbours on
// opposite sides, in two rings; where their mean is nearer than the pixel, it sits in a hollow. A
// plane, however slanted, gives none; a neighbour far in front (an object before a wall) counts
// for nothing, so objects get no dark halo.
fn openness(depthMap: texture_depth_multisampled_2d, uv: vec2f, look: FilmLook) -> f32 {
  let size = vec2f(textureDimensions(depthMap));
  let pixel = vec2i(uv * size);
  let here = distanceAt(depthMap, pixel, look);
  let reach = look.occlusion.y;
  if (look.occlusion.x <= 0.0 || here > 1000.0) { return 1.0; }
  let radius = clamp(reach * look.screen.x / here, 2.0, 48.0);
  let turn = grain(uv, 0.0) * 6.2832;
  var hollow = 0.0;
  for (var i = 0; i < 8; i++) {
    let angle = turn + f32(i) * 0.3927;
    let offset = vec2f(cos(angle), sin(angle)) * radius * select(0.5, 1.0, i % 2 == 1);
    let a = distanceAt(depthMap, clamp(pixel + vec2i(offset), vec2i(0), vec2i(size) - 1), look);
    let b = distanceAt(depthMap, clamp(pixel - vec2i(offset), vec2i(0), vec2i(size) - 1), look);
    let depth = here - (a + b) * 0.5;
    hollow += smoothstep(0.0, reach * 0.5, depth) * (1.0 - smoothstep(reach, reach * 3.0, depth));
  }
  return 1.0 - look.occlusion.x * hollow / 8.0;
}

fn grain(uv: vec2f, seed: f32) -> f32 {
  return fract(sin(dot(uv * 1000.0 + vec2f(seed, seed * 1.7), vec2f(12.9898, 78.233))) * 43758.5453) - 0.5;
}

// On display-encoded colour (after tonemapping).
fn filmLook(color: vec3f, uv: vec2f, look: FilmLook) -> vec3f {
  let luminance = dot(color, vec3f(0.2126, 0.7152, 0.0722));
  let graded = (mix(vec3f(luminance), color, 0.82) * vec3f(1.04, 1.0, 0.93)) * 0.96 + vec3f(0.025, 0.022, 0.02);
  var result = mix(color, graded, look.strength.z);
  result = mix(result, filmStock(result), look.film.x);
  // The vignette over the part between the bars.
  let band = look.film.y;
  let fromMiddle = length((uv - vec2f(0.5)) * vec2f(1.0, 0.8 / band)) * 1.4;
  result *= 1.0 - look.strength.x * smoothstep(0.35, 1.0, fromMiddle);
  let tone = dot(result, vec3f(0.333));
  result += grain(uv, look.strength.w) * look.strength.y * mix(1.0, 0.5 + 2.0 * tone * (1.0 - tone), look.film.x);
  if (abs(uv.y - 0.5) > band * 0.5) { return vec3f(0.0); }
  return clamp(result, vec3f(0.0), vec3f(1.0));
}

// The scene's colour with depth of field: focused on the distance at the view's pivot (the middle
// of the picture, moved by the lens shift - a lesson's scene stands beside its panel), a
// pixel blurred over a disc as wide as its circle of confusion (|1 - focus / distance|, so the
// near blurs more than the far), up to the look's largest blur.
fn focused(hdr: texture_2d<f32>, hdrSampler: sampler, depthMap: texture_depth_multisampled_2d, uv: vec2f, look: FilmLook) -> vec3f {
  let sharp = textureSampleLevel(hdr, hdrSampler, uv, 0.0).rgb;
  if (look.screen.y <= 0.0) { return sharp; }
  let size = vec2f(textureDimensions(depthMap));
  let pivot = vec2f(0.5 - look.screen.z * 0.5, 0.5 + look.screen.w * 0.5);
  let focus = distanceAt(depthMap, vec2i(clamp(pivot, vec2f(0.0), vec2f(1.0)) * (size - 1.0)), look);
  let here = distanceAt(depthMap, vec2i(uv * size), look);
  let blur = min(abs(1.0 - focus / min(here, 1000.0)) * look.screen.y, look.screen.y);
  if (blur < 0.5) { return sharp; }
  var sum = sharp;
  for (var i = 0; i < 12; i++) {
    let angle = f32(i) * 0.5236;
    let ring = select(0.5, 1.0, i % 2 == 1);
    sum += textureSampleLevel(hdr, hdrSampler, uv + vec2f(cos(angle), sin(angle)) * blur * ring / size, 0.0).rgb;
  }
  return sum / 13.0;
}
`
