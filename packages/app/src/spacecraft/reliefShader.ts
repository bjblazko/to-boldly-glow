// The Moon's region seen from lunar orbit (the Apollo 11 tour's moonRegion): its ground shaded from
// the relief map (the data pipeline's moonRelief: LOLA's slopes and heights every ~474 m) instead of
// the mesh's few-kilometre normals, shadowed where the ground toward the Sun stands higher than the
// line to it (a low Sun's long shadows), and finer than the map with made-up craters and grain that
// fade in as the camera comes near; and lunar ground of its own inside the region handing over to it.
// Part of the model shader (modelShader.ts); the region's frame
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
  let over = (textureSampleLevel(reliefMap, modelSampler, uv, level).b * 255.0 - 128.0) * 2.0;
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

// Small craters, made up, at one size: in a share of the cells (\`share\`) one, a bowl inside its rim
// and the rim's slope falling away outside - as a slope (east, north), and how much of it lies in a
// crater's fresh, brighter wall. Most worn down, as on the maria (Tranquility Base's terrain model
// shows them so): shallow, a few fresh and deep.
fn craterSlope(p: vec2f, size: f32, share: f32) -> vec3f {
  let cell = floor(p / size);
  var slope = vec3f(0.0);
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let id = cell + vec2f(f32(i), f32(j));
      let h = reliefHash(id, size);
      if (h.z > share) { continue; }
      let radius = size * (0.12 + 0.3 * h.z / share);
      let away = p - (id + h.xy) * size;
      let d = length(away) / radius;
      if (d > 1.6 || d < 1e-4) { continue; }
      // Depth from a hundredth of its width (worn) to a tenth (fresh), most near the worn end; the
      // bowl's wall rising outward, the rim falling away out to 1.6 radii.
      let fresh = fract(h.z * 37.0);
      let depth = 0.02 + 0.18 * fresh * fresh * fresh;
      let rise = select(-0.6 * depth * (1.0 - (d - 1.0) / 0.6), 2.0 * depth * d, d < 1.0);
      slope += vec3f(normalize(away) * rise, select(0.0, smoothstep(0.6, 1.0, d), d < 1.0));
    }
  }
  return slope;
}

// The made-up detail finer than the map: craters at five sizes (220 m down to 2 m; one cell in eight
// of the largest holds one, every second of the smallest), each fading in
// as a pixel comes to span less than a fifth of it.
fn reliefDetail(metres: vec2f, footprint: f32) -> vec3f {
  var slope = vec3f(0.0);
  var size = 220.0;
  for (var k = 0; k < 5; k++) {
    let weight = 1.0 - smoothstep(size * 0.05, size * 0.2, footprint);
    // Fewer the larger (their number grows as the inverse square of their size).
    let share = 0.12 + 0.1 * f32(k);
    if (weight > 0.0) { slope += craterSlope(metres, size, share) * weight; }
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

// Where a point of a model laid in the Moon's axes from a place near the region (\`local\`, m)
// lies on the region's maps: its direction from the Moon's centre (\`moonCentre\`, from that place).
fn regionUv(local: vec3f, moonCentre: vec3f) -> vec2f {
  let d = normalize(local - moonCentre);
  let latitude = asin(clamp(d.z, -1.0, 1.0)) / RELIEF_DEG;
  let longitude = atan2(d.y, d.x) / RELIEF_DEG;
  return vec2f((longitude - uni.relief.x) / (uni.relief.y - uni.relief.x), (uni.relief.w - latitude) / (uni.relief.w - uni.relief.z));
}

// The region's ground at a point: its normal (world), its albedo's factor, and how much Sun it gets.
// \`dx\`, \`dy\`: how its uv changes across the pixel (taken where every pixel takes them, so this may
// run for some pixels only).
fn reliefGround(uv: vec2f, footprint: f32, dx: vec2f, dy: vec2f) -> ReliefGround {
  let frame = reliefFrame(uv);
  // Slopes as stored: red and green over 0..1 for -0.5..0.5.
  let mapped = textureSampleGrad(reliefMap, modelSampler, uv, dx, dy).rg - vec2f(0.5);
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
// Lunar ground with a finer map of its own (Tranquility Base's terrain) inside the Moon's region:
// its photo's brightness brought, a few hundred metres at a time, to the region's colour there (the
// two pictures were taken under different light), and across the ring round it its look handed over
// to the region's as the cap round it draws it - normals, colour and the Sun's shadows - so the two
// meet without a seam.
struct BlendedGround {
  normal: vec3f,
  albedo: vec3f,
  lit: f32,
}

fn blendedGround(in: VertexOutput, photo: vec3f, footprint: f32, frontFacing: bool) -> BlendedGround {
  let uv = regionUv(in.local, uni.blendCentre.xyz);
  let dx = dpdx(uv);
  let dy = dpdy(uv);
  let region = textureSampleGrad(regionColour, modelSampler, uv, dx, dy).rgb;
  // Both pictures averaged over some 500 m (the photo's 2 m texels eight mip levels up).
  let photoMean = textureSampleLevel(modelTexture, modelSampler, in.uv, 8.0).rgb;
  let regionMean = textureSampleLevel(regionColour, modelSampler, uv, 0.0).rgb;
  // The regolith tile's mean lightness (its last mip level): its mottling darkens on average.
  let tileMean = (0.5 + 0.9 * textureSampleLevel(detailTexture, modelSampler, vec2f(0.5), 12.0).g) * 0.72;
  var near = regolith(in.local, in.localNormal);
  if (!frontFacing) { near = vec4f(-near.xyz, near.w); }
  var ground: BlendedGround;
  ground.normal = near.xyz;
  ground.albedo = photo * regionMean / max(photoMean, vec3f(0.02)) * near.w / tileMean;
  ground.lit = 1.0;
  let w = smoothstep(uni.blendCentre.w, uni.blendMiddle.w, distance(in.local, uni.blendMiddle.xyz));
  if (w > 0.0) {
    let far = reliefGround(uv, footprint, dx, dy);
    ground.normal = normalize(mix(near.xyz, far.normal, w));
    ground.albedo = mix(ground.albedo, region * far.albedo, w);
    ground.lit = mix(1.0, far.lit, w);
  }
  return ground;
}
`
