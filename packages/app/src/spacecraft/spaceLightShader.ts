// Light on a craft in space: what a sunlit body near by throws back onto it, what its mirrors see,
// and the rim of light a film lays on its edges against the Sun. Part of the model shader
// (modelShader.ts).

export const SPACE_LIGHT_WGSL = /* wgsl */ `
// In space: the light a sunlit Earth or Moon throws back onto the side facing it, wrapping softly.
fn bounceLight(normal: vec3f) -> vec3f {
  if (uni.bounceDirection.w <= 0.0) { return vec3f(0.0); }
  let facing = dot(normal, uni.bounceDirection.xyz) * 0.5 + 0.5;
  return uni.bounceColor.rgb * uni.bounceDirection.w * facing * facing;
}

// What a mirror sees in space: black, and the body near by as a disc of its light.
fn spaceSurroundings(direction: vec3f) -> vec3f {
  let onBody = smoothstep(uni.space.y - 0.01, uni.space.y + 0.01, dot(direction, uni.bounceDirection.xyz));
  return uni.bounceColor.rgb * uni.bounceDirection.w * 2.5 * onBody;
}

// A craft in space shot as a film (the Apollo 11 tour): its edges turned toward the Sun catch the
// light - most with the Sun behind it, as against the light in a film - so its outline stands out.
// None for anything else (ground, cabins, the lessons' models).
fn rimLight(normal: vec3f, toLight: vec3f, toCamera: vec3f) -> f32 {
  if (uni.space.x < 0.5 || uni.space.w > 0.5) { return 0.0; }
  let edge = pow(1.0 - clamp(dot(normal, toCamera), 0.0, 1.0), 3.0);
  let facingSun = smoothstep(-0.15, 0.35, dot(normal, toLight));
  let backlit = smoothstep(-0.1, 0.7, -dot(toCamera, toLight));
  return 1.8 * edge * facingSun * (0.25 + 0.75 * backlit);
}
`
