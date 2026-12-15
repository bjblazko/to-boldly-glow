// A model's used look along its hard edges (docs/superpowers/specs/2026-12-15-used-look-design.md;
// the data pipeline's wornEdges.ts writes them): within a few millimetres of an outer edge the
// surface turns over it - a rounded edge that catches the light, with no geometry added - and its
// paint is rubbed lighter in patches; along a fold dirt gathers. Each vertex carries its distances
// to its triangle's three edges (metres) and their kinds (0 none, 1 outer, 2 a fold: code
// k0 + 3 k1 + 9 k2; 0 for a model without edges, which is drawn as before). The way away from an
// edge over the surface comes from how the distance changes across the pixel. A model seen from
// metres off has its distances written in larger units (the pipeline's scale): its edges round
// off as much wider, and the slope's length (one over the scale) puts the pixel in those units.
// Part of the model shader (modelShader.ts).

export const WORN_EDGE_WGSL = /* wgsl */ `
// How far round an outer edge the surface turns over, how far its paint is rubbed, how far dirt
// gathers along a fold (metres).
const ROUNDING = 0.004;
const RUBBED = 0.009;
const DIRT = 0.02;

fn edgeKind(code: f32, i: u32) -> u32 {
  let c = u32(round(code));
  return (c / select(select(9u, 3u, i == 1u), 1u, i == 0u)) % 3u;
}

// A value's slope over the surface (world space), from how it and the place change across the
// pixel (dx, dy): the surface gradient.
fn surfaceSlope(dx: f32, dy: f32, dpx: vec3f, dpy: vec3f, normal: vec3f) -> vec3f {
  let r1 = cross(dpy, normal);
  let r2 = cross(normal, dpx);
  let det = dot(dpx, r1);
  if (abs(det) < 1e-20) { return vec3f(0.0); }
  return (dx * r1 + dy * r2) / det;
}

struct Worn {
  normal: vec3f,
  albedo: vec3f,
}

// slopes: the three distances' slopes (surfaceSlope, worked out where every pixel runs alike).
fn wornEdges(edge: vec4f, normal: vec3f, albedo: vec3f, local: vec3f, footprint: f32, slopes: mat3x3f) -> Worn {
  var worn = Worn(normal, albedo);
  if (edge.w < 0.5) { return worn; }
  // The patches as much larger as the edges (one over the scale: the longest slope).
  let unit = max(length(slopes[0]), max(length(slopes[1]), length(slopes[2])));
  let grain = noise3(local * 90.0 * unit) * 0.6 + noise3(local * 23.0 * unit) * 0.4;
  for (var i = 0u; i < 3u; i++) {
    let kind = edgeKind(edge.w, i);
    let d = edge[i];
    let slope = slopes[i];
    if (kind == 1u && dot(slope, slope) > 0.0) {
      let away = normalize(slope);
      // Finer than a pixel from afar the rounding would flicker: left out there.
      let near = 1.0 - smoothstep(ROUNDING * 0.5, ROUNDING * 2.0, footprint * length(slope));
      let turn = (1.0 - smoothstep(0.0, ROUNDING, d)) * 0.785 * near;
      worn.normal = normalize(worn.normal * cos(turn) - away * sin(turn));
      let rubbed = (1.0 - smoothstep(RUBBED * 0.3, RUBBED, d)) * smoothstep(0.4, 0.7, grain);
      worn.albedo = mix(worn.albedo, max(worn.albedo * 1.3, vec3f(0.2)), rubbed * 0.3);
    } else if (kind == 2u) {
      let dirt = (1.0 - smoothstep(0.0, DIRT, d)) * (0.55 + 0.45 * grain);
      worn.albedo *= 1.0 - 0.5 * dirt;
    }
  }
  return worn;
}

// The used look at a pixel: the slopes first, while every pixel runs alike (derivatives).
fn wornAt(edge: vec4f, position: vec3f, normal: vec3f, albedo: vec3f, local: vec3f, footprint: f32) -> Worn {
  let dpx = dpdx(position);
  let dpy = dpdy(position);
  let ex = dpdx(edge.xyz);
  let ey = dpdy(edge.xyz);
  let slopes = mat3x3f(surfaceSlope(ex.x, ey.x, dpx, dpy, normal), surfaceSlope(ex.y, ey.y, dpx, dpy, normal), surfaceSlope(ex.z, ey.z, dpx, dpy, normal));
  return wornEdges(edge, normal, albedo, local, footprint, slopes);
}
`
