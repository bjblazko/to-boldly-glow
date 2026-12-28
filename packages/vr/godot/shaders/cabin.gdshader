shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

// A cabin by its own three lamps, worked out here: the engine's lamps, asked for every pixel of a
// view that is all cabin, halved the headset's frame rate.
uniform sampler2D picture : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 lamps[3];
uniform vec3 colors[3];
uniform float reach = 2.8;
uniform vec3 all_round = vec3(0.3);

void fragment() {
	// From what the engine hands on: a second value of one's own is lost on the Neo 3 (see stars.gdshader).
	vec3 at = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 n = mat3(INV_VIEW_MATRIX) * normalize(NORMAL);
	vec3 light = all_round;
	for (int i = 0; i < 3; i++) {
		vec3 way = lamps[i] - at;
		float off = max(length(way), 0.05);
		float left = off / reach;
		left = max(1.0 - left * left * left * left, 0.0);
		light += colors[i] * max(dot(n, way / off), 0.0) * left * left / off;
	}
	ALBEDO = texture(picture, UV).rgb * light;
}
