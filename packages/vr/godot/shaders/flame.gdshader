shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;

// The F-1s' fire: a long cone, white where it leaves them, orange and torn toward its end.
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float power = 0.0;

void vertex() {
	float down = UV.y;
	float flutter = sin(TIME * 31.0 + down * 19.0) * 0.05 + sin(TIME * 53.0 + down * 41.0) * 0.04;
	VERTEX.xz *= 1.0 + flutter * down * 3.0;
	VERTEX.y *= mix(0.3, 1.0, power);
}

void fragment() {
	float down = UV.y;
	float torn = texture(noise, vec2(UV.x * 3.0, down * 1.4 - TIME * 2.6)).r;
	float torn2 = texture(noise, vec2(UV.x * 6.0 + 0.3, down * 3.1 - TIME * 4.1)).r;
	float facing = abs(dot(normalize(NORMAL), VIEW));
	float body = pow(facing, 1.3) * smoothstep(1.0, 0.25, down + (torn - 0.5) * 0.9) * (0.55 + 0.9 * torn2);
	vec3 fire = mix(vec3(1.0, 0.93, 0.78), vec3(1.0, 0.42, 0.1), smoothstep(0.0, 0.7, down));
	ALBEDO = fire * (1.1 + 0.9 * torn2);
	ALPHA = clamp(body * power * 2.0, 0.0, 1.0);
}
