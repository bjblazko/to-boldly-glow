class_name Kepler
# Where a small body is on its way round the Sun (AU, the ecliptic lying flat, its north up), from
# its orbit's elements (small.json); the web app's keplerOrbit.ts.

const GAUSS := 0.01720209895


static func place(orbit: Dictionary, day: float) -> Vector3:
	return at_anomaly(orbit, _anomaly(orbit, day))


# Which way it is going (a unit vector).
static func heading(orbit: Dictionary, day: float) -> Vector3:
	var at := _anomaly(orbit, day)
	var e: float = orbit.eccentricity
	return _turned(orbit, -sin(at), sqrt(1.0 - e * e) * cos(at)).normalized()


# Kepler's equation, by Newton's way.
static func _anomaly(orbit: Dictionary, day: float) -> float:
	var e: float = orbit.eccentricity
	var mean := wrapf(GAUSS / pow(orbit.semiMajorAxisAu, 1.5) * (day - orbit.perihelionDaysSinceJ2000), -PI, PI)
	var at := mean + signf(mean) * 0.85 * e
	for i in 50:
		var step := (at - e * sin(at) - mean) / (1.0 - e * cos(at))
		at -= step
		if absf(step) < 1e-10:
			break
	return at


static func at_anomaly(orbit: Dictionary, at: float) -> Vector3:
	var a: float = orbit.semiMajorAxisAu
	var e: float = orbit.eccentricity
	return _turned(orbit, a * (cos(at) - e), a * sqrt(1.0 - e * e) * sin(at))


static func _turned(orbit: Dictionary, x: float, y: float) -> Vector3:
	var w := deg_to_rad(orbit.perihelionArgumentDegrees)
	var i := deg_to_rad(orbit.inclinationDegrees)
	var node := deg_to_rad(orbit.ascendingNodeDegrees)
	var along := Vector2(x, y).rotated(w)
	var tilted := cos(i) * along.y
	return Vector3(cos(node) * along.x - sin(node) * tilted, sin(i) * along.y, -(sin(node) * along.x + cos(node) * tilted))
