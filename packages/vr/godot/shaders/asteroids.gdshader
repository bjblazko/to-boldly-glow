shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled;

// The asteroid belt, the Hildas, Jupiter's Trojans and the Kuiper belt: a point of light each, going
// its own way round the Sun (Kepler's equation solved for it here). VERTEX: semi-major axis (AU),
// eccentricity, inclination; CUSTOM0: ascending node, argument of perihelion, mean anomaly at J2000,
// radius (km); COLOR.r: how red.
uniform float day = 0.0;
// How many metres an AU is; 0: the distances drawn together.
uniform float metres = 0.0;

const float GAUSS = 0.01720209895;

vec3 place(vec3 shape, vec4 turned) {
	float e = shape.y;
	float mean = mod(turned.z + GAUSS / pow(shape.x, 1.5) * day + PI, TAU) - PI;
	float at = mean + sign(mean) * 0.85 * e;
	for (int i = 0; i < 4; i++) {
		at -= (at - e * sin(at) - mean) / (1.0 - e * cos(at));
	}
	vec2 flat_way = shape.x * vec2(cos(at) - e, sqrt(1.0 - e * e) * sin(at));
	vec2 along = vec2(cos(turned.y) * flat_way.x - sin(turned.y) * flat_way.y, sin(turned.y) * flat_way.x + cos(turned.y) * flat_way.y);
	float tilted = cos(shape.z) * along.y;
	// The ecliptic lies flat, its north up (../src/exportSky.ts).
	return vec3(cos(turned.x) * along.x - sin(turned.x) * tilted, sin(shape.z) * along.y, -(sin(turned.x) * along.x + cos(turned.x) * tilted));
}

void vertex() {
	vec3 au = place(VERTEX, CUSTOM0);
	float off = length(au);
	// As Orrery.squeezed draws the distances together.
	VERTEX = metres > 0.0 ? au * metres : au / off * 0.8 * log(1.0 + 1.25 * off);
	float size = clamp(log(CUSTOM0.w + 1.0) / log(100.0), 0.0, 1.0);
	float sunlit = clamp(2.8 / off, 0.22, 1.0);
	float to_eye = length((MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz);
	// None in one's face.
	float seen = smoothstep(0.35, 0.9, to_eye);
	// Seen from afar they crowd together: each is fainter then.
	seen *= pow(min(1.0, 3.5 / to_eye), 1.2);
	COLOR = vec4(mix(vec3(0.5, 0.5, 0.53), vec3(0.74, 0.56, 0.42), COLOR.r) * (0.04 + 0.6 * size) * sunlit * seen, 1.0);
	POINT_SIZE = 2.0;
}

void fragment() {
	ALBEDO = COLOR.rgb;
}
