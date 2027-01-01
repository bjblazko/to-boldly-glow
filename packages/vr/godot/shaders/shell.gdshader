shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// A bubble, or a cone of light or shadow: seen by its edge.
uniform vec3 color : source_color = vec3(0.4, 0.6, 1.0);
uniform float strength = 0.3;
uniform float thin = 3.0;

void fragment() {
	float facing = abs(dot(normalize(NORMAL), VIEW));
	ALBEDO = color * strength * (0.12 + pow(1.0 - facing, thin));
}
