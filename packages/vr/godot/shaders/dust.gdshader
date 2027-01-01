shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, shadows_disabled, depth_draw_never;
// The Moon's dust under Eagle's engine: no cloud, but sheets of it racing outward low over the
// ground in all directions, in streaks.

uniform float strength = 0.0;
uniform float now = 0.0;
// Back to the place it is blown from.
uniform mat4 home = mat4(1.0);

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	vec4 h = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1, 0), vec2(12.99, 78.23)), dot(i + vec2(0, 1), vec2(12.99, 78.23)), dot(i + vec2(1, 1), vec2(12.99, 78.23)))) * 437.5);
	return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}

void fragment() {
	vec2 at = (home * (INV_VIEW_MATRIX * vec4(VERTEX, 1.0))).xz;
	float r = length(at);
	float round_it = atan(at.y, at.x);
	float streaks = noise(vec2(round_it * 14.0 + 50.0, r * 0.12 - now * 3.0)) * 0.6 + noise(vec2(round_it * 34.0 + 150.0, r * 0.3 - now * 6.0)) * 0.4;
	ALBEDO = vec3(0.5, 0.48, 0.45);
	ALPHA = strength * smoothstep(0.25, 0.8, streaks) * smoothstep(1.0, 4.0, r) * (1.0 - smoothstep(14.0, 44.0, r)) * 0.8;
}
