shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never;

// Saturn's rings, with Saturn's shadow across them; seen against the Sun they shine through.
uniform sampler2D map : source_color, filter_linear_mipmap_anisotropic;
uniform vec3 to_sun = vec3(0.0, 0.0, 1.0);
uniform float brightness = 1.2;

void fragment() {
	// Worked out at every pixel: what the vertices hand over can arrive wrong on the headset.
	vec3 from_middle = ((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz - MODEL_MATRIX[3].xyz) / length(MODEL_MATRIX[0].xyz);
	float along = dot(from_middle, to_sun);
	float off = length(from_middle - to_sun * along);
	float dark = along < 0.0 ? 1.0 - smoothstep(0.97, 1.02, off) : 0.0;
	vec4 ice = texture(map, vec2(length(from_middle) - 1.3, 0.5));
	ALBEDO = ice.rgb * brightness * (1.0 - 0.96 * dark);
	ALPHA = ice.a;
}
