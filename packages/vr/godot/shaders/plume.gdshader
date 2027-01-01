shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// An engine's exhaust in the vacuum: bright at the nozzle, thinning out wide behind it.
uniform vec3 color = vec3(1.0, 0.66, 0.36);
uniform float long = 10.0;

uniform float strength = 0.9;

void fragment() {
	vec3 at = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 axis = normalize(MODEL_MATRIX[1].xyz);
	vec3 from_middle = at - MODEL_MATRIX[3].xyz;
	float along = dot(from_middle, axis);
	float down = clamp(0.5 - along / max(long * length(MODEL_MATRIX[1].xyz), 0.001), 0.0, 1.0);
	vec3 out_way = normalize(from_middle - axis * along);
	float facing = abs(dot(out_way, normalize(CAMERA_POSITION_WORLD - at)));
	ALBEDO = mix(color, vec3(1.0), 0.6 * (1.0 - smoothstep(0.0, 0.2, down))) * facing * facing * pow(1.0 - down, 2.0) * strength;
}
