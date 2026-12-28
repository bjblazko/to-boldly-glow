shader_type spatial;
render_mode unshaded, shadows_disabled;

// The Sun's face: its map seething, white-hot in the middle, dimmer and redder toward the edge
// (bodies/sunShader.ts: limb darkening by colour).
uniform sampler2D map : source_color, filter_linear_mipmap, repeat_enable;
const vec3 LIMB_U = vec3(0.84, 0.93, 0.99);
const vec3 LIMB_V = vec3(-0.23, -0.23, -0.17);

void fragment() {
	// Worked out at every pixel: what the vertices hand over can arrive wrong on the headset.
	vec3 here = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 out_way = normalize(here - MODEL_MATRIX[3].xyz);
	vec3 to_eye = CAMERA_POSITION_WORLD - here;
	// Where on the map, and how fast that runs from pixel to pixel; across the map's seam the
	// longitude is counted from the other side.
	vec3 own = transpose(mat3(normalize(MODEL_MATRIX[0].xyz), normalize(MODEL_MATRIX[1].xyz), normalize(MODEL_MATRIX[2].xyz))) * out_way;
	vec2 uv = vec2(atan(own.y, own.x) / TAU + 0.5, 0.5 - asin(clamp(own.z, -1.0, 1.0)) / PI);
	float other = fract(uv.x + 0.5);
	vec2 dx = dFdx(uv);
	vec2 dy = dFdy(uv);
	if (abs(dx.x) + abs(dy.x) > 0.5) {
		dx.x = dFdx(other);
		dy.x = dFdy(other);
	}
	vec2 slow = vec2(TIME * 0.0011, TIME * 0.0004);
	vec2 pull = textureGrad(map, uv * 3.0 + slow, dx * 3.0, dy * 3.0).rg - 0.5;
	vec3 a = textureGrad(map, uv + pull * 0.012, dx, dy).rgb;
	vec3 b = textureGrad(map, uv * 2.0 - slow - pull * 0.02, dx * 2.0, dy * 2.0).rgb;
	float mu = clamp(dot(normalize(out_way), normalize(to_eye)), 0.0, 1.0);
	vec3 limb = vec3(1.0) - LIMB_U * (1.0 - mu) - LIMB_V * (1.0 - mu * mu);
	vec3 face = (a * 0.8 + b * 0.3) * limb;
	// Exposed as a camera would: the brightest parts burn out to a warm white.
	ALBEDO = vec3(1.0) - exp(-face * vec3(4.2, 3.9, 6.5) - vec3(0.5, 0.35, 0.3) * mu);
}
