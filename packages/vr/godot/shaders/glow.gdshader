shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// A light's glow, always turned to one's eyes.
uniform vec3 color : source_color = vec3(1.0, 0.8, 0.5);
uniform float strength = 1.0;
uniform float tight = 5.0;

void vertex() {
	vec3 middle = MODEL_MATRIX[3].xyz;
	vec3 z = normalize(CAMERA_POSITION_WORLD - middle);
	vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
	vec3 y = cross(z, x);
	float size = length(MODEL_MATRIX[0].xyz);
	vec3 world = middle + (x * VERTEX.x + y * VERTEX.y) * size;
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(world, 1.0);
}

void fragment() {
	float r = length(UV - 0.5) * 2.0;
	float edge = 1.0 - smoothstep(0.6, 1.0, r);
	vec3 shine = color * strength * (exp(-tight * r) + 0.6 * exp(-tight * 6.0 * r)) * edge;
	if (max(shine.r, max(shine.g, shine.b)) < 0.0004) {
		discard;
	}
	ALBEDO = shine;
}
