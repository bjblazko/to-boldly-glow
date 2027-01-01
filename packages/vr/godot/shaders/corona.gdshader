shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// The Sun's corona (../../src/exportCorona.ts), always turned to one's eyes. Next to the bright disc it
// is all but drowned; when a planet covers the Sun it shows in full, and the red flames at the limb.
uniform sampler2D picture : filter_linear_mipmap;
uniform float strength = 0.45;
uniform float flames = 0.0;

void vertex() {
	vec3 middle = MODEL_MATRIX[3].xyz;
	vec3 z = normalize(CAMERA_POSITION_WORLD - middle);
	vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
	vec3 y = cross(z, x);
	float size = length(MODEL_MATRIX[0].xyz);
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(middle + (x * VERTEX.x + y * VERTEX.y) * size, 1.0);
}

void fragment() {
	vec2 seen = texture(picture, UV).rg;
	seen *= seen * 2.0;
	ALBEDO = vec3(1.0, 0.95, 0.88) * seen.x * strength + vec3(1.0, 0.2, 0.36) * seen.y * flames;
}
