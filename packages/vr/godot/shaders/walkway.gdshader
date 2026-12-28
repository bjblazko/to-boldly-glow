shader_type spatial;
render_mode unshaded, shadows_disabled, depth_draw_never;

// A long floor of dark glass, a line of light every metre.
uniform vec2 size = vec2(30.0, 20.0);
uniform vec3 color : source_color = vec3(0.4, 0.78, 1.0);

void fragment() {
	vec2 p = (UV - 0.5) * size;
	vec2 near = abs(fract(p + 0.5) - 0.5);
	vec2 fine = fwidth(p) + 1e-5;
	vec2 lines = smoothstep(fine * 1.2, vec2(0.0), near) * min(vec2(1.0), 0.006 / fine * 1.5);
	vec2 left = size * 0.5 - abs(p);
	float edge = smoothstep(0.0, 3.0, min(left.x, left.y));
	float light = max(lines.x, lines.y) * 0.3;
	ALBEDO = mix(vec3(0.008, 0.013, 0.022), color, light);
	ALPHA = edge * max(0.62, light);
}
