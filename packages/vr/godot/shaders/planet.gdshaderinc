// A planet or moon as the web app shows it (bodies/litBodyShader.ts and its parts): its surface by
// what it is - dusty, icy, water with the Sun's glint, gas darker toward the edge -, relief, the
// clouds' and rings' shadows, twilight, the air at its limb, the lights of its cities.
uniform sampler2D map : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D night : source_color, hint_default_black, filter_linear_mipmap, repeat_enable;
uniform sampler2D clouds : source_color, hint_default_black, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D relief : hint_default_black, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D ring : source_color, hint_default_transparent, filter_linear_mipmap;
uniform vec3 tint = vec3(1.0);
uniform vec3 to_sun = vec3(0.0, 0.0, 1.0);
uniform vec3 air = vec3(0.0);
uniform float air_strength = 0.0;
uniform float relief_strength = 0.0;
uniform float drift = 0.0;
uniform float brightness = 1.0;
// Roughness, specular, how dusty, how much darker at the limb (surfaceMaterial.ts).
uniform vec4 surface = vec4(0.9, 0.0, 0.0, 0.0);
// Heights read from the map's own light and shade.
uniform float map_relief = 0.0;
// Roughness, specular, whether there is any; for water and for ice.
uniform vec3 ocean = vec3(0.0);
uniform vec3 ice = vec3(0.0);
uniform vec4 twilight = vec4(0.0);
uniform float cloud_shadow = 0.0;
// How much the unlit side has from elsewhere.
uniform float earthshine = 0.0;
uniform bool ringed = false;
// A moon's shadow on it: where its middle line runs (from this ball's middle, in its radii), how wide
// its core and its soft edge are (0: none).
uniform vec3 shadow_at = vec3(0.0);
uniform float shadow_core = 0.0;
uniform float shadow_edge = 0.0;
// Its parts' outlines, as the eclipse lesson names them: the core's red, the soft part's blue.
const vec3 CORE_LINE = vec3(1.0, 0.3, 0.2);
const vec3 EDGE_LINE = vec3(0.3, 0.6, 1.0);
const float LINE = 0.012;
const vec3 CITY = vec3(1.0, 0.72, 0.42);

// How many times finer than the map the wisps are that a cloud's edge gets from close by.
const float WISPS = 13.0;

// Two numbers (-0.5 to 0.5) that change smoothly from place to place, and are always the same there.
vec2 uneven(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = p - cell;
	f = f * f * (3.0 - 2.0 * f);
	vec4 xs = mod(vec4(cell.x, cell.x + 1.0, cell.x, cell.x + 1.0), 289.0);
	vec4 ys = mod(vec4(cell.yy, cell.yy + 1.0), 289.0);
	vec4 one = fract(sin(xs * 12.9898 + ys * 78.233) * 437.585);
	vec4 other = fract(one * 57.31 + xs * 0.617);
	vec4 share = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
	return vec2(dot(one, share), dot(other, share)) - 0.5;
}

// The map where one stands so low over it that its points would show as squares: a soft curve through
// them (a cubic B-spline out of four looks), their edges frayed.
vec3 ground_at(vec2 at, vec2 dx, vec2 dy, float near) {
	vec2 size = vec2(textureSize(map, 0));
	vec2 per_pixel = (abs(dx) + abs(dy)) * size;
	float wide = near * (1.0 - smoothstep(0.3, 0.8, max(per_pixel.x, per_pixel.y)));
	if (wide <= 0.0) {
		return textureGrad(map, at, dx, dy).rgb;
	}
	vec2 p = at * size;
	p += 2.0 * uneven(p * 0.83) + 0.9 * uneven(p * 3.7);
	vec2 cell = floor(p - 0.5) + 0.5;
	vec2 f = p - cell;
	vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
	vec2 w1 = 2.0 / 3.0 - f * f * (1.0 - 0.5 * f);
	vec2 w3 = f * f * f / 6.0;
	vec2 left = w0 + w1;
	vec2 low = (cell - 1.0 + w1 / left) / size;
	vec2 high = (cell + 1.0 + w3 / (1.0 - left)) / size;
	vec3 one = mix(textureLod(map, high, 0.0).rgb, textureLod(map, vec2(low.x, high.y), 0.0).rgb, left.x);
	vec3 other = mix(textureLod(map, vec2(high.x, low.y), 0.0).rgb, textureLod(map, low, 0.0).rgb, left.x);
	vec3 soft = mix(one, other, left.y);
	return wide >= 1.0 ? soft : mix(textureGrad(map, at, dx, dy).rgb, soft, wide);
}

