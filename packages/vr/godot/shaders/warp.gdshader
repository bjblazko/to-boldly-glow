shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

// Specks of light one flies past, drawn out by the speed; UV.y along each, CUSTOM0 its place.
uniform float gone = 0.0;
uniform float strength = 0.0;
uniform float long = 1.0;
const float DEEP = 900.0;
// How bright, and how far along it: no more than three numbers (see stars.gdshader).
varying vec2 handed;

void vertex() {
	vec3 place = CUSTOM0.xyz;
	float z = mod(place.z * DEEP + gone, DEEP) - DEEP * 0.85;
	VERTEX = vec3(place.xy, z) + vec3(VERTEX.x, VERTEX.y, VERTEX.z * long);
	handed = vec2(smoothstep(-DEEP * 0.85, -DEEP * 0.45, z) * smoothstep(80.0, -20.0, z), UV.y);
}

void fragment() {
	ALBEDO = vec3(0.6, 0.78, 1.0) * handed.x * strength * (1.0 - abs(handed.y * 2.0 - 1.0));
}
