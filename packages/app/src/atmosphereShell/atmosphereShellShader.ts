// Uniform layout (must match the Float32Array packing in atmosphereShell.ts exactly):
//   [0..16)  worldViewProjection : mat4x4f
//   [16..32) world               : mat4x4f
//   [32..36) color               : vec4f (rgb = shell tint, from the body's own atmosphereColor;
//                                 a = base opacity scale, from atmosphereIntensity)
//   [36..40) lightDirection      : vec4f (xyz used, w unused)
//   [40..44) cameraPosition      : vec4f (xyz used, w unused; world-space, for the Fresnel term)
//   [44..48) profile             : vec4f (x = rim exponent, y = light on the night side,
//                                 z = 1 to fade the shell out on the night side,
//                                 w = strength of forward scattering when backlit)
//   [48..52) sunset              : vec4f (rgb = the shell's color along the terminator, a = strength)
//   [52..56) near                : vec4f (x = the planet's radius, y = the air's scale height, both
//                                 world units; z = how much the close look takes over; w = the
//                                 air's optical depth straight up) - see atmosphereShell.ts
export const ATMOSPHERE_SHELL_UNIFORM_FLOAT_COUNT = 56

// A second, slightly-larger instance of the same shared sphere mesh every body already uses,
// alpha-blended over the opaque planet beneath it. No texture sampling at all - purely procedural
// shading, tinted by the body's own atmosphereColor (the same field driving the rim-glow term in
// the lit body shader) so the shell reads as a thicker extension of the same atmospheric effect.
// Alpha is driven by a Fresnel term: thin looking straight down through the shell, thicker toward
// the limb, where a grazing view ray passes through more of it - and beyond the planet's own edge,
// a glowing halo. A gas giant's deep atmosphere still shows faintly on its night side; a thin one
// like Earth's lights up only where the Sun shines on it, turning sunset-colored at the terminator.
// Seen against the Sun, the air scatters its light forward: a backlit planet wears a bright ring,
// reddened by the long path through the atmosphere and nearly white right next to the Sun - the
// ring the Apollo astronauts saw around Earth eclipsing the Sun.
export const atmosphereShellShaderCode = /* wgsl */ `
struct Uniforms {
  worldViewProjection: mat4x4f,
  world: mat4x4f,
  color: vec4f,
  lightDirection: vec4f,
  cameraPosition: vec4f,
  profile: vec4f,
  sunset: vec4f,
  near: vec4f,
};

struct VertexInput {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
};

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) worldPosition: vec3f,
};

@group(0) @binding(0) var<uniform> uni: Uniforms;

@vertex
fn vs(vert: VertexInput) -> VertexOutput {
  var out: VertexOutput;
  out.position = uni.worldViewProjection * vec4f(vert.position, 1.0);
  out.normal = (uni.world * vec4f(vert.normal, 0.0)).xyz;
  out.worldPosition = (uni.world * vec4f(vert.position, 1.0)).xyz;
  return out;
}

// From close by: the air the line of sight through this point crosses (atmosphereShell.ts) - past
// the limb, by how high its lowest point passes over the ground; over the ground, by how slanted it
// meets it. Its colour lit as the air is where it is densest: at that lowest point, or the ground.
fn nearAir(worldPosition: vec3f) -> vec4f {
  let centre = uni.world[3].xyz;
  let radius = uni.near.x;
  let height = uni.near.y;
  let ray = normalize(worldPosition - uni.cameraPosition.xyz);
  let fromCentre = uni.cameraPosition.xyz - centre;
  let along = -dot(fromCentre, ray);
  let lowest = fromCentre + ray * max(along, 0.0);
  let lowestR = length(lowest);
  let reach = along * along - (dot(fromCentre, fromCentre) - radius * radius);
  var depth = 0.0;
  var lit = normalize(lowest);
  if (reach > 0.0 && along > 0.0) {
    let ground = fromCentre + ray * (along - sqrt(reach));
    lit = normalize(ground);
    // Over the ground only the haze in front of it veils it: half the air's depth, along a path
    // no longer than at the horizon itself.
    depth = 0.5 * uni.near.w * min(1.0 / max(dot(-ray, lit), 1e-3), 30.0);
  } else {
    depth = uni.near.w * sqrt(6.2831853 * radius / height) * exp(-(lowestR - radius) / height);
  }
  let incidence = dot(lit, -uni.lightDirection.xyz);
  let daylight = smoothstep(-0.15, 0.1, incidence);
  let sunset = smoothstep(-0.15, 0.0, incidence) * (1.0 - smoothstep(0.0, 0.25, incidence)) * uni.sunset.a;
  let tint = mix(uni.color.rgb, uni.sunset.rgb, sunset);
  let alpha = (1.0 - exp(-depth)) * daylight;
  return vec4f(tint * max(max(incidence, 0.0), sunset) * 1.3, alpha);
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let normal = normalize(in.normal);
  let toLight = -uni.lightDirection.xyz;
  let toCamera = normalize(uni.cameraPosition.xyz - in.worldPosition);
  let incidence = dot(normal, toLight);
  let nightLight = uni.profile.y;
  let diffuse = max(incidence, 0.0) * (1.0 - nightLight) + nightLight;
  let rimFactor = pow(1.0 - max(dot(normal, toCamera), 0.0), uni.profile.x);
  let daylight = mix(1.0, smoothstep(-0.2, 0.15, incidence), uni.profile.z);
  let sunset = smoothstep(-0.2, 0.0, incidence) * (1.0 - smoothstep(0.0, 0.3, incidence)) * uni.sunset.a;
  let tint = mix(uni.color.rgb, uni.sunset.rgb, sunset);
  let litAlpha = rimFactor * uni.color.a * daylight;

  let towardSun = max(dot(-toCamera, toLight), 0.0);
  let backlit = pow(towardSun, 6.0) * uni.profile.w * smoothstep(-0.25, 0.05, incidence);
  let reddened = mix(uni.color.rgb, uni.sunset.rgb, step(0.001, uni.sunset.a));
  let forwardColor = mix(reddened, vec3f(1.0, 0.92, 0.75), pow(towardSun, 400.0)) * 6.0;
  let glowAlpha = rimFactor * min(backlit, 1.0);

  let alpha = max(litAlpha, glowAlpha);
  let color = (tint * max(diffuse, sunset) * litAlpha + forwardColor * glowAlpha) / max(alpha, 1e-4);
  if (uni.near.z <= 0.0) { return vec4f(color, alpha); }
  let near = nearAir(in.worldPosition);
  let glowNear = vec4f(forwardColor, glowAlpha * near.a);
  let closeAlpha = max(near.a, glowNear.a);
  let closeColor = (near.rgb * near.a + glowNear.rgb * glowNear.a) / max(closeAlpha, 1e-4);
  return mix(vec4f(color, alpha), vec4f(closeColor, closeAlpha), uni.near.z);
}
`
