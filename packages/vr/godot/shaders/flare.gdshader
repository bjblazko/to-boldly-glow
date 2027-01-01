shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, depth_test_disabled, cull_disabled, shadows_disabled;

// The web app's lens flare (lensFlare/flareShader.ts). Its elements lie on the line from the Sun
// through the middle of the view - here as directions from the head, far away, so that both eyes see
// them at one place.
uniform vec2 sun = vec2(0.0);
uniform float strength = 0.0;
// The element (exportFlare.ts). Set per material: handed from vertex to fragment these arrived wrong
// on the headset's Adreno 650, and rings came out as grey boxes.
uniform vec3 color = vec3(0.0);
uniform vec4 form = vec4(0.0);
uniform vec4 style = vec4(0.0);
// A picture's height as the web app sees it (tangent of the angle).
const float HEIGHT = 0.83;
const float FAR_OFF = 400.0;
varying vec2 at;

float padding() {
	return 1.0 + 2.0 * style.y + (form.z > 3.5 ? 3.0 * style.z : 0.0);
}

void vertex() {
	at = VERTEX.xy * padding();
	vec2 reach = vec2(form.y * HEIGHT) * padding();
	if (abs(form.z - 2.0) < 0.5) {
		reach.x *= style.w;
	}
	vec2 middle = sun * (1.0 - 2.0 * form.x);
	vec3 place = vec3(middle + VERTEX.xy * reach, -1.0) * FAR_OFF;
	POSITION = PROJECTION_MATRIX * MODELVIEW_MATRIX * vec4(place, 1.0);
}

vec3 dispersed(float radius, float dispersion) {
	return radius * vec3(1.0 - dispersion, 1.0, 1.0 + dispersion);
}

vec3 glow(vec3 radius) {
	vec3 falloff = max(1.0 - radius, vec3(0.0));
	return pow(falloff, vec3(4.0)) + 0.35 * pow(falloff, vec3(1.5));
}

vec3 starburst(vec2 p) {
	float spikes = abs(cos((atan(p.y, p.x) + style.x) * form.w * 0.5));
	vec3 falloff = max(1.0 - dispersed(length(p), style.y), vec3(0.0));
	return (pow(spikes, 60.0) + 0.25 * pow(spikes, 8.0)) * falloff * falloff;
}

float streak(vec2 p) {
	float along = pow(max(1.0 - abs(p.x), 0.0), 2.5);
	return along * (exp(-p.y * p.y * 18.0) + 0.12 * exp(-p.y * p.y * 2.0));
}

float polygon_radius(vec2 p) {
	float slice = TAU / form.w;
	float angle = atan(p.y, p.x) + style.x;
	float in_slice = angle - slice * floor(angle / slice) - slice * 0.5;
	return length(p) * cos(in_slice) / cos(slice * 0.5);
}

vec3 ghost(vec3 radius) {
	return (1.0 - smoothstep(vec3(1.0 - max(style.z, 0.01)), vec3(1.0), radius)) * (0.55 + 0.45 * radius);
}

vec3 ring(vec3 radius) {
	vec3 off = (radius - 1.0) / max(style.z, 0.01);
	return exp(-off * off);
}

void fragment() {
	vec3 light;
	if (form.z < 0.5) {
		light = glow(dispersed(length(at), style.y));
	} else if (form.z < 1.5) {
		light = starburst(at);
	} else if (form.z < 2.5) {
		light = vec3(streak(at));
	} else if (form.z < 3.5) {
		light = ghost(dispersed(polygon_radius(at), style.y));
	} else {
		light = ring(dispersed(length(at), style.y));
	}
	// Nothing may be left at the rectangle's edge, or it shows as a box against the black sky.
	vec2 corner = at / padding();
	vec2 inside = max(1.0 - corner * corner, vec2(0.0));
	vec2 fade = form.z > 1.5 && form.z < 2.5 ? inside * inside : smoothstep(vec2(0.0), vec2(0.12), inside);
	vec3 shine = color * light * strength * fade.x * fade.y;
	if (max(shine.r, max(shine.g, shine.b)) < 0.0004) {
		discard;
	}
	ALBEDO = shine;
}
