// Uniform layout (must match launchWorld.ts's packing):
//   [0..16)   inverseRotationViewProjection : mat4x4f (clip space back to a view ray, no translation)
//   [16..28)  toLocal  : three vec4f rows - the scene's axes to the pad's east, north, up
//   [28..32)  eye      : the camera, m east, north and up of the rocket's place at sea level; w: the
//                        ground's radius of curvature there (m)
//   [32..36)  sun      : toward the Sun in the pad's axes; w: the sunlight's strength
//   [36..40)  boxes    : the mount in the aerial pictures (m east, north of their middle); their sides
//   [40..44)  coast    : west, south, east, north (degrees)
//   [44..48)  ocean    : the same
//   [48..60)  padAxes  : the pad's east, north and up in Earth's own frame (three vec4f)
//   [60..64)  misc     : x the mission time (s; the clouds drift), y how much of the sky is drawn
export const LAUNCH_WORLD_FLOATS = 64

// The world round pad 39A while the Saturn V climbs from it: for every pixel's view ray, the ground
// it meets on the curved Earth (four nested pictures, the finest on top), the air between - single
// scattering of sunlight by molecules and the summer's haze, marched along the ray - and the day's
// clouds: a few fair-weather cumulus at 2,400 ft, altocumulus at 15,000 ft, a thin veil of cirrus.
// Drawn over everything behind it, the rocket and the pad in front (the craft pass); its sky thins
// with height, so the stars come out on the way up. Everything is a function of where the camera is
// and of the mission time.
export const launchWorldShaderCode = /* wgsl */ `
struct Uniforms {
  inverseRotationViewProjection: mat4x4f,
  toEast: vec4f,
  toNorth: vec4f,
  toUp: vec4f,
  eye: vec4f,
  sun: vec4f,
  boxes: vec4f,
  coast: vec4f,
  ocean: vec4f,
  padEast: vec4f,
  padNorth: vec4f,
  padUp: vec4f,
  misc: vec4f,
};

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) ray: vec3f,
};

const PI: f32 = 3.14159265;
const ATMOSPHERE: f32 = 100000.0;
const RAYLEIGH: vec3f = vec3f(5.8e-6, 13.5e-6, 33.1e-6);
const RAYLEIGH_HEIGHT: f32 = 8000.0;
// Florida's summer haze: some 35 km of visibility at the ground.
const MIE: f32 = 7.0e-5;
const MIE_HEIGHT: f32 = 1300.0;
const MIE_G: f32 = 0.78;
const STEPS: i32 = 24;
const SUN_COS: f32 = 0.999989;

@group(0) @binding(0) var<uniform> uni: Uniforms;
@group(0) @binding(1) var padMap: texture_2d<f32>;
@group(0) @binding(2) var capeMap: texture_2d<f32>;
@group(0) @binding(3) var coastMap: texture_2d<f32>;
@group(0) @binding(4) var oceanMap: texture_2d<f32>;
@group(0) @binding(5) var mapSampler: sampler;

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
  var positions = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  let clip = vec4f(positions[vertexIndex], 0.5, 1.0);
  let point = uni.inverseRotationViewProjection * clip;
  var out: VertexOutput;
  out.position = vec4f(positions[vertexIndex], 0.0, 1.0);
  out.ray = point.xyz / point.w;
  return out;
}

// --- Geometry: a sphere of radius R whose top is the pad at sea level, centre (0, 0, -R). ---

// Where a ray from the eye meets the sphere of radius R + height: near and far distances, or a
// negative far one where it misses. Written so a camera metres over the ground keeps its precision.
fn shell(eye: vec3f, ray: vec3f, height: f32) -> vec2f {
  let r = uni.eye.w;
  let o = vec3f(eye.xy, eye.z + r);
  let b = dot(o, ray);
  // |o|^2 - (R + h)^2 without cancelling R^2.
  let c = dot(eye.xy, eye.xy) + (eye.z - height) * (eye.z + height + 2.0 * r);
  let d = b * b - c;
  if (d < 0.0) { return vec2f(-1.0, -1.0); }
  let s = sqrt(d);
  // The root of the larger size first, the other from their product.
  let q = select(-b + s, -b - s, b > 0.0);
  let other = c / q;
  return vec2f(min(q, other), max(q, other));
}

fn heightAt(p: vec3f) -> f32 {
  let r = uni.eye.w;
  let o = vec3f(p.xy, p.z + r);
  let along = dot(p.xy, p.xy) + p.z * (p.z + 2.0 * r);
  return along / (length(o) + r);
}

fn upAt(p: vec3f) -> vec3f {
  return normalize(vec3f(p.xy, p.z + uni.eye.w));
}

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

fn albedo(p: vec3f) -> vec3f {
  let ll = lonLat(p);
  let oceanUv = degreeUv(ll, uni.ocean);
  let coastUv = degreeUv(ll, uni.coast);
  let capeUv = metreUv(p, uni.boxes.w);
  let padUv = metreUv(p, uni.boxes.z);
  // Every picture sampled (uniform control flow), then laid finest on top.
  let oceanColour = textureSample(oceanMap, mapSampler, oceanUv).rgb;
  let coastColour = textureSample(coastMap, mapSampler, coastUv).rgb;
  let capeColour = textureSample(capeMap, mapSampler, capeUv).rgb;
  let padColour = textureSample(padMap, mapSampler, padUv).rgb;
  // Beyond the satellite's picture: the open Atlantic's blue.
  var colour = mix(vec3f(0.012, 0.03, 0.06), oceanColour, fade(oceanUv, 0.02));
  colour = mix(colour, coastColour, fade(coastUv, 0.04));
  colour = mix(colour, capeColour, fade(capeUv, 0.04));
  return mix(colour, padColour, fade(padUv, 0.05));
}

// --- The air ---

fn densities(height: f32) -> vec2f {
  let h = max(height, 0.0);
  return vec2f(exp(-h / RAYLEIGH_HEIGHT), exp(-h / MIE_HEIGHT));
}

// Air mass toward the Sun from a height, through each layer (m): plane-parallel, the curvature's
// help near the horizon from Kasten and Young's fit.
fn toSunDepth(height: f32, cosZenith: f32) -> vec2f {
  let zenith = degrees(acos(clamp(cosZenith, -1.0, 1.0)));
  let mass = 1.0 / (max(cosZenith, 0.0) + 0.50572 * pow(max(96.07995 - zenith, 0.5), -1.6364));
  return densities(height) * vec2f(RAYLEIGH_HEIGHT, MIE_HEIGHT) * mass;
}

fn extinction(depth: vec2f) -> vec3f {
  return exp(-(RAYLEIGH * depth.x + vec3f(MIE * 1.1 * depth.y)));
}

fn rayleighPhase(mu: f32) -> f32 {
  return 3.0 / (16.0 * PI) * (1.0 + mu * mu);
}

fn miePhase(mu: f32) -> f32 {
  let g2 = MIE_G * MIE_G;
  return 3.0 / (8.0 * PI) * (1.0 - g2) * (1.0 + mu * mu) / ((2.0 + g2) * pow(1.0 + g2 - 2.0 * MIE_G * mu, 1.5));
}

struct Air {
  light: vec3f,
  through: vec3f,
};

// Sunlight scattered toward the eye between two distances along the ray, and what gets through.
fn air(eye: vec3f, ray: vec3f, start: f32, end: f32) -> Air {
  let sun = uni.sun.xyz;
  let mu = dot(ray, sun);
  let phases = vec2f(rayleighPhase(mu), miePhase(mu));
  var depth = vec2f(0.0);
  var light = vec3f(0.0);
  var last = start;
  for (var i = 0; i < STEPS; i++) {
    let u = (f32(i) + 0.5) / f32(STEPS);
    let t = start + (end - start) * u * u;
    let next = start + (end - start) * ((f32(i) + 1.0) / f32(STEPS)) * ((f32(i) + 1.0) / f32(STEPS));
    let dt = next - last;
    last = next;
    let p = eye + ray * t;
    let h = heightAt(p);
    let rho = densities(h);
    let along = depth + rho * dt * 0.5;
    let toSun = toSunDepth(h, dot(upAt(p), sun));
    let scattered = RAYLEIGH * rho.x * phases.x + vec3f(MIE * rho.y * phases.y);
    light += scattered * extinction(along + toSun) * dt;
    depth += rho * dt;
  }
  return Air(light * uni.sun.w * PI, extinction(depth));
}

// --- Clouds ---

fn hash(p: vec2f) -> f32 {
  let q = fract(p * vec2f(0.1031, 0.1030));
  let r = q + dot(q, q.yx + 33.33);
  return fract((r.x + r.y) * r.x);
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x), mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x), u.y);
}

fn fbm(p: vec2f) -> f32 {
  return fbmOf(p, 5);
}

fn fbmOf(p: vec2f, octaves: i32) -> f32 {
  var sum = 0.0;
  var amplitude = 0.5;
  var q = p;
  for (var i = 0; i < octaves; i++) {
    sum += amplitude * noise(q);
    q = q * 2.03 + vec2f(17.1, 9.2);
    amplitude *= 0.5;
  }
  return sum;
}

// The wind (from 175 degrees at 6.4 knots) carries the clouds north.
fn drifted(p: vec3f, speed: f32) -> vec2f {
  return p.xy - vec2f(-0.29, 3.28) * speed * uni.misc.x;
}

// How thick a layer's cloud is over a point (0: none), given its cell size and its cover: where the
// clouds are from a smooth field (whole, rounded clouds round its peaks, not scraps of the finest
// noise), their edges broken up a little by finer noise; the threshold set so about the given amount of the
// sky is covered.
fn cover(p: vec3f, cell: f32, amount: f32, speed: f32) -> f32 {
  let q = drifted(p, speed) / cell;
  let n = noise(q) * 0.62 + fbmOf(q * 2.7 + vec2f(3.1, 7.7), 3) * 0.38;
  let threshold = 0.5 + (0.5 - amount) * 0.72;
  return smoothstep(threshold - 0.05, threshold + 0.11, n);
}

struct Layer {
  base: f32,
  top: f32,
  cell: f32,
  amount: f32,
  opacity: f32,
};

const CUMULUS = Layer(730.0, 1500.0, 1300.0, 0.13, 6.0);
const ALTOCUMULUS = Layer(4570.0, 4900.0, 700.0, 0.22, 2.5);
const CIRRUS = Layer(8500.0, 8800.0, 9000.0, 0.95, 0.07);

// A layer crossed between two distances: its light (lit by the Sun through the air above it, its
// underside darker) and what of the view behind gets through.
fn layerAt(eye: vec3f, ray: vec3f, l: Layer, t: f32, through: f32) -> vec4f {
  let p = eye + ray * t;
  // Round the pad, and beyond the coast's picture (which has the day's clouds in it).
  let nearPad = 1.0 - smoothstep(60000.0, 140000.0, length(p.xy));
  let beyondCoast = 1.0 - fade(degreeUv(lonLat(p), uni.coast), 0.04);
  let far = max(nearPad, beyondCoast) * resolved(l.cell, t);
  let thick = cover(p, l.cell, l.amount, 1.0) * far;
  // Seen nearly edge on a thin layer's cells smear into streaks: it thins out there, the haze has it.
  let edgeOn = smoothstep(0.02, 0.18, abs(ray.z));
  let alpha = (1.0 - exp(-thick * l.opacity * through)) * edgeOn;
  let sunUp = dot(upAt(p), uni.sun.xyz);
  let lit = mix(0.55, 1.0, clamp(dot(ray, uni.sun.xyz) * 0.5 + 0.5, 0.0, 1.0));
  let underside = select(1.0, mix(0.55, 0.9, sunUp), dot(ray, upAt(p)) > 0.0 && l.opacity > 1.0);
  let sunlight = extinction(toSunDepth(l.top, sunUp)) * uni.sun.w * max(sunUp, 0.05);
  // Its own shade: more cloud toward the Sun than here, the side away from it.
  let towardSun = cover(p + vec3f(normalize(uni.sun.xy + vec2f(1.0e-4)) * l.cell * 0.18, 0.0), l.cell, l.amount, 1.0);
  let shaded = 1.0 - 0.45 * clamp(towardSun - thick * 0.6, 0.0, 1.0);
  let colour = sunlight * lit * underside * shaded * vec3f(0.97, 0.97, 1.0) + vec3f(0.10, 0.13, 0.18) * uni.sun.w;
  return vec4f(colour * alpha, alpha);
}

// A layer's cells farther than some 25 of them off are a few pixels wide and would flicker as noise.
fn resolved(cell: f32, t: f32) -> f32 { return 1.0 - smoothstep(cell * 12.0, cell * 30.0, t); }

fn crossing(eye: vec3f, ray: vec3f, l: Layer, limit: f32) -> vec4f {
  let middle = (l.base + l.top) * 0.5;
  let hit = shell(eye, ray, middle);
  if (hit.y < 0.0) { return vec4f(0.0); }
  let t = select(hit.x, hit.y, hit.x < 0.0 || heightAt(eye) < middle);
  if (t < 0.0 || t > limit) { return vec4f(0.0); }
  let slant = 1.0 / max(abs(dot(ray, upAt(eye + ray * t))), 0.08);
  return layerAt(eye, ray, l, t, min(slant, 3.0));
}

// The cumulus's shadow on the ground under a point seen from t away.
fn cloudShadow(p: vec3f, t: f32) -> f32 {
  let sun = uni.sun.xyz;
  let up = max(sun.z, 0.1);
  let q = p + sun * ((CUMULUS.base + CUMULUS.top) * 0.5 / up);
  return 1.0 - 0.6 * cover(q, CUMULUS.cell, CUMULUS.amount, 1.0) * resolved(CUMULUS.cell, t);
}

// --- All of it ---

fn sunDisc(ray: vec3f) -> vec3f {
  let mu = dot(ray, uni.sun.xyz);
  return vec3f(smoothstep(SUN_COS - 0.000004, SUN_COS + 0.000004, mu)) * 60.0;
}

fn ground(eye: vec3f, ray: vec3f, t: f32) -> vec3f {
  let p = eye + ray * t;
  let up = upAt(p);
  let sun = uni.sun.xyz;
  let cosSun = max(dot(up, sun), 0.0);
  let direct = extinction(toSunDepth(0.0, cosSun)) * cosSun * cloudShadow(p, t);
  let sky = vec3f(0.09, 0.12, 0.17) * (0.3 + cosSun);
  // The pictures' colours are the ground's albedo near enough; a little darker under the haze.
  return albedo(p) * (direct + sky) * uni.sun.w;
}

fn over(front: vec4f, back: vec3f) -> vec3f {
  return front.rgb + back * (1.0 - front.a);
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let toLocal = mat3x3f(uni.toEast.xyz, uni.toNorth.xyz, uni.toUp.xyz);
  let ray = normalize(normalize(in.ray) * toLocal);
  let eye = uni.eye.xyz;
  let earth = shell(eye, ray, 0.0);
  let top = shell(eye, ray, ATMOSPHERE);
  let hitsGround = earth.x > 0.0;
  let start = max(top.x, 0.0);
  let end = select(max(top.y, 0.0), earth.x, hitsGround);
  let sky = air(eye, ray, start, end);
  var behind = select(sunDisc(ray), ground(eye, ray, earth.x), hitsGround) * sky.through;
  let limit = select(1.0e9, earth.x, hitsGround);
  // The layers from the farthest to the nearest as the eye sees them (it is under them to begin with).
  let cirrus = crossing(eye, ray, CIRRUS, limit);
  let alto = crossing(eye, ray, ALTOCUMULUS, limit);
  let cumulus = crossing(eye, ray, CUMULUS, limit);
  var colour = behind;
  let below = heightAt(eye) < CUMULUS.base;
  if (below) {
    colour = over(cumulus, over(alto, over(cirrus, colour)));
  } else {
    colour = over(cirrus, over(alto, over(cumulus, colour)));
  }
  colour += sky.light;
  // The sky hides what is behind it as far as it is bright or thick; the ground hides it all.
  let veil = 1.0 - dot(sky.through, vec3f(0.3333));
  let alpha = select(clamp(max(veil, dot(colour, vec3f(0.3333)) * 6.0), 0.0, 1.0), 1.0, hitsGround) * uni.misc.y;
  return vec4f(colour * uni.misc.y, alpha);
}
`
