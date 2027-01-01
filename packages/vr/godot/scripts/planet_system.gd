class_name PlanetSystem
# A planet with its moons and their names, as the grand tour shows it.


# What is written beside the worlds, and Earth to compare: the grand tour hides it (Words.tour_names).
const NAMES := "names"


# The planet in the middle ("body"), its `radius` (m) kept as a meta.
static func make(id: String, radius: float, to_sun: Vector3, day: float) -> Node3D:
	var whole := Node3D.new()
	whole.set_meta("radius", radius)
	var body := Bodies.make(id, radius, to_sun, day)
	body.name = "body"
	whole.add_child(body)
	for moon: Dictionary in Bodies.moons_of(id):
		whole.add_child(_moon(moon, Bodies.about(id), radius, to_sun, day))
	return whole


# A moon where it is that day: truly as far off and as large as it is to its planet, or drawn closer.
static func _moon(moon: Dictionary, planet: Dictionary, radius: float, to_sun: Vector3, day: float) -> Node3D:
	var scale_to: float = radius / planet["size"]
	var own: float = maxf(radius * moon.radiusKm / planet.radiusKm, radius * 0.015) if Words.true_sizes else moon["size"] * scale_to
	var ball := Bodies.make(moon.id, own, to_sun, day)
	var off: float = radius * moon.orbitKm / planet.radiusKm if Words.true_sizes else moon.orbit * scale_to
	ball.position = Bodies.moon_way(moon, day) * off
	# Far off its name has to be larger to be read.
	ball.add_child(_name(Words.body(moon.id), maxf(radius, off * 0.22), own))
	return ball


static func _name(said: String, radius: float, own: float) -> Writing:
	var line := Pane.label(said, radius * 0.07, true)
	line.turned = Writing.Turned.WHOLLY
	line.position.y = own * 1.2 + radius * 0.06
	line.modulate.a = 0.7
	line.add_to_group(NAMES)
	return line


# The planet as it stands in the sky of its moon, truly as wide: `far` m off.
static func parent_of(moon: Dictionary, far: float, to_sun: Vector3, day: float) -> Node3D:
	var planet: String = moon.parent
	var ball := Bodies.make(planet, far * Bodies.about(planet).radiusKm / moon.orbitKm, to_sun, day)
	ball.position = -Bodies.moon_way(moon, day) * far
	return ball


# A day on which the planet stands in the sky ahead of one who looks at its moon, a little aside.
static func day_with_parent(moon: Dictionary, toward: Basis) -> float:
	var ahead := (-toward.z * 0.7 + toward.x * 0.7).normalized()
	var from := Bodies.today()
	var best := from
	for step in 96:
		var day: float = from + moon.days * step / 96.0
		if -Bodies.moon_way(moon, day).dot(ahead) > -Bodies.moon_way(moon, best).dot(ahead):
			best = day
	return best


# Earth (`own` m), to see how large the giants are. `toward`: the axes of one who looks at the planet, z
# toward oneself.
static func earth_beside(radius: float, own: float, toward: Basis, to_sun: Vector3, day: float) -> Node3D:
	var ball := Bodies.make("earth", own, to_sun, day)
	ball.add_to_group(NAMES)
	ball.position = toward * Vector3(radius * 1.05, -radius * 0.95, radius * 0.45)
	ball.add_child(_name(Words.say("earth_beside"), maxf(radius, 160.0) * 0.8, own))
	return ball


# Today, or the next day on which no moon stands between the planet and one who looks at it from there
# - before Earth one on which the Moon stands beside her.
static func clear_day(id: String, from: Vector3) -> float:
	var day := Bodies.today()
	for tries in 60:
		if Bodies.moons_of(id).all(func(moon: Dictionary) -> bool: return _stands_well(moon, day, from)):
			return day
		day += 0.5
	return Bodies.today()


static func _stands_well(moon: Dictionary, day: float, from: Vector3) -> bool:
	var toward := Bodies.moon_way(moon, day).dot(from)
	return toward > -0.93 and toward < -0.82 if moon.id == "moon" else toward < 0.75
