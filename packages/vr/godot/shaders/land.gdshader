shader_type spatial;
render_mode cull_disabled;

// The Cape round the pad from the aerial photographs, each finer one inside the next, going under in
// the haze far out.
uniform sampler2D near_picture : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D cape : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D grain : filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 haze : source_color = vec3(0.72, 0.8, 0.88);
varying vec3 at;

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

vec2 on(float side) {
	return vec2(0.5 + (at.x + 1.0) / side, 0.5 + (at.z + 14.0) / side);
}

void fragment() {
	vec2 fine = on(3200.0);
	vec2 left = 0.5 - abs(fine - 0.5);
	float inside = smoothstep(0.0, 0.04, min(left.x, left.y));
	vec3 land = mix(texture(cape, on(25600.0)).rgb, texture(near_picture, fine).rgb, inside);
	// What the photograph is too coarse for: tufts and patches, fading with distance.
	float away = length(at - CAMERA_POSITION_WORLD);
	float tufts = texture(noise, at.xz * 0.21).r * 0.6 + texture(noise, at.xz * 0.043).r * 0.4 - 0.5;
	// Grass and gravel at one's feet: the same grain twice, turned and unlike in size, so that no
	// pattern comes back.
	float clumps = texture(grain, mat2(vec2(0.8, 0.6), vec2(-0.6, 0.8)) * at.xz * 0.11).r - 0.5;
	float blades = texture(grain, mat2(vec2(0.36, -0.93), vec2(0.93, 0.36)) * at.xz * 0.47).r - 0.5;
	land *= max(0.15, 1.0 + tufts * 1.1 * exp(-away / 260.0) + clumps * 0.9 * exp(-away / 60.0) + blades * 1.2 * exp(-away / 20.0));
	float far = 1.0 - exp(-pow(away / 2600.0, 1.6));
	ALBEDO = land * (1.0 - far) * 0.62;
	EMISSION = haze * far;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}
