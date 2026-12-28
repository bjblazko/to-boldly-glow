shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// A way through space, drawn as far as it has been gone (UV.x: 0 its start, 1 its end), brightest
// where it is being gone; the rest faint.
uniform vec3 color : source_color = vec3(1.0, 0.75, 0.4);
uniform float until = 1.0;
uniform float ahead = 0.08;
uniform float from = 0.0;

void fragment() {
	float gone = step(UV.x, until);
	float fresh = smoothstep(from - 0.0005, from, UV.x) * gone;
	ALBEDO = color * mix(ahead, 0.35 + 0.65 * fresh, gone);
}
