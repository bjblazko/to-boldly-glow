shader_type sky;

// A Florida morning in July: blue overhead, pale and hazy round the horizon, warm round the Sun.
uniform vec3 to_sun;
uniform vec3 haze : source_color = vec3(0.72, 0.8, 0.88);
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;

void sky() {
	float up = max(EYEDIR.y, 0.0);
	vec3 blue = mix(vec3(0.3, 0.5, 0.8), vec3(0.06, 0.17, 0.46), pow(up, 0.55));
	vec3 light = mix(haze, blue, 1.0 - exp(-up * 6.5));
	float sun = max(dot(EYEDIR, to_sun), 0.0);
	light += vec3(1.0, 0.86, 0.62) * (0.35 * pow(sun, 8.0) + 0.5 * pow(sun, 90.0) + 12.0 * smoothstep(0.99985, 0.99995, sun));
	if (!AT_CUBEMAP_PASS && EYEDIR.y > 0.02) {
		vec2 at = EYEDIR.xz / (EYEDIR.y + 0.12);
		float thin = texture(noise, at * vec2(0.05, 0.11)).r * 0.6 + texture(noise, at * vec2(0.17, 0.3)).r * 0.4;
		light = mix(light, vec3(0.98, 0.95, 0.92), smoothstep(0.5, 0.85, thin) * 0.45 * smoothstep(0.02, 0.2, EYEDIR.y));
	}
	COLOR = EYEDIR.y < 0.0 ? mix(haze, vec3(0.2, 0.24, 0.18), smoothstep(0.0, -0.2, EYEDIR.y)) : light;
}
