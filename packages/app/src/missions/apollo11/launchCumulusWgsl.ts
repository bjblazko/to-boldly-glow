// The day's heaped clouds round pad 39A as volumes (launchWorldShader.ts's world): fair-weather
// cumulus and the altocumulus over them. Each view ray is marched through a layer; the cloud's density
// at each step comes from where the clouds stand (a smooth field over the ground), how high each one
// has grown there (a flat base, a rounded top, higher toward the middle of a cloud) and a billowing 3D
// noise eating into its surface. Lit by the Sun through the cloud toward it (a few steps), by the
// sky's light from above and by the ground's from below. Needs the world shader's shell, heightAt,
// upAt, drifted, extinction, toSunDepth, fade, degreeUv, lonLat and uni; it has the noises the
// world's flat cloud layers use too.
export const launchCumulusWgsl = /* wgsl */ `
struct Heap {
  base: f32,
  top: f32,
  // The field's cell (m): about a cloud's size; the share of the sky covered.
  cell: f32,
  amount: f32,
  // The billows' size (m).
  billow: f32,
  // Most steps along a ray.
  steps: i32,
};

// The launch vehicle report: cumulus 1/10 at 2,400 ft, altocumulus 2/10 at 15,000 ft. Fair-weather
// cumulus wider than they are tall, some 1-2 km across; altocumulus a thin sheet of small heaps.
const CUMULUS = Heap(730.0, 1900.0, 4500.0, 0.14, 380.0, 64);
const ALTOCUMULUS = Heap(4570.0, 4950.0, 1100.0, 0.2, 180.0, 24);
// Extinction inside a cloud (per m): light goes some 150 m into it, its edges thin and soft.
const SIGMA: f32 = 0.0065;
const REACH: f32 = 55000.0;

// After Dave Hoskins, "Hash without Sine" (MIT, shadertoy.com/view/4djSRW).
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

// After Dave Hoskins, "Hash without Sine" (MIT, shadertoy.com/view/4djSRW).
fn hash3(p: vec3f) -> f32 {
  var q = fract(p * vec3f(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

fn noise3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let a = mix(mix(hash3(i), hash3(i + vec3f(1.0, 0.0, 0.0)), u.x), mix(hash3(i + vec3f(0.0, 1.0, 0.0)), hash3(i + vec3f(1.0, 1.0, 0.0)), u.x), u.y);
  let b = mix(mix(hash3(i + vec3f(0.0, 0.0, 1.0)), hash3(i + vec3f(1.0, 0.0, 1.0)), u.x), mix(hash3(i + vec3f(0.0, 1.0, 1.0)), hash3(i + vec3f(1.0, 1.0, 1.0)), u.x), u.y);
  return mix(a, b, u.z);
}

// How far into a cloud a point of the field lies (0 at its edge, 1 deep inside; negative outside).
fn heapCover(p: vec3f, l: Heap) -> f32 {
  let q0 = drifted(p, 1.0) / l.cell;
  // Warped a little: ragged outlines, not round ones.
  let q = q0 + (vec2f(noise(q0 * 1.7 + vec2f(9.1, 2.3)), noise(q0 * 1.7 + vec2f(4.7, 8.8))) - 0.5) * 0.45;
  // A coarser field under it: the clouds gathered in groups, big ones and small ones.
  let groups = noise(q0 * 0.37 + vec2f(1.3, 6.2));
  let n = noise(q) * 0.58 + fbmOf(q * 2.7 + vec2f(3.1, 7.7), 2) * 0.3 + groups * 0.12;
  let threshold = 0.44 + (0.5 - l.amount) * 0.72 - 0.12 * groups;
  return (n - threshold) / 0.16;
}

// The cloud's density at a point (0 to 1), given its cover there; its billows as far as detail (0 to
// 1) has them - none where a pixel is wider than they are (they would only flicker as grain).
fn heapDensity(p: vec3f, l: Heap, c: f32, detail: f32) -> f32 {
  if (c <= 0.0) { return 0.0; }
  let f = (heightAt(p) - l.base) / (l.top - l.base);
  // A dome over a flat base, grown higher toward its middle.
  // Its crown in several heads of their own heights.
  let heads = 0.6 + 0.4 * noise(drifted(p, 1.0) / (l.cell * 0.3) + vec2f(4.4, 1.9));
  let crown = pow(clamp(c / 1.3, 0.0, 1.0), 0.8) * heads;
  // Thinning out toward its sides and crown: soft edges, not a hard skin.
  let shape = clamp(f / 0.05, 0.0, 1.0) * smoothstep(0.0, 0.4, crown - f) * smoothstep(0.0, 0.7, c);
  if (detail <= 0.0 || shape <= 0.0) { return shape; }
  // The billows eat in from the outside, more higher up (the base stays flat).
  let q = vec3f(drifted(p, 1.0), p.z) / l.billow;
  // Sharpened: rounded lumps with clefts between them, the cauliflower of a cumulus's top.
  let b = smoothstep(0.25, 0.75, noise3(q) * 0.62 + noise3(q * 2.4 + vec3f(5.2, 1.3, 7.7)) * 0.38);
  let eaten = (1.0 - b) * (0.45 + 0.4 * clamp(f, 0.0, 1.0)) * detail;
  return clamp((shape - eaten) * (1.0 + 0.8 * detail), 0.0, 1.0);
}

// What of the Sun's light reaches a point in a cloud, through the cloud toward it: the light that
// gets through, and a share scattered on within (brighter than that alone).
fn heapSunlight(p: vec3f, l: Heap, sun: vec3f) -> f32 {
  let step = (l.top - l.base) * 0.15;
  let near = p + sun * step;
  let far = p + sun * step * 4.0;
  let depth = heapDensity(near, l, heapCover(near, l), 0.0) * step * 2.0 + heapDensity(far, l, heapCover(far, l), 0.0) * step * 4.0;
  return exp(-SIGMA * depth) * 0.75 + exp(-SIGMA * 0.15 * depth) * 0.25;
}

// The stretch of a ray inside a layer, the first one ahead (or none: its end before its start).
fn heapSpan(eye: vec3f, ray: vec3f, l: Heap, limit: f32) -> vec2f {
  let top = shell(eye, ray, l.top);
  if (top.y < 0.0) { return vec2f(1.0, 0.0); }
  var start = max(top.x, 0.0);
  var end = top.y;
  let base = shell(eye, ray, l.base);
  if (base.y > 0.0) {
    if (base.x > start) { end = min(end, base.x); } else { start = max(start, base.y); }
  }
  return vec2f(start, min(min(end, limit), REACH));
}

// Where the clouds are drawn: round the pad, and beyond the coast's picture (which has the day's
// clouds in it); thinning out far off, where they would flicker as noise.
fn heapShown(p: vec3f, t: f32) -> f32 {
  let nearPad = 1.0 - smoothstep(60000.0, 140000.0, length(p.xy));
  let beyondCoast = 1.0 - fade(degreeUv(lonLat(p), uni.coast), 0.04);
  return max(nearPad, beyondCoast) * (1.0 - smoothstep(REACH * 0.55, REACH, t));
}

// A layer's light along a ray (premultiplied) and how much of the view behind it hides.
fn heaps(eye: vec3f, ray: vec3f, l: Heap, limit: f32, jitter: f32) -> vec4f {
  let span = heapSpan(eye, ray, l, limit);
  if (span.y <= span.x) { return vec4f(0.0); }
  let shown = heapShown(eye + ray * (span.x + span.y) * 0.5, span.x);
  if (shown <= 0.0) { return vec4f(0.0); }
  let sun = uni.sun.xyz;
  let sunUp = max(dot(upAt(eye + ray * span.x), sun), 0.05);
  let sunColour = extinction(toSunDepth(l.top, sunUp)) * uni.sun.w * sunUp;
  // Forward scattering: brighter looking toward the Sun, a cloud's silver lining.
  let forward = 1.3 + 1.6 * pow(max(dot(ray, sun), 0.0), 8.0);
  var light = vec3f(0.0);
  var through = 1.0;
  // Fine steps inside a cloud's column (a fraction of a billow, longer far off where a pixel is
  // wider), long ones through the clear sky between.
  // The short steps on one grid along the ray, shifted by each pixel's own share of a step (jitter):
  // no slices in step with each other.
  let fine = max(l.billow * 0.33, span.x * 0.004);
  // The billows fade as a pixel grows past them far off.
  let detail = 1.0 - smoothstep(l.billow * 0.35, l.billow * 1.2, span.x * 0.0012);
  let origin = span.x + jitter * fine;
  var t = origin;
  var inColumn = false;
  // How far the ray has been taken in short steps (backing up stops there).
  var done = span.x;
  for (var i = 0; i < l.steps; i++) {
    if (t >= span.y) { break; }
    let coarse = max(fine * 4.0, t * 0.025);
    let p = eye + ray * t;
    if (!inColumn) {
      // In clear sky: on in long steps; back one into a column found, and on in short ones.
      if (heapCover(p, l) <= 0.0) { t += coarse; continue; }
      inColumn = true;
      t = origin + ceil((max(t - coarse, done) - origin) / fine) * fine;
      continue;
    }
    t += fine;
    done = t;
    let c = heapCover(p, l);
    if (c <= 0.0) { inColumn = false; continue; }
    let d = heapDensity(p, l, c, detail) * shown;
    if (d > 0.003) {
      let f = clamp((heightAt(p) - l.base) / (l.top - l.base), 0.0, 1.0);
      // The sky's light from above: little under a cloud's flat base, which shows grey.
      let sky = vec3f(0.07, 0.095, 0.14) * uni.sun.w * (0.15 + 0.85 * f * f);
      let bounce = vec3f(0.02, 0.024, 0.02) * uni.sun.w * (1.0 - f);
      let lit = sunColour * heapSunlight(p, l, sun) * forward + sky + bounce;
      let s = exp(-d * SIGMA * fine);
      light += through * lit * (1.0 - s);
      through *= s;
      if (through < 0.02) { break; }
    }
  }
  return vec4f(light, 1.0 - through);
}

// The cumulus's shadow on the ground under a point seen from t away.
fn cloudShadow(p: vec3f, t: f32) -> f32 {
  let sun = uni.sun.xyz;
  let up = max(sun.z, 0.1);
  let q = p + sun * ((CUMULUS.base + CUMULUS.top) * 0.5 / up);
  let c = clamp(heapCover(q, CUMULUS) * 2.0, 0.0, 1.0) * (1.0 - smoothstep(REACH * 0.55, REACH, t));
  return 1.0 - 0.7 * c;
}
`
