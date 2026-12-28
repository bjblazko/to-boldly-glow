shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never, depth_test_disabled;

// Writing painted into a picture beforehand (scripts/ui/writing.gd); `turned`: 1 faces one upright,
// 2 faces one wholly.
uniform sampler2D painted : filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec4 ink : source_color = vec4(1.0);
uniform int turned = 0;

void vertex() {
	// Said in every case: a shader that sets POSITION at all has to set it always.
	POSITION = PROJECTION_MATRIX * MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	if (turned > 0) {
		vec3 at = MODEL_MATRIX[3].xyz;
		vec3 z = CAMERA_POSITION_WORLD - at;
		if (turned == 1) {
			z.y = 0.0;
		}
		z = normalize(z);
		vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
		vec3 y = cross(z, x);
		float big = length(MODEL_MATRIX[0].xyz);
		POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(at + (x * VERTEX.x + y * VERTEX.y) * big, 1.0);
	}
}

void fragment() {
	ALBEDO = ink.rgb;
	ALPHA = ink.a * texture(painted, UV, -0.6).a;
}
