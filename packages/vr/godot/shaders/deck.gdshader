shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never;

// The deck's glass: nearly clear, thin rings and spokes of light in it, its rim brighter.
uniform float radius = 5.4;
uniform vec3 color : source_color = vec3(0.4, 0.78, 1.0);

float line(float d, float wide) {
	float fine = fwidth(d) + 1e-5;
	return smoothstep(wide + fine, wide - fine * 0.5, abs(d)) * min(1.0, wide / fine * 1.5);
}

void fragment() {
	vec2 p = (UV - 0.5) * 2.0 * radius;
	float r = length(p);
	float near = abs(fract(r + 0.5) - 0.5);
	float rings = line(near, 0.004) * 0.35 * step(r, radius - 0.3);
	float turn = atan(p.y, p.x) / TAU * 24.0;
	float spoke = abs(fract(turn + 0.5) - 0.5) / 24.0 * TAU * r;
	float spokes = line(spoke, 0.003) * 0.22 * step(1.0, r) * step(r, radius - 0.04);
	float rim = line(r - radius + 0.05, 0.02);
	float light = max(max(rings, spokes), rim);
	float inside = 1.0 - smoothstep(radius - 0.01, radius, r);
	ALBEDO = mix(vec3(0.01, 0.018, 0.03), color, light);
	ALPHA = inside * max(0.42, light);
}
