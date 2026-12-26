shader_type spatial;
render_mode unshaded, depth_test_disabled, cull_disabled, shadows_disabled;

// A black veil before the eyes, for the moment one is moved.
uniform float amount = 0.0;

void vertex() {
	POSITION = vec4(VERTEX.xy * 2.0, 1.0, 1.0);
}

void fragment() {
	ALBEDO = vec3(0.0);
	ALPHA = amount;
}
