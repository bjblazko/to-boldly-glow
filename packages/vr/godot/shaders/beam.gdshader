shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// The pointer's ray, fading out along its way; thin lines of light on the deck and the orbits.
uniform vec3 color : source_color = vec3(0.45, 0.8, 1.0);
uniform float strength = 0.7;
uniform bool fades = false;

void fragment() {
	ALBEDO = color * strength * (fades ? 1.0 - UV.y : 1.0);
}
