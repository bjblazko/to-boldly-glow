// The ground round pad 39A as the world shader (launchWorldShader.ts) sees it: its five nested
// pictures - the pad's and the Cape's aerial photographs, the region's (64 km round), the coast's from
// the satellite and the ocean's mosaic - laid on the curved ground, the finest on top, and where it
// is open water. Needs the world shader's uni, upAt, the maps and waterShare (launchSeaWgsl.ts).
export const launchGroundWgsl = /* wgsl */ `
// --- The ground's pictures ---

fn fade(uv: vec2f, edge: f32) -> f32 {
  let inside = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  return clamp(inside / edge, 0.0, 1.0);
}

fn metreUv(p: vec3f, side: f32) -> vec2f {
  let e = p.x + uni.boxes.x;
  let n = p.y + uni.boxes.y;
  return vec2f(e / side + 0.5, 0.5 - n / side);
}

fn degreeUv(lonLat: vec2f, box: vec4f) -> vec2f {
  return vec2f((lonLat.x - box.x) / (box.z - box.x), (box.w - lonLat.y) / (box.w - box.y));
}

// Longitude and latitude (degrees) under a point: the sphere's normal there turned into Earth's frame.
fn lonLat(p: vec3f) -> vec2f {
  let n = upAt(p);
  let fixed = uni.padEast.xyz * n.x + uni.padNorth.xyz * n.y + uni.padUp.xyz * n.z;
  return vec2f(atan2(fixed.y, fixed.x), asin(clamp(fixed.z, -1.0, 1.0))) * (180.0 / PI);
}

// The ground's colour (rgb) and how much of it is open water (a). Where it is water is told by the
// cloud-free mosaic (Blue Marble), and near the pad by the aerial pictures; the coast's picture,
// which has a modern day's clouds and haze in it, gives the land only.
fn albedo(p: vec3f) -> vec4f {
  let ll = lonLat(p);
  let oceanUv = degreeUv(ll, uni.ocean);
  let coastUv = degreeUv(ll, uni.coast);
  let regionUv = metreUv(p, uni.more.x);
  let capeUv = metreUv(p, uni.boxes.w);
  let padUv = metreUv(p, uni.boxes.z);
  // Every picture sampled (uniform control flow), then laid finest on top.
  let oceanColour = textureSample(oceanMap, mapSampler, oceanUv).rgb;
  let coastColour = textureSample(coastMap, mapSampler, coastUv).rgb;
  let regionColour = textureSample(regionMap, mapSampler, regionUv).rgb;
  let capeColour = textureSample(capeMap, mapSampler, capeUv).rgb;
  let padColour = textureSample(padMap, mapSampler, padUv).rgb;
  // Beyond the satellite's picture: the open Atlantic's blue.
  let inOcean = fade(oceanUv, 0.02);
  var colour = mix(vec3f(0.012, 0.03, 0.06), oceanColour, inOcean);
  var water = mix(1.0, waterShare(oceanColour, 0.03), inOcean);
  // The coast's clouds (bright and grey) taken out over land too: the mosaic's land under them.
  let grey = max(max(coastColour.r, coastColour.g), coastColour.b) - min(min(coastColour.r, coastColour.g), coastColour.b);
  let clouded = smoothstep(0.16, 0.35, dot(coastColour, vec3f(0.3333))) * (1.0 - smoothstep(0.06, 0.16, grey));
  colour = mix(colour, mix(coastColour, colour, clouded), fade(coastUv, 0.04) * (1.0 - water));
  // The aerial survey 64 km round: sharp and cloud-free, the satellite's clouds and blur gone.
  let inRegion = fade(regionUv, 0.06);
  colour = mix(colour, regionColour, inRegion);
  water = mix(water, waterShare(regionColour, 0.09), inRegion);
  let inCape = fade(capeUv, 0.04);
  colour = mix(colour, capeColour, inCape);
  water = mix(water, waterShare(capeColour, 0.09), inCape);
  let inPad = fade(padUv, 0.05);
  return vec4f(mix(colour, padColour, inPad), mix(water, waterShare(padColour, 0.09), inPad));
}
`
