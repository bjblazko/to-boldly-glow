// A craft taken apart: as craft.gdshader, but a shell can be cut open (the quarter between its x and
// z, up to a height), and a part picked out glows.
uniform sampler2D picture : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float metal = 0.0;
uniform float rough = 0.9;
uniform float cut_to = -1000.0;
uniform float glow = 0.0;
varying vec3 at;

void vertex() {
	at = VERTEX;
}

void fragment() {
	if (at.x > 0.0 && at.z > 0.0 && at.y < cut_to) {
		discard;
	}
	vec3 color = texture(picture, UV).rgb;
	// Inside a cut shell one looks at its back.
	ALBEDO = FRONT_FACING ? color : color * 0.55;
	METALLIC = metal;
	ROUGHNESS = rough;
	EMISSION = (color * 0.5 + vec3(0.12, 0.3, 0.42)) * glow;
}

void light() {
	float toward = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float sunlit = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION * smoothstep(0.0, 0.3, toward);
	DIFFUSE_LIGHT += LIGHT_COLOR * sunlit / PI;
}
