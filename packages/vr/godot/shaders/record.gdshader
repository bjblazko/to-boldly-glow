shader_type spatial;
render_mode unshaded, shadows_disabled;

// The golden cover: its photograph, round, with a sheen that wanders as one moves.
uniform sampler2D picture : source_color, filter_linear_mipmap_anisotropic;

void fragment() {
	vec2 p = UV - 0.5;
	if (length(p) > 0.497) {
		discard;
	}
	float sheen = pow(max(dot(NORMAL, normalize(VIEW + vec3(p * 0.5, 0.0))), 0.0), 40.0);
	ALBEDO = texture(picture, UV).rgb * (1.0 + 0.5 * sheen);
}