// How thick the clouds are here. From low over them a point of the map is as wide as a hand held out:
// the map itself, much smaller, frays their edges.
float clouds_at(vec2 at, vec2 dx, vec2 dy, float near) {
	if (near <= 0.0) {
		return textureGrad(clouds, at, dx, dy).r;
	}
	float wisp = textureGrad(clouds, at * WISPS, dx * WISPS, dy * WISPS).r - 0.4;
	vec2 texel = 1.0 / vec2(textureSize(clouds, 0));
	float thick = textureGrad(clouds, at + vec2(wisp, -wisp) * texel * 2.0 * near, dx, dy).r;
	return clamp(thick + wisp * 3.0 * thick * (1.0 - thick) * near, 0.0, 1.0);
}

vec3 bumped(vec3 n, vec3 east, vec3 north, vec2 uv, vec2 dx, vec2 dy, float near) {
	if (relief_strength > 0.0) {
		vec2 texel = vec2(1.0 / 4096.0, 1.0 / 2048.0);
		float here = textureGrad(relief, uv, dx, dy).r;
		float e = textureGrad(relief, uv + vec2(texel.x, 0.0), dx, dy).r - here;
		float s = textureGrad(relief, uv + vec2(0.0, texel.y), dx, dy).r - here;
		// Drawn steeper than they are to show from afar; from low over them the slopes are softer.
		return normalize(n - relief_strength * mix(1.0, 0.45, near) * (east * e - north * s));
	}
	vec2 size = vec2(textureSize(map, 0));
	vec2 per_pixel = max(abs(dx) + abs(dy), vec2(1e-6)) * size;
	float level = clamp(log2(max(max(per_pixel.x, per_pixel.y), 1.0)), 0.0, 9.0);
	vec2 texel = exp2(level) / size;
	const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
	float here = dot(textureLod(map, uv, level).rgb, LUMA);
	float e = dot(textureLod(map, uv + vec2(texel.x, 0.0), level).rgb, LUMA) - here;
	float s = dot(textureLod(map, uv + vec2(0.0, texel.y), level).rgb, LUMA) - here;
	// Near the poles the map is drawn out: no relief there.
	float fade = smoothstep(0.0, 0.05, uv.y) * smoothstep(1.0, 0.95, uv.y);
	return normalize(n - (east * e - north * s) * exp2(-0.75 * level) * map_relief * 1.2 * fade);
}

float ring_shadow(vec3 n, vec3 pole) {
	float up = dot(to_sun, pole);
	float t = -dot(n, pole) / (abs(up) < 0.001 ? 0.001 : up);
	float r = length(n + to_sun * t);
	return t > 0.0 && r > 1.3 && r < 2.3 ? 1.0 - 0.85 * texture(ring, vec2(r - 1.3, 0.5)).a : 1.0;
}

float diffuse(vec3 n, vec3 v, float near) {
	float height = dot(n, to_sun);
	float matte = smoothstep(-0.12, 0.12, height) * (0.45 + 0.55 * max(height, 0.0));
	float lit = max(height, 0.0);
	float seen = max(dot(n, v), 0.0);
	float dusty = min(2.0 * lit / (lit + seen + 1e-4), 1.4) * smoothstep(-0.04, 0.06, height);
	// A full Moon is as bright at its edge as in the middle; low over it every slope has its own light.
	dusty = mix(dusty, lit * 1.7 + 0.02, near);
	return mix(matte, dusty, surface.z) * pow(max(seen, 1e-3), surface.w);
}

// The Sun's highlight: GGX with Schlick's Fresnel.
float highlight(vec3 n, vec3 v, float rough) {
	float height = dot(n, to_sun);
	if (height <= 0.0) {
		return 0.0;
	}
	vec3 between = normalize(to_sun + v);
	float alpha = max(rough * rough, 0.002);
	float a2 = alpha * alpha;
	float facing = max(dot(n, between), 0.0);
	float spread = facing * facing * (a2 - 1.0) + 1.0;
	float k = alpha * 0.5;
	float seen = max(dot(n, v), 1e-3);
	float visibility = 0.25 / ((height * (1.0 - k) + k) * (seen * (1.0 - k) + k));
	float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(v, between), 0.0), 5.0);
	return min(a2 / (PI * spread * spread) * visibility * fresnel * height, 6.0);
}

vec3 rim_glow(vec3 n, vec3 v, float sunlight) {
	float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
	float height = dot(n, to_sun);
	vec3 reddened = mix(air, twilight.rgb, step(0.001, twilight.a));
	vec3 backlit = reddened * pow(max(dot(-v, to_sun), 0.0), 6.0) * smoothstep(-0.25, 0.05, height) * 3.0;
	return (air * smoothstep(-0.1, 0.3, height) + backlit) * rim * air_strength * sunlight;
}

