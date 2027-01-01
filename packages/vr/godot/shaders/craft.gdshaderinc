// Eagle, the crew and their things. The engine's own shine blows up where a surface is seen edge on
// - and against the low Sun every strut has such an edge, less than a pixel wide: it sparkled with
// each move of the head. Here sunlight fades out toward the edge (`calm`) and shine has a ceiling.
uniform sampler2D picture : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float metal = 0.0;
uniform float rough = 0.9;
uniform float calm = 0.45;
// A rocket's fire near by: where, and how strong (0: none).
global uniform vec4 fire;

void fragment() {
	ALBEDO = texture(picture, UV).rgb;
	METALLIC = metal;
	ROUGHNESS = rough;
	if (fire.w > 0.0) {
		vec3 way = (VIEW_MATRIX * vec4(fire.xyz, 1.0)).xyz - VERTEX;
		float off = max(length(way), 6.0);
		EMISSION = ALBEDO * vec3(1.0, 0.52, 0.2) * fire.w * (0.3 + 0.7 * max(dot(NORMAL, way / off), 0.0)) * 26.0 / (off + 0.02 * off * off);
	}
}

void light() {
	float toward = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float sunlit = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * smoothstep(0.0, calm, toward);
	DIFFUSE_LIGHT += LIGHT_COLOR * sunlit / PI;
	vec3 between = normalize(LIGHT + VIEW);
	float a = rough * rough;
	float d = clamp(dot(NORMAL, between), 0.0, 1.0);
	d = d * d * (a * a - 1.0) + 1.0;
	float shine = min(a * a / (PI * d * d) * 0.25 / max(toward, 0.3), 1.5);
	SPECULAR_LIGHT += LIGHT_COLOR * sunlit * shine * mix(vec3(0.04), ALBEDO, metal);
}
