// Ground under a model that stands on it (pad 39A under the mobile launcher; ModelPose's ground):
// the sky's light it loses under the launcher's deck, a soft shadow round the hard one the Sun
// casts, and the detail an aerial photograph of 0.8 m a pixel has not got - the hardstand's
// concrete in slabs with their joints, each slab a little lighter or darker, stains and a fine
// grain; the grass and sand round it mottled. Part of the model shader (modelShader.ts).

export const GROUND_WGSL = /* wgsl */ `
// How much of the sky a strip of roof hides, seen from under it: the share of the cosine-weighted
// sky behind a strip from a to b (m across, from the point) at a height h over it.
fn stripShare(a: f32, b: f32, h: f32) -> f32 {
  return 0.5 * (b / sqrt(b * b + h * h) - a / sqrt(a * a + h * h));
}

// The share of the sky's light reaching a point (model frame) under the deck: all of it outside
// and above, the deck's share taken off beneath (the hole over the flame trench given back).
fn skyOver(local: vec3f) -> f32 {
  if (uni.groundShape.w < 0.5 || local.y > uni.groundShape.y - 0.05) { return 1.0; }
  let h = max(0.25, uni.groundShape.y - local.y);
  let deck = stripShare(uni.ground.x - local.x, uni.ground.y - local.x, h) * stripShare(uni.ground.z - local.z, uni.ground.w - local.z, h);
  let s = uni.groundShape.x;
  let hole = stripShare(-s - local.x, s - local.x, h) * stripShare(-s - local.z, s - local.z, h);
  return 1.0 - 0.92 * max(0.0, deck - hole);
}

fn hash2(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

// How close a point is to a joint between slabs of a side (m), sawn 2 cm wide.
fn jointNear(p: vec2f, side: f32, footprint: f32) -> f32 {
  let q = abs(fract(p / side + 0.5) - 0.5) * side;
  let d = min(q.x, q.y);
  return 1.0 - smoothstep(0.02, 0.05 + footprint, d);
}

// The photograph's colour with the made-up detail, at a point (model frame, m), as fine as a pixel
// there allows (finer fades out: no shimmer from afar).
fn groundDetail(albedo: vec3f, local: vec3f, normal: vec3f, footprint: f32) -> vec3f {
  let p = local.xz;
  let light = dot(albedo, vec3f(0.3, 0.59, 0.11));
  let grey = 1.0 - smoothstep(0.08, 0.2, max(albedo.r, max(albedo.g, albedo.b)) - min(albedo.r, min(albedo.g, albedo.b)));
  // Concrete: the flat hardstand where the photograph is light and grey.
  let flat = step(0.995, normal.y) * step(uni.groundShape.z - 0.1, local.y);
  let concrete = flat * grey * smoothstep(0.1, 0.2, light);
  let sharp = 1.0 - smoothstep(0.08, 0.6, footprint);
  let slab = floor(p / 7.5);
  let tone = 0.93 + 0.12 * hash2(slab);
  let joint = jointNear(p, 7.5, footprint) * sharp;
  let stains = noise3(vec3f(p * 0.08, 1.7)) * 0.6 + noise3(vec3f(p * 0.35, 4.1)) * 0.4;
  let grain = noise3(vec3f(p * 7.0, 2.3)) * (1.0 - smoothstep(0.02, 0.12, footprint));
  let onConcrete = tone * mix(0.86, 1.08, stains) * (1.0 - 0.55 * joint) * mix(0.94, 1.05, grain);
  let mottle = noise3(vec3f(p * 0.6, 3.3)) * 0.6 + noise3(vec3f(p * 2.5, 5.9)) * 0.4 * sharp;
  let onEarth = mix(0.84, 1.12, mottle);
  // A wall (the flame trench's): the photograph only smeared down it - poured concrete instead,
  // stained in runs from the top, darker toward the floor.
  let runs = noise3(vec3f(p.x * 1.3 + p.y * 1.3, local.y * 0.15, 0.5)) * 0.7 + noise3(vec3f((p.x + p.y) * 6.0, local.y * 0.6, 7.7)) * 0.3;
  let wall = vec3f(0.34, 0.33, 0.31) * mix(0.7, 1.1, runs) * mix(0.75, 1.0, smoothstep(uni.groundShape.z - 12.0, uni.groundShape.z, local.y));
  return mix(albedo * mix(onEarth, onConcrete, concrete), wall * mix(0.93, 1.05, grain), 1.0 - smoothstep(0.5, 0.8, normal.y));
}
`
