shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never, depth_test_disabled;

// A pane of dark glass with rounded corners, its edge catching light in the web app's colours.
uniform vec2 size = vec2(1.0, 0.5);
uniform float round = 0.03;
uniform float edge = 0.0022;
uniform float lit = 0.0;
uniform float dense = 0.78;

float outside(vec2 p) {
	vec2 q = abs(p) - size * 0.5 + round;
	return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - round;
}

void fragment() {
	vec2 p = (UV - 0.5) * size;
	float d = outside(p);
	float fine = fwidth(d) + 1e-5;
	float inside = smoothstep(fine, -fine, d);
	float line = smoothstep(edge + fine, edge - fine, abs(d + edge));
	vec3 cool = vec3(0.35, 0.8, 1.0);
	vec3 warm = vec3(1.0, 0.62, 0.42);
	vec3 violet = vec3(0.7, 0.5, 1.0);
	float across = clamp(UV.x * 0.7 + UV.y * 0.3, 0.0, 1.0);
	vec3 film = across < 0.5 ? mix(cool, violet, across * 2.0) : mix(violet, warm, across * 2.0 - 1.0);
	float sheen = smoothstep(0.75, 0.0, UV.y) * 0.05;
	vec3 body = mix(vec3(0.012, 0.018, 0.035), film * 0.32, lit * 0.6) + film * sheen;
	ALBEDO = mix(body, film * (0.55 + 0.6 * lit), line);
	ALPHA = inside * mix(dense, 0.95, max(line, lit * 0.4));
}
