shader_type sky;

// The sky over a dark plain: at dusk or dawn (`altitude`: the Sun's, degrees), and by day going dark
// as the Moon covers the Sun (`covered`: 0 none, 1 all) - with the Sun, larger than it is, its corona
// and the last bead of light.
uniform vec3 to_sun = vec3(0.0, 0.1, -1.0);
uniform float altitude = -6.0;
uniform bool eclipse = false;
uniform vec3 to_moon = vec3(0.0, 0.1, -1.0);
uniform float sun_size = 0.05;
uniform float moon_ratio = 1.04;
uniform float covered = 0.0;
uniform float glasses = 0.0;

float hash(float n) {
	return fract(sin(n * 91.7) * 43758.5);
}

float ray_noise(float angle) {
	float a = angle / TAU * 26.0;
	float i = floor(a);
	return mix(hash(i), hash(mod(i + 1.0, 26.0)), smoothstep(0.0, 1.0, a - i));
}

vec3 sun_and_moon(vec3 eye, vec3 air, float dark) {
	vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), to_sun));
	vec3 up = cross(to_sun, across);
	vec2 at = vec2(dot(eye, across), dot(eye, up)) / sun_size;
	vec2 moon = vec2(dot(to_moon, across), dot(to_moon, up)) / sun_size;
	float r = length(at);
	float m = length(at - moon);
	float front = step(0.0, dot(eye, to_sun));
	float disc = smoothstep(1.02, 0.99, r) * smoothstep(moon_ratio - 0.012, moon_ratio + 0.012, m) * front;
	float shown = 1.0 - covered;
	vec3 light = air;
	float total = smoothstep(0.985, 1.0, covered) * step(1.0, moon_ratio);
	float streamers = 0.45 + 0.9 * ray_noise(atan(at.y, at.x) + PI);
	float corona = total * exp(-(max(r, 1.0) - 1.0) * (2.6 / streamers)) * front;
	light += vec3(0.85, 0.92, 1.0) * corona * 0.9 * smoothstep(moon_ratio - 0.02, moon_ratio + 0.02, m);
	light += vec3(1.0, 0.3, 0.42) * total * smoothstep(0.07, 0.0, abs(m - moon_ratio - 0.02)) * 0.5 * step(0.86, hash(floor(atan(at.y, at.x) * 9.0)));
	// The glare round what is left of the Sun.
	light += vec3(1.0, 0.95, 0.85) * front * (exp(-r * 0.55) * 0.9 + exp(-r * 2.0)) * smoothstep(0.0, 0.25, shown) * (1.0 - glasses);
	vec2 bead = moon == vec2(0.0) ? vec2(1.0, 0.0) : -normalize(moon);
	float last = smoothstep(0.93, 0.975, covered) * (1.0 - total);
	light += vec3(1.0, 0.97, 0.9) * last * (exp(-length(at - bead) * 6.0) * 5.0 + exp(-length(at - bead) * 1.6) * 0.5) * front;
	light = mix(light, vec3(0.012) * (1.0 - glasses) + air * 0.04, smoothstep(moon_ratio + 0.01, moon_ratio - 0.01, m) * front * smoothstep(0.75, 1.0, covered + 0.4 * glasses));
	light = mix(light, vec3(0.0), glasses);
	return light + disc * mix(vec3(6.0, 5.6, 5.0), vec3(1.0, 0.55, 0.16), glasses);
}

void sky() {
	float up = max(EYEDIR.y, 0.0);
	vec3 flat_sun = normalize(vec3(to_sun.x, 0.0, to_sun.z));
	float near = 0.5 + 0.5 * dot(normalize(vec3(EYEDIR.x, 0.0001, EYEDIR.z)), flat_sun);
	vec3 light;
	if (eclipse) {
		float dark = pow(clamp(covered, 0.0, 1.0), 9.0) * (moon_ratio < 1.0 ? 0.35 : 1.0);
		vec3 day = mix(vec3(0.62, 0.74, 0.9), vec3(0.1, 0.26, 0.6), pow(up, 0.5));
		vec3 night = vec3(0.012, 0.02, 0.05) + vec3(0.9, 0.42, 0.16) * exp(-up * 13.0) * 0.55;
		light = sun_and_moon(EYEDIR, mix(day, night, dark), dark);
	} else {
		float depth = clamp(-altitude / 12.0, 0.0, 1.0);
		vec3 high = mix(vec3(0.05, 0.1, 0.26), vec3(0.004, 0.007, 0.022), depth);
		vec3 low = mix(vec3(0.95, 0.45, 0.16), vec3(0.22, 0.16, 0.24), 1.0 - pow(near, 2.0));
		light = high + low * exp(-up * mix(4.0, 9.0, 1.0 - near)) * mix(0.8, 0.2, depth);
		light *= mix(0.55, 0.3, depth);
	}
	vec3 ground = vec3(0.012, 0.014, 0.018);
	COLOR = mix(light, ground + light * 0.03, smoothstep(0.004, -0.004, EYEDIR.y));
}
