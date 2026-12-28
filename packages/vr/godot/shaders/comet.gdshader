shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// A comet's tail as in the web app: a ribbon turned about its own length to face the eyes.
// UV.x: how far along it (0 at the nucleus), UV.y: across it (0 to 1).
uniform vec3 color = vec3(0.42, 0.62, 1.0);
uniform float strength = 1.0;
uniform vec3 away = vec3(1.0, 0.0, 0.0);
uniform vec3 bend = vec3(0.0);
uniform float reach = 0.1;
uniform float width = 0.05;
uniform bool dust = false;

vec3 point(float s) {
	return (away * s + bend * s * s) * reach;
}

void vertex() {
	float s = UV.x;
	vec3 at = point(s);
	vec3 eye = (inverse(MODELVIEW_MATRIX) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	vec3 across = cross(normalize(point(s + 0.01) - at), normalize(eye - at));
	across /= max(length(across), 1e-4);
	VERTEX = at + across * reach * width * (0.08 + 0.92 * sqrt(s)) * (UV.y * 2.0 - 1.0);
}

void fragment() {
	float s = UV.x;
	float across = UV.y * 2.0 - 1.0;
	float edge = max(1.0 - across * across, 0.0);
	float window = edge * edge * smoothstep(0.0, 0.05, s);
	float light;
	if (dust) {
		light = exp(-(across - 0.25) * (across - 0.25) * 3.0) * (0.85 + 0.15 * sin(across * 6.0 + s * 9.0)) * pow(max(1.0 - s, 0.0), 1.8);
	} else {
		float drift = s * 5.0 - TIME * 0.4;
		float streamers = 0.4 + 0.6 * abs(sin(across * 7.3 + drift * 0.7) * sin(across * 17.1 + 1.3 - drift * 0.3));
		light = exp(-across * across * 9.0) * streamers * pow(max(1.0 - s, 0.0), 1.3);
	}
	ALBEDO = color * light * window * strength;
}
