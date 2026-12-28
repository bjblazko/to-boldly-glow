class_name Orrery
extends Node3D
# The solar system as a hologram: the planets where they are today, or on their way through time, back
# or on. One can be picked. Their distances are true to each other - Neptune is far out beyond the
# deck - or drawn together, so that he is still in the room.

signal picked(id: String)
signal picked_small(id: String)

# How fast time runs (days a second), either way; from 2000 to 2060, as far as the planets are known here.
const PACES := [0.0, 5.0, 20.0, 60.0, 180.0]
const LAST_DAY := 60.0 * 365.25
# Faster than this the day would be a blur.
const BY_MONTHS := 10.0
const LINE := 0.004
# How many metres an AU is with true distances.
const AU := 0.45
# Names and lines are made for one who is so near (m); farther off they grow.
const READ_FROM := 2.6
# A planet nearer to the Sun than this, against how far off one is, goes without its name: else the
# inner ones' lie over each other.
const CROWDED := 0.05

# Whether distances are true: the same for all that is in the hologram.
static var far_apart := false

# Its place in PACES; below 0: back in time.
var pace := 0
var low_date := false
var _day := 0.0
var _date := Pane.label("", 0.05, true)
var _balls: Dictionary[String, Node3D] = {}
var _names: Dictionary[String, Writing] = {}
var _touches: Dictionary[String, Touchable] = {}
var _small := SmallBodies.new()


func _init(true_distances := false) -> void:
	far_apart = true_distances


# From astronomical units to metres in the room.
static func squeezed(place: Vector3) -> Vector3:
	if far_apart:
		return place * AU
	var au := place.length()
	return place / au * 0.8 * log(1.0 + 1.25 * au)


# As large as they are to each other (Jupiter 20 cm across), or drawn together. The Sun would fill the
# room: she is always shown smaller.
static func size_of(id: String) -> float:
	if id == "sun":
		return 0.055 if far_apart else 0.13
	if Words.true_sizes:
		return maxf(0.1 * Bodies.about(id).radiusKm / Bodies.about("jupiter").radiusKm, 0.0035)
	return 0.05 * pow(Bodies.about(id)["size"], 0.72)


func _ready() -> void:
	_day = Bodies.today()
	_ball("sun")
	for row: Dictionary in Skies.sky().orbits:
		_ball(row.id)
		add_child(line(_round(row.id), Color(0.3, 0.55, 0.85), 0.42))
	# Not where a probe's way is to be followed.
	_small.ways = not low_date
	_small.picked.connect(func(id: String) -> void: picked_small.emit(id))
	add_child(_small)
	_date.running = true
	_date.turned = Writing.Turned.WHOLLY
	_date.modulate = Color(0.75, 0.88, 1.0)
	add_child(_date)
	_set_out()


func _ball(id: String) -> void:
	var radius := size_of(id)
	var body := Bodies.make(id, radius, Vector3.UP, _day)
	add_child(body)
	_balls[id] = body
	var touch := Touchable.new()
	touch.ball(maxf(radius * 1.3, 0.055))
	body.add_child(touch)
	var name_line := Pane.label(Words.body(id), 0.034, true)
	name_line.turned = Writing.Turned.WHOLLY
	name_line.modulate.a = 0.75
	body.add_child(name_line)
	_names[id] = name_line
	_touches[id] = touch
	touch.found.connect(func(on: bool) -> void: _on_found(body, on))
	touch.chosen.connect(func() -> void: picked.emit(id))


# On the same day, at the same pace, as another was.
func take_after(other: Orrery) -> void:
	pace = other.pace
	show_day(other._day)


func _on_found(body: Node3D, on: bool) -> void:
	create_tween().set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK).tween_property(body, "scale", Vector3.ONE * (1.7 if on else 1.0), 0.25)


# A planet's round.
func _round(id: String) -> Array[Vector3]:
	var step := 0.0
	for row: Dictionary in Skies.sky().orbits:
		if row.id == id:
			step = row.step
	var places: Array[Vector3] = []
	# 2000 to 2060 holds no whole round of the outermost two; theirs start with the table and run on
	# past its end, where the export has them for this.
	var from := 0.0
	for i in 73:
		places.append(squeezed(Bodies.place(id, from + i * step)))
	return places


# A way round the Sun as a thin flat band of light.
static func line(through: Array[Vector3], color: Color, strength: float) -> MeshInstance3D:
	var places := PackedVector3Array()
	for at in through:
		var out := at.normalized() * LINE * 0.5 * maxf(1.0, at.length() / READ_FROM)
		places.append(at - out)
		places.append(at + out)
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = places
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLE_STRIP, arrays)
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/beam.gdshader")
	look.set_shader_parameter("color", color)
	look.set_shader_parameter("strength", strength)
	mesh.surface_set_material(0, look)
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


# As the planets stood on a day.
func show_day(day: float) -> void:
	_day = day
	_set_out()


# Later or earlier: a step faster that way, or slower the other.
func hasten(by: int) -> void:
	pace = clampi(pace + by, 1 - PACES.size(), PACES.size() - 1)
	_set_out()


func go_to_today() -> void:
	pace = 0
	show_day(Bodies.today())


# Names and the date stay as large and as far beside their bodies as they are seen from nearby.
func _keep_readable() -> void:
	var eyes := get_viewport().get_camera_3d().global_position
	follow(_date, global_position, 0.42 if not low_date else -0.32, eyes)
	for id: String in _names:
		var at := _balls[id].global_position
		_names[id].visible = id == "sun" or at.distance_to(global_position) > CROWDED * at.distance_to(eyes)
		widen(_touches[id], follow(_names[id], at, size_of(id) * 1.35, eyes, 0.03))


# What the rays hit grows, too - not every frame anew.
static func widen(touch: Touchable, grown: float) -> void:
	if absf(touch.scale.x / grown - 1.0) > 0.1:
		touch.scale = Vector3.ONE * grown


# Holds a line of writing over what is at `at` (`high` and, growing with the distance, `more` m), as
# large as if one stood nearby. Returns how much it has grown.
static func follow(line_of: Node3D, at: Vector3, high: float, eyes: Vector3, more := 0.0) -> float:
	var toward := eyes - at
	var grown := maxf(1.0, toward.length() / READ_FROM)
	var up := toward.cross(Vector3.UP.cross(toward)).normalized()
	line_of.global_position = at + up * ((high + more * grown) if more > 0.0 else high * grown)
	line_of.scale = Vector3.ONE * grown
	return grown


func _days_a_second() -> float:
	return signi(pace) * PACES[absi(pace)]


func _process(delta: float) -> void:
	_keep_readable()
	if pace == 0:
		return
	_day = clampf(_day + delta * _days_a_second(), 0.0, LAST_DAY)
	if _day in [0.0, LAST_DAY]:
		pace = 0
	_set_out()


func _set_out() -> void:
	for id: String in _balls:
		if id == "sun":
			continue
		var at := squeezed(Bodies.place(id, _day))
		_balls[id].position = at
		Bodies.light(_balls[id], -at.normalized())
	_small.show_day(_day)
	var date := Time.get_datetime_dict_from_unix_time(int(_day * 86400.0 + 946728000.0))
	var said := "%d.%d.%d" % [date.day, date.month, date.year] if Words.language == "de" else "%04d-%02d-%02d" % [date.year, date.month, date.day]
	if absf(_days_a_second()) > BY_MONTHS:
		said = "%02d.%d" % [date.month, date.year] if Words.language == "de" else "%04d-%02d" % [date.year, date.month]
	_date.text = Words.say("date") % said