void fragment() {
	// Worked out at every pixel: what the vertices hand over can arrive wrong on the headset.
	vec3 here = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 out_way = normalize(here - MODEL_MATRIX[3].xyz);
	vec3 to_eye = CAMERA_POSITION_WORLD - here;
	// Where on the map, and how fast that runs from pixel to pixel; across the map's seam the
	// longitude is counted from the other side.
	vec3 own = transpose(mat3(normalize(MODEL_MATRIX[0].xyz), normalize(MODEL_MATRIX[1].xyz), normalize(MODEL_MATRIX[2].xyz))) * out_way;
	vec2 uv = vec2(atan(own.y, own.x) / TAU + 0.5, 0.5 - asin(clamp(own.z, -1.0, 1.0)) / PI);
	float other = fract(uv.x + 0.5);
	vec2 dx = dFdx(uv);
	vec2 dy = dFdy(uv);
	if (abs(dx.x) + abs(dy.x) > 0.5) {
		dx.x = dFdx(other);
		dy.x = dFdy(other);
	}
	// The north pole: the ball's own z.
	vec3 pole = normalize(MODEL_MATRIX[2].xyz);
	vec3 flat_way = out_way;
	vec3 v = normalize(to_eye);
	vec3 east = normalize(cross(pole, flat_way) + vec3(1e-5));
	vec3 north = cross(flat_way, east);
	float away = length(CAMERA_POSITION_WORLD - MODEL_MATRIX[3].xyz) / length(MODEL_MATRIX[0].xyz);
	float near = 1.0 - smoothstep(1.4, 1.9, away);
	// Heights read from a map stretched that wide are only stains.
	vec3 n = relief_strength > 0.0 || (map_relief > 0.0 && near < 1.0) ? bumped(flat_way, east, north, uv, dx, dy, near) : flat_way;
	float height = dot(flat_way, to_sun);
	float sunlight = ringed ? ring_shadow(flat_way, pole) : 1.0;
	vec3 outlines = vec3(0.0);
	if (shadow_edge > 0.0) {
		vec3 off = flat_way - shadow_at;
		off -= to_sun * dot(off, to_sun);
		sunlight *= mix(0.02, 1.0, smoothstep(shadow_core, shadow_edge, length(off)));
		vec2 from_line = abs(length(off) - vec2(shadow_core + LINE, shadow_edge));
		vec2 drawn = smoothstep(vec2(LINE), vec2(LINE * 0.4), from_line) * step(0.0, height);
		outlines = CORE_LINE * drawn.x + EDGE_LINE * drawn.y;
	}
	vec3 ground = ground_at(uv, dx, dy, near) * tint;
	vec2 sky = uv + vec2(drift, 0.0);
	float cover = 0.0;
	float shade = 0.0;
	if (cloud_shadow > 0.0) {
		cover = clouds_at(sky, dx, dy, near);
		if (height > -0.1) {
		// The clouds float over the ground: their shadows fall away from the Sun.
		vec3 lean = to_sun / max(height, 0.2) * 0.012;
		float north_by = dot(flat_way, pole);
		float wide = max(sqrt(1.0 - north_by * north_by), 0.2);
		shade = textureLod(clouds, sky + vec2(dot(lean, east) / wide / TAU, -dot(lean, north) / PI), 1.0).r * cloud_shadow;
		}
	}
	float strongest = max(ground.r, max(ground.g, ground.b));
	float grey = 1.0 - (strongest - min(ground.r, min(ground.g, ground.b))) / max(strongest, 1e-4);
	float water = ocean.z * smoothstep(0.02, 0.07, ground.b - ground.r);
	float frozen = ice.z * smoothstep(0.35, 0.6, dot(ground, vec3(0.2126, 0.7152, 0.0722))) * smoothstep(0.84, 0.94, grey) * (1.0 - water);
	vec2 finish = mix(mix(surface.xy, ice.xy, frozen), ocean.xy, water);
	float dusk = smoothstep(-0.06, 0.0, height) * (1.0 - smoothstep(0.0, 0.07, height));
	vec3 sun_color = mix(vec3(1.0), twilight.rgb, dusk * twilight.a);
	float reach = sunlight * (1.0 - shade);
	vec3 light = ground * diffuse(n, v, near) * reach;
	if (finish.y > 0.0 && height > 0.0) {
		light += vec3(highlight(n, v, finish.x) * finish.y * reach);
	}
	light = light * sun_color + ground * (0.015 + earthshine);
	// The clouds themselves, over the ground and its glint.
	float up_there = smoothstep(-0.15, 0.2, height) * (0.4 + 0.6 * max(height, 0.0));
	light = mix(light, vec3(0.97, 0.98, 1.0) * up_there * sun_color * sunlight, cover * 0.92);
	vec3 lamps = vec3(0.0);
	if (height < 0.03) {
		lamps = CITY * textureGrad(night, uv, dx * 0.5, dy * 0.5).r * (1.0 - smoothstep(-0.12, 0.03, height)) * (1.0 - 0.75 * cover) * 2.2;
	}
	// The glow at the limb is a look from afar: close by, the shell of air does it (air.gdshader).
	float far = smoothstep(1.5, 3.0, away);
	ALBEDO = light * brightness + rim_glow(flat_way, v, sunlight) * far + lamps + outlines;
}
