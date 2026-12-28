shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled;

// The air round a planet as the web app has it (atmosphereShell/): a glow gathering just over the
// ground's edge, red along the terminator, and - seen against the Sun - a bright ring.
uniform vec3 air = vec3(0.4, 0.65, 1.0);
uniform vec3 to_sun = vec3(0.0, 0.0, 1.0);
uniform float strength = 0.5;
uniform float limb = 0.22;
// 1: it shines on the night side a little too (the giants' deep air).
uniform float deep = 0.0;
uniform float backlit = 1.0;
// The shell's radius in the planet's radii (bodies.gd).
uniform float shell = 1.025;
uniform vec4 sunset = vec4(1.0, 0.45, 0.2, 0.8);

// From close by, the air as it is: how much of it the line of sight crosses, thinning with height
// (atmosphereShell.ts; twice as high as Earth's, to show at all on the headset).
float close_by(vec3 from, vec3 ray) {
	const float HIGH = 0.0025;
	const float UP = 0.12;
	float along = dot(from, ray);
	float lowest = sqrt(max(dot(from, from) - along * along, 0.0));
	float level = UP * sqrt(TAU / HIGH);
	if (lowest > 1.0) {
		return 1.0 - exp(-level * exp(-(lowest - 1.0) / HIGH));
	}
	float slant = sqrt(1.0 - lowest * lowest);
	return 1.0 - exp(-min(UP / max(slant, 1e-3), level * 0.5));
}

void fragment() {
	// Worked out at every pixel: what the vertices hand over can arrive wrong on the headset.
	vec3 here = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 out_way = normalize(here - MODEL_MATRIX[3].xyz);
	vec3 to_eye = CAMERA_POSITION_WORLD - here;
	vec3 n = normalize(out_way);
	vec3 v = normalize(to_eye);
	float c = clamp(dot(n, v), 0.0, 1.0);
	float glow = c < limb ? pow(c / limb, 2.0) : exp((limb - c) * 7.0);
	float height = dot(n, to_sun);
	float day = mix(smoothstep(-0.2, 0.25, height), 0.25 + 0.75 * smoothstep(-0.2, 0.4, height), deep);
	float dusk = smoothstep(-0.2, 0.0, height) * (1.0 - smoothstep(0.0, 0.3, height)) * sunset.a;
	vec3 color = mix(air, sunset.rgb, dusk);
	float toward = max(dot(-v, to_sun), 0.0);
	vec3 forward = mix(mix(air, sunset.rgb, step(0.001, sunset.a)), vec3(1.0, 0.92, 0.75), pow(toward, 400.0));
	float ring = pow(toward, 6.0) * backlit * smoothstep(-0.25, 0.05, height);
	float radius = length(MODEL_MATRIX[0].xyz) / shell;
	vec3 from = (CAMERA_POSITION_WORLD - MODEL_MATRIX[3].xyz) / radius;
	float near = 1.0 - smoothstep(1.5, 3.0, length(from));
	if (near > 0.0) {
		glow = mix(glow, close_by(from, -v) * 0.7, near);
		// Against the Sun only the air at the horizon shines, not the air over the ground.
		float along = dot(from, v);
		ring *= mix(1.0, smoothstep(0.98, 1.0, sqrt(max(dot(from, from) - along * along, 0.0))), near);
	}
	ALBEDO = (color * strength * day * 1.7 + forward * ring * 2.5) * glow;
}
