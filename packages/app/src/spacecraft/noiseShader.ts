// Value noise for the model shader's made-up detail (modelShader.ts and its parts), and the wear
// it paints on a craft.

export const NOISE_WGSL = /* wgsl */ `
fn hash3(p: vec3f) -> f32 {
  return fract(sin(dot(p, vec3f(127.1, 311.7, 74.7))) * 43758.5453);
}

// Smooth value noise in 3D (0 to 1).
fn noise3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let bottom = mix(mix(hash3(i), hash3(i + vec3f(1.0, 0.0, 0.0)), u.x), mix(hash3(i + vec3f(0.0, 1.0, 0.0)), hash3(i + vec3f(1.0, 1.0, 0.0)), u.x), u.y);
  let top = mix(mix(hash3(i + vec3f(0.0, 0.0, 1.0)), hash3(i + vec3f(1.0, 0.0, 1.0)), u.x), mix(hash3(i + vec3f(0.0, 1.0, 1.0)), hash3(i + vec3f(1.0, 1.0, 1.0)), u.x), u.y);
  return mix(bottom, top, u.z);
}

// How much wear darkens a point (where it was made, metres): uneven paint at two sizes, and soft
// streaks that run down (noise stretched along the height), a hand wide.
fn wearAt(rest: vec3f) -> f32 {
  let mottle = noise3(rest * 1.4) * 0.6 + noise3(rest * 6.0) * 0.4;
  let streaks = noise3(vec3f(rest.x * 5.0, rest.y * 0.35, rest.z * 5.0));
  return mottle * 0.14 + smoothstep(0.55, 0.95, streaks) * 0.1;
}
`
