shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, depth_test_disabled, cull_disabled, shadows_disabled;

// The frames round the controls on the tours on board: seen through whatever stands before them.
uniform vec3 color : source_color = vec3(1.0, 0.8, 0.29);
uniform float strength = 1.0;

void fragment() {
	ALBEDO = color;
	ALPHA = strength;
}
