shader_type sky;

// Black space with the Milky Way. What foil and suits mirror (the cube map) is something else: the
// sunlit ground below, the Sun low in the east.
uniform sampler2D milky_way : source_color, filter_linear, repeat_enable;
uniform mat3 galactic;
uniform vec3 to_sun;
uniform vec3 ground : source_color = vec3(0.3, 0.29, 0.27);
uniform float brightness = 0.35;

void sky() {
	if (AT_CUBEMAP_PASS) {
		float below = smoothstep(0.03, -0.06, EYEDIR.y);
		float sun = max(dot(EYEDIR, to_sun), 0.0);
		COLOR = ground * below * (0.55 + 0.45 * abs(EYEDIR.x)) + vec3(2.5) * pow(sun, 60.0);
	} else {
		vec3 g = EYEDIR * galactic;
		vec2 uv = vec2(atan(g.y, g.x) / TAU + 0.5, 0.5 - asin(clamp(g.z, -1.0, 1.0)) / PI);
		vec3 glow = textureLod(milky_way, uv, 0.0).rgb;
		// The painting's darkest steps show as patches: cut off.
		COLOR = max(glow - 0.006, 0.0) * brightness;
	}
}
