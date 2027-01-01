shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled;

// The northern and southern lights as the web app has them (earthAurora/auroraShader.ts): curtains
// round the magnetic poles on the night side, followed through the glowing layer sheet by sheet.
// (The web app takes even steps with a random start at every pixel: such noise glitters in a headset,
// all the more where it draws the edges of the view coarser.)
uniform vec3 to_sun = vec3(0.0, 0.0, 1.0);
const float SHELL = 1.065;
// 80.8 degrees north, 72.6 west: the ball's x runs through longitude 0, y through 90 east.
const vec3 MAGNETIC = vec3(0.04781, -0.15257, 0.98714);
const int SHEETS = 5;
const float EDGES[6] = {0.0145, 0.018, 0.023, 0.03, 0.043, 0.065};

// After Dave Hoskins, "Hash without Sine" (MIT, shadertoy.com/view/4djSRW).
float hash(vec2 p) {
	vec2 q = fract(p * vec2(0.1031, 0.1030));
	q += dot(q, q.yx + 33.33);
	return fract((q.x + q.y) * q.x);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 t = fract(p);
	vec2 u = t * t * (3.0 - 2.0 * t);
	return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), u.x), u.y);
}

vec3 glow(vec3 here, vec3 sun, float height, float activity) {
	float along = dot(here, MAGNETIC);
	if (abs(along) < 0.79) {
		return vec3(0.0);
	}
	vec3 pole = MAGNETIC * sign(along);
	float colatitude = acos(min(abs(along), 1.0));
	vec3 midnight = normalize(-sun + dot(sun, pole) * pole);
	float local = atan(dot(here, cross(pole, midnight)), dot(here, midnight));
	float late = 0.5 + 0.5 * cos(local);
	float width = radians(2.0 + 1.5 * late);
	float side = sign(along) * 3.0;
	float sway = noise(vec2(local * 2.5 + TIME * 0.02, side)) - 0.5;
	float folds = noise(vec2(local * 14.0 + TIME * 0.07, side + 1.5)) - 0.5;
	float middle = radians(19.0 + 4.0 * cos(local)) * (1.0 + 0.2 * (activity - 0.5)) + (1.6 * sway + 0.6 * folds) * width;
	float off = (colatitude - middle) / width;
	float rays = 0.3 + 0.7 * noise(vec2(local * 140.0 + TIME * 0.3, colatitude * 30.0));
	float green = smoothstep(0.0145, 0.0175, height) * exp(-max(height - 0.0175, 0.0) / 0.01);
	float over = (height - 0.038) / 0.014;
	float foot = (height - 0.0155) / 0.002;
	vec3 light = vec3(0.22, 1.0, 0.42) * green + vec3(1.0, 0.16, 0.22) * 0.18 * exp(-over * over) + vec3(0.85, 0.3, 0.9) * 0.12 * exp(-foot * foot);
	return light * exp(-off * off) * rays * late * (0.3 + activity);
}

vec3 lit(vec3 point, vec3 sun, float activity) {
	float high = length(point);
	vec3 up = point / high;
	float dark = 1.0 - smoothstep(-0.12, 0.08, dot(up, sun));
	return dark > 0.0 ? glow(up, sun, high - 1.0, activity) * dark : vec3(0.0);
}

void fragment() {
	// All in the ball's own frame, its radius 1.
	mat3 frame = mat3(MODEL_MATRIX);
	float size = length(frame[0]) / SHELL;
	mat3 back = transpose(mat3(normalize(frame[0]), normalize(frame[1]), normalize(frame[2])));
	vec3 middle = MODEL_MATRIX[3].xyz;
	vec3 eye = back * (CAMERA_POSITION_WORLD - middle) / size;
	vec3 sun = back * to_sun;
	vec3 at = back * ((INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz - middle) / size;
	// On the day side there is nothing to follow.
	if (dot(normalize(at), sun) > 0.45) {
		discard;
	}
	vec3 ray = normalize(at - eye);
	float b = dot(eye, ray);
	float rest = b * b - dot(eye, eye);
	float shell = rest + SHELL * SHELL;
	if (shell <= 0.0) {
		discard;
	}
	float activity = clamp(0.55 + 0.25 * sin(TIME / 97.0) + 0.2 * sin(TIME / 23.0 + 1.3) * max(0.0, sin(TIME / 41.0)), 0.15, 1.0);
	// Behind the ball one sees nothing; past its edge every sheet is met twice.
	bool past = rest + 1.0 <= 0.0 || -b < 0.0;
	vec3 light = vec3(0.0);
	float outer = sqrt(shell);
	for (int i = SHEETS - 1; i >= 0; i--) {
		float low = 1.0 + EDGES[i];
		float inner = sqrt(max(rest + low * low, 0.0));
		light += lit(eye + ray * max(-b - (inner + outer) * 0.5, 0.0), sun, activity) * (outer - inner);
		if (past) {
			light += lit(eye + ray * (-b + (inner + outer) * 0.5), sun, activity) * (outer - inner);
		}
		outer = inner;
	}
	light *= 38.0;
	ALBEDO = light / (1.0 + 0.25 * max(light.g, 0.0));
}
