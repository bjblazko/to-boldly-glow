// A model's relief from a height map laid as its colour is (the detail texture; the Saturn V's:
// the data pipeline's saturnVRelief): the normal tilted by the heights' slope, the surface's own
// directions found from how its place and its texture coordinates change across the pixel - no
// tangents needed in the model. Fades with distance as the map's mipmaps even it out. Part of the
// model shader (modelShader.ts); `uni.look.w` how strongly (0: none).

export const BUMP_WGSL = /* wgsl */ `
fn bumpNormal(normal: vec3f, position: vec3f, uv: vec2f) -> vec3f {
  let texel = 1.0 / vec2f(textureDimensions(detailTexture));
  let here = textureSample(detailTexture, modelSampler, uv).r;
  let along = textureSample(detailTexture, modelSampler, uv + vec2f(texel.x, 0.0)).r;
  let down = textureSample(detailTexture, modelSampler, uv + vec2f(0.0, texel.y)).r;
  let dp1 = dpdx(position);
  let dp2 = dpdy(position);
  let duv1 = dpdx(uv);
  let duv2 = dpdy(uv);
  let dp2perp = cross(dp2, normal);
  let dp1perp = cross(normal, dp1);
  let tangent = dp2perp * duv1.x + dp1perp * duv2.x;
  let bitangent = dp2perp * duv1.y + dp1perp * duv2.y;
  let scale = inverseSqrt(max(max(dot(tangent, tangent), dot(bitangent, bitangent)), 1e-30));
  let slope = vec2f(along - here, down - here) * uni.look.w;
  return normalize(normal - tangent * scale * slope.x - bitangent * scale * slope.y);
}
`
