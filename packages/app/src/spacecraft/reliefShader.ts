// The Moon's region seen from lunar orbit (the Apollo 11 tour's moonRegion): its ground shaded from
// the relief map (the data pipeline's moonRelief: LOLA's slopes and heights every ~474 m) instead of
// the mesh's few-kilometre normals, shadowed where the ground toward the Sun stands higher than the
// line to it (a low Sun's long shadows), and finer than the map with made-up craters and grain that
// fade in as the camera comes near. Part of the model shader (modelShader.ts); the region's frame
// follows from its texture coordinates: longitude east with u, latitude south with v.

export const RELIEF_WGSL = /* wgsl */ `
const RELIEF_DEG = 0.017453292;
const RELIEF_MOON_M = 1737400.0;

struct ReliefGround {
  normal: vec3f,
  albedo: f32,
  lit: f32,
}

// East, north and up at a point of the region, in the Moon's (the model's) axes.
fn reliefFrame(uv: vec2f) -> mat3x3f {
  let longitude = mix(uni.relief.x, uni.relief.y, uv.x) * RELIEF_DEG;
  let latitude = mix(uni.relief.w, uni.relief.z, uv.y) * RELIEF_DEG;
  let up = vec3f(cos(latitude) * cos(longitude), cos(latitude) * sin(longitude), sin(latitude));
  let east = vec3f(-sin(longitude), cos(longitude), 0.0);
  return mat3x3f(east, cross(up, east), up);
}

// Metres east and north per unit of u and v there.
fn reliefMetres(uv: vec2f) -> vec2f {
  let latitude = mix(uni.relief.w, uni.relief.z, uv.y) * RELIEF_DEG;
  return vec2f((uni.relief.y - uni.relief.x) * RELIEF_DEG * RELIEF_MOON_M * cos(latitude), (uni.relief.w - uni.relief.z) * RELIEF_DEG * RELIEF_MOON_M);
}

// The ground's height (m over the region's lowest point): the coarse heights, and how far the
// ground stands over them (blue, 2 m a step from 128).
fn reliefHeight(uv: vec2f, level: f32) -> f32 {
  let over = (textureSampleLevel(detailTexture, modelSampler, uv, level).b * 255.0 - 128.0) * 2.0;
  return textureSampleLevel(reliefCoarse, modelSampler, uv, 0.0).r + over;
}

// Integer hashing (PCG): the cells' numbers run into the hundreds of thousands, where a sine-based
// hash in 32-bit floats falls into stripes.
fn reliefPcg(v: u32) -> u32 {
  let s = v * 747796405u + 2891336453u;
  let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}

fn reliefHash(cell: vec2f, size: f32) -> vec3f {
  let a = reliefPcg(bitcast<u32>(i32(cell.x)) ^ reliefPcg(bitcast<u32>(i32(cell.y)) ^ u32(size * 16.0)));
  let b = reliefPcg(a);
  let c = reliefPcg(b);
  return vec3f(f32(a & 0xffffu), f32(b & 0xffffu), f32(c & 0xffffu)) / 65535.0;
}

// Small craters, made up, at one size: in four cells of ten one, a bowl inside its rim
// and the rim's slope falling away outside - as a slope (east, north), and how much of it lies in a
// crater's fresh, brighter wall.
fn craterSlope(p: vec2f, size: f32) -> vec3f {
  let cell = floor(p / size);
  var slope = vec3f(0.0);
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let id = cell + vec2f(f32(i), f32(j));
      let h = reliefHash(id, size);
      if (h.z > 0.4) { continue; }
      let radius = size * (0.12 + 0.3 * h.z / 0.4);
      let away = p - (id + h.xy) * size;
      let d = length(away) / radius;
      if (d > 1.6 || d < 1e-4) { continue; }
      // Depth from a fortieth of its width (worn) to a tenth (fresh); the bowl's wall rising
      // outward, the rim falling away out to 1.6 radii.
      let depth = 0.05 + 0.15 * fract(h.z * 37.0);
      let rise = select(-0.6 * depth * (1.0 - (d - 1.0) / 0.6), 2.0 * depth * d, d < 1.0);
      slope += vec3f(normalize(away) * rise, select(0.0, smoothstep(0.6, 1.0, d), d < 1.0));
    }
  }
  return slope;
}

// The made-up detail finer than the map: craters at four sizes (220 m down to 7 m), each fading in
// as a pixel comes to span less than a fifth of it.
fn reliefDetail(metres: vec2f, footprint: f32) -> vec3f {
  var slope = vec3f(0.0);
  var size = 220.0;
  for (var k = 0; k < 4; k++) {
    let weight = 1.0 - smoothstep(size * 0.05, size * 0.2, footprint);
    if (weight > 0.0) { slope += craterSlope(metres, size) * weight; }
    size /= 3.2;
  }
  return slope;
}

// How much of the Sun reaches a point (0 to 1): marching toward it over the relief, the line to the
// Sun (rising with its elevation, and over the Moon's curve) against the ground under it; soft
// with distance, as the Sun's half-degree disc sets behind a ridge.
fn reliefShadow(uv: vec2f, sun: vec3f) -> f32 {
  let flat = length(sun.xy);
  if (sun.z <= 0.0 || flat < 1e-4) { return select(1.0, 0.0, sun.z <= 0.0); }
  let along = sun.xy / flat;
  let rise = sun.z / flat;
  let toUv = 1.0 / reliefMetres(uv);
  let start = reliefHeight(uv, 0.0) + 12.0;
  var lit = 1.0;
  var distance = 250.0;
  for (var k = 0; k < 24; k++) {
    let at = uv + vec2f(along.x * toUv.x, -along.y * toUv.y) * distance;
    let level = clamp(log2(distance / 474.0), 0.0, 6.0);
    let ray = start + distance * rise + distance * distance / (2.0 * RELIEF_MOON_M);
    let penumbra = distance * 0.0047 + 8.0;
    lit = min(lit, smoothstep(-penumbra, penumbra, ray - reliefHeight(at, level)));
    distance *= 1.3;
  }
  return lit;
}

// The region's ground at a point: its normal (world), its albedo's factor, and how much Sun it gets.
fn reliefGround(uv: vec2f, footprint: f32) -> ReliefGround {
  let frame = reliefFrame(uv);
  // Slopes as stored: red and green over 0..1 for -0.5..0.5.
  let mapped = textureSample(detailTexture, modelSampler, uv).rg - vec2f(0.5);
  let metres = uv * reliefMetres(uv);
  let detail = reliefDetail(vec2f(metres.x, -metres.y), footprint);
  let slope = mapped + detail.xy;
  let local = normalize(frame[2] - frame[0] * slope.x - frame[1] * slope.y);
  // The Sun in the region's frame there (the model's axes are the Moon's, scaled alike).
  let world3 = mat3x3f(uni.world[0].xyz, uni.world[1].xyz, uni.world[2].xyz);
  let toSunModel = normalize(transpose(world3) * uni.toLight.xyz);
  let sun = vec3f(dot(toSunModel, frame[0]), dot(toSunModel, frame[1]), dot(toSunModel, frame[2]));
  var ground: ReliefGround;
  ground.normal = normalize(world3 * local);
  ground.albedo = 1.0 + 0.35 * min(detail.z, 1.0);
  ground.lit = reliefShadow(uv, sun);
  return ground;
}
`
