shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// Where on its sheet, and the star's colour in one number. On the Neo 3 (Adreno 650) the pixels get
// three numbers of a shader's own, and 0 for the rest: UV and COLOR count, VERTEX and NORMAL do not.
// So every shader here has one varying at most, of three numbers (test/shaders.test.ts).
varying vec3 handed;

void vertex() {
	vec3 steps = floor(COLOR.rgb * 31.0 + 0.5);
	handed = vec3(UV, steps.r * 1024.0 + steps.g * 32.0 + steps.b);
}

void fragment() {
	float packed = floor(handed.z + 0.5);
	vec3 colour = vec3(floor(packed / 1024.0), mod(floor(packed / 32.0), 32.0), mod(packed, 32.0)) / 31.0;
	float r = length(handed.xy - 0.5) * 2.0;
	ALBEDO = colour * exp(-4.5 * r * r) * smoothstep(1.0, 0.8, r);
}
