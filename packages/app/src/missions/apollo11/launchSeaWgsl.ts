// The sea round pad 39A as water, not as a picture of it (launchWorldShader.ts's ground): the
// satellite pictures blur into smears at the tour's slant and height, so where they show open water
// it is drawn - its own colour under the light, the sky mirrored in it more the flatter it is seen
// (Fresnel), and the Sun's glitter on its waves: a Beckmann spread of wave slopes (Cox and Munk's,
// for the day's light wind), rougher and smoother in patches as the gusts go (the cat's paws seen
// from the air), sharp at any distance since it is light, not a picture. Needs the world shader's
// upAt, extinction, toSunDepth, noise, fbmOf, drifted and uni.
export const launchSeaWgsl = /* wgsl */ `
// How much of a picture's colour is open water: darker than dark, and bluer than it is red.
fn waterShare(colour: vec3f, dark: f32) -> f32 {
  let bright = dot(colour, vec3f(0.3333));
  return (1.0 - smoothstep(dark, dark * 1.8, bright)) * smoothstep(-0.003, 0.008, colour.b - colour.r);
}

// The slopes' spread (Cox and Munk: 0.003 + 0.00512 per m/s of wind, some 3.3 m/s that morning),
// rougher in the gusts' patches, glassy in the lee of the land.
fn seaRoughness(p: vec3f) -> f32 {
  // Patches drawn out along the wind (from the south): long, narrow, some hundreds of metres across.
  let q = drifted(p, 3.0) / vec2f(700.0, 2400.0);
  let gusts = fbmOf(q + vec2f(2.7, 5.1), 4);
  return 0.014 + 0.012 * smoothstep(0.3, 0.7, gusts);
}

// The sea's light toward the eye: its body lit through the surface, the sky and the Sun mirrored.
fn sea(p: vec3f, ray: vec3f, body: vec3f, shadow: f32) -> vec3f {
  let up = upAt(p);
  let sun = uni.sun.xyz;
  let view = -ray;
  let cosView = max(dot(up, view), 0.02);
  let cosSun = max(dot(up, sun), 0.0);
  let fresnel = 0.02 + 0.98 * pow(1.0 - cosView, 5.0);
  let sunLight = extinction(toSunDepth(0.0, cosSun)) * uni.sun.w * shadow;
  // The sky mirrored: paler and brighter toward the horizon.
  let skyMirrored = mix(vec3f(0.16, 0.25, 0.38), vec3f(0.42, 0.5, 0.58), pow(1.0 - cosView, 3.0)) * uni.sun.w;
  // The glitter: the share of wave facets tilted to mirror the Sun to the eye.
  let half = normalize(view + sun);
  let cosHalf = max(dot(up, half), 0.05);
  let s2 = seaRoughness(p);
  let tan2 = (1.0 - cosHalf * cosHalf) / (cosHalf * cosHalf);
  let facets = exp(-tan2 / s2) / (3.14159265 * s2 * pow(cosHalf, 4.0));
  let glitterFresnel = 0.02 + 0.98 * pow(1.0 - max(dot(view, half), 0.0), 5.0);
  let glitter = sunLight * glitterFresnel * facets / (4.0 * cosView) * step(0.0, sun.z);
  // The water's body is the pictures' colour (the shallows' green-blue, the open sea's dark blue).
  return body * (1.0 - fresnel) + skyMirrored * fresnel + min(glitter, vec3f(40.0));
}
`
