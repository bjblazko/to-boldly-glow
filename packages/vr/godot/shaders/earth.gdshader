shader_type spatial;
render_mode unshaded, shadows_disabled;

uniform sampler2D map : source_color, filter_linear_mipmap;
uniform sampler2D clouds : source_color, filter_linear_mipmap;
uniform mat3 axes;
uniform vec3 to_sun;
varying vec3 out_way;

void vertex() {
	out_way = NORMAL;
}

void fragment() {
	vec3 n = normalize(out_way);
	vec3 e = n * axes;
	vec2 uv = vec2(atan(e.y, e.x) / TAU + 0.5, 0.5 - asin(clamp(e.z, -1.0, 1.0)) / PI);
	float day = smoothstep(-0.05, 0.35, dot(n, to_sun));
	float rim = pow(1.0 - clamp(dot(normalize(NORMAL), VIEW), 0.0, 1.0), 3.0);
	vec3 ground = mix(textureLod(map, uv, 2.0).rgb * 3.2, vec3(1.6), textureLod(clouds, uv, 1.0).r * 0.85);
	ALBEDO = (ground + vec3(0.25, 0.45, 0.9) * rim) * day;
}
