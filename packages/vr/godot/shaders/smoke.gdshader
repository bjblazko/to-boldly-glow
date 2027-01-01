shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;

// The exhaust's clouds: puffs turned to one's eyes, each from its place (CUSTOM1), born at its second
// (CUSTOM0.x), thrown out (y, z: east, south; w: how big), swelling, rising and thinning out by itself.
// The node stands at the world's origin, unturned.
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 to_sun;
uniform float now = -100.0;
// Where on its sheet, and its age: no more than three numbers (see stars.gdshader).
varying vec3 handed;

void vertex() {
	float age = now - CUSTOM0.x;
	float grown = 1.0 - exp(-max(age, 0.0) * 0.32);
	float size = age < 0.0 ? 0.0 : CUSTOM0.w * (0.25 + 1.0 * grown + 0.012 * age);
	vec3 middle = CUSTOM1.xyz + vec3(CUSTOM0.y, 0.0, CUSTOM0.z) * grown + vec3(-0.9 * age, 0.55 * age, 0.4 * age) * step(0.0, age);
	middle.y += size * 0.32;
	// Grown wide they lie over one another many deep: every other one goes early, the rest hide it.
	size *= fract(CUSTOM0.x * 13.7) < 0.5 ? 1.0 - smoothstep(20.0, 38.0, age) : 1.0;
	// None right before the eyes: it would fill the view, and cost as much.
	size *= smoothstep(35.0, 75.0, length(CAMERA_POSITION_WORLD - middle));
	vec3 z = normalize(CAMERA_POSITION_WORLD - middle);
	vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
	VERTEX = middle + (x * VERTEX.x + cross(z, x) * VERTEX.y) * size;
	handed = vec3(UV, age);
}

void fragment() {
	float age = handed.z;
	// What makes it unlike the others: the second it was born.
	vec2 seed = fract(vec2(1.37, 7.31) * (now - age));
	vec2 p = (handed.xy - 0.5) * 2.0;
	if (dot(p, p) > 1.0) {
		discard;
	}
	float n = texture(noise, handed.xy * 0.55 + seed + age * 0.004).r * 0.65 + texture(noise, handed.xy * 1.5 + seed.yx - age * 0.006).r * 0.35;
	float body = smoothstep(1.0, 0.35, length(p) + (n - 0.5) * 0.9) * smoothstep(1.0, 0.8, length(p));
	vec3 z = mat3(INV_VIEW_MATRIX) * VIEW;
	vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
	float light = 0.72 + 0.32 * dot(vec2(p.x, -p.y), vec2(dot(to_sun, x), dot(to_sun, cross(z, x)))) + (n - 0.5) * 0.5;
	float glow = exp(-age * 1.1) * 0.9;
	ALBEDO = vec3(1.0, 0.98, 0.96) * light + vec3(1.0, 0.5, 0.16) * glow;
	ALPHA = body * 0.7 * smoothstep(0.0, 0.5, age) * smoothstep(75.0, 25.0, age);
}
