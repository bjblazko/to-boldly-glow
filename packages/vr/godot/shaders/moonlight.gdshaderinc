// How lunar dust throws sunlight back: far less like chalk than like the full Moon, whose rim is
// as bright as its middle (Lommel-Seeliger), and brightest looked at with the Sun behind one.
vec3 regolith_light(vec3 normal, vec3 light, vec3 view, vec3 light_color, float shadow) {
	float mu0 = clamp(dot(normal, light), 0.0, 1.0);
	float mu = clamp(dot(normal, view), 0.0, 1.0);
	float seeliger = mu0 / max(mu0 + mu, 0.05);
	float behind = clamp(dot(light, view), -1.0, 1.0);
	float surge = 0.75 + 0.35 * behind * behind * step(0.0, behind) + 0.45 * exp((behind - 1.0) * 60.0);
	return light_color * shadow * mix(mu0, seeliger * 0.5, 0.45) * surge;
}
