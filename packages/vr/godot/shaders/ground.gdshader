shader_type spatial;
render_mode cull_back, ambient_light_disabled, specular_disabled;
#include "res://shaders/moonlight.gdshaderinc"

uniform sampler2D photo : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D grain : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D prints : filter_linear_mipmap_anisotropic, repeat_disable;
// The prints' map: its south-west corner (m east, north) and size.
uniform vec3 prints_at;
// On a rock the grain is laid slantwise, so that it does not run down its sides in streaks.
uniform float slant = 0.0;
uniform vec3 bounce : source_color = vec3(0.05, 0.05, 0.055);

const float FINE_TILE = 1.2;
const float COARSE_TILE = 6.0;

varying vec3 at;
varying vec3 up;
varying float sunlit;

void vertex() {
	at = VERTEX;
	up = NORMAL;
	sunlit = COLOR.r;
}

void fragment() {
	vec2 flat_at = vec2(at.x, -at.z);
	vec2 grain_at = flat_at + slant * at.y * vec2(0.8, 0.6);
	vec3 fine = texture(grain, grain_at / FINE_TILE).rgb;
	vec2 turned = vec2(grain_at.x * 0.8 - grain_at.y * 0.6, grain_at.x * 0.6 + grain_at.y * 0.8);
	vec3 coarse = texture(grain, turned / COARSE_TILE + vec2(0.37, 0.71)).rgb;
	vec2 fine_slope = fine.rg * 2.0 - 1.0;
	vec2 coarse_slope = (coarse.rg * 2.0 - 1.0) * 0.25;
	vec2 slope = fine_slope * 0.45 + vec2(coarse_slope.x * 0.8 + coarse_slope.y * 0.6, -coarse_slope.x * 0.6 + coarse_slope.y * 0.8);
	vec2 print_uv = (flat_at - prints_at.xy) / prints_at.z;
	float lightness = 0.5 + 0.55 * fine.b + 0.35 * coarse.b;
	if (slant == 0.0 && all(greaterThan(print_uv, vec2(0.0))) && all(lessThan(print_uv, vec2(1.0)))) {
		vec3 trodden = texture(prints, print_uv).rgb;
		slope += (trodden.rg * 2.0 - 1.0);
		lightness *= trodden.b;
	}
	vec3 level = normalize(up);
	vec3 tilt = vec3(-slope.x, 0.0, slope.y);
	vec3 bumped = normalize(level + tilt - level * dot(level, tilt));
	NORMAL = normalize((VIEW_MATRIX * vec4(bumped, 0.0)).xyz);
	// The photo covers 4 km; past it, its average.
	float outside = smoothstep(0.42, 0.49, max(abs(UV.x - 0.5), abs(UV.y - 0.5)));
	vec3 colour = mix(texture(photo, UV).rgb, textureLod(photo, vec2(0.5), 9.0).rgb, outside);
	ALBEDO = colour * lightness * 0.42;

	EMISSION = ALBEDO * bounce;
}

void light() {
	DIFFUSE_LIGHT += regolith_light(NORMAL, LIGHT, VIEW, LIGHT_COLOR, ATTENUATION * sunlit);
}
