shader_type sky;

// Black space with the Milky Way. What foil and suits mirror (the cube map) is something else: the
// sunlit ground (or planet) below and the Sun.
uniform samplerCube milky_way : source_color, filter_linear;
uniform mat3 galactic;
uniform vec3 to_sun;
uniform vec3 ground : source_color = vec3(0.3, 0.29, 0.27);
uniform vec3 around : source_color = vec3(0.0);
uniform float brightness = 0.8;

void sky() {
	if (AT_CUBEMAP_PASS) {
		float below = smoothstep(0.03, -0.06, EYEDIR.y);
		float sun = max(dot(EYEDIR, to_sun), 0.0);
		COLOR = around + ground * below * (0.55 + 0.45 * abs(EYEDIR.x)) + vec3(2.5) * pow(sun, 60.0);
	} else {
		vec3 glow = textureLod(milky_way, EYEDIR * galactic, 0.0).rgb;
		// The painting's darkest steps show as patches: cut off.
		COLOR = max(glow - 0.003, 0.0) * brightness;
	}
}
