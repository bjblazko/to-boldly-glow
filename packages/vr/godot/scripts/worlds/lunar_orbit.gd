class_name LunarOrbit
extends World
# In orbit round the Moon: outside Columbia with Eagle nearby, on Columbia's couch as she flew, and
# in the cabin as the Smithsonian scanned it. Columbia flies nose first: her +Y ahead (north here),
# her +Z - where the crew's heads were - up. On a tour, what flew at that hour of the mission
# (OrbitCast).

const MOON := 1300.0
const HEIGHT := 130.0
# Columbia's period round her (s; 110 km up).
const MOON_ROUND := 7125.0
# The place made for the stop of the tour on board one is at.
const AT_STOP := 9
# How her cabin lies when one is on a couch, facing her nose; upright one stands in her instead.
const LYING := Basis(Vector3.RIGHT, Vector3(0, 0, -1), Vector3.UP)
const TO_SUN := Vector3(0.8, 0.42, 0.42)

var _moon: Node3D
var _columbia: Node3D
var _cabins: Dictionary[String, Node3D] = {}
var _sun: DirectionalLight3D
var _day := 0.0
var _outside := Node3D.new()
var _far_earth: Node3D
var _low_earth: Node3D
var _cast: OrbitCast
var _stop: CabinStop


func _init() -> void:
	super()
	moves = Moves.FLY
	pace = 3.0
	places = [
		{"at": Vector3(7.5, 1.8, 1.0), "facing": -58.0, "text": "columbia-whole", "cabin": ""},
		_couch(Vector3(0, 8.42, 0.78), "columbia-inside", "columbia-cabin"),
		_couch(Vector3(-0.52, 8.5, 0.78), "columbia-panels", "columbia-cabin"),
		_couch(Vector3(0.05, 8.5, 0.55), "columbia-today", "columbia-today"),
		{"at": Vector3(16.0, -2.6, -4.0), "facing": -68.0, "text": "columbia-whole", "cabin": "", "guided": true, "round": Vector3(0, 0, -11.0)},
		{"at": Vector3(34.0, -3.6, 6.0), "facing": -76.0, "text": "columbia-whole", "cabin": "", "guided": true, "round": Vector3(0, 0, 3)},
		{"at": Vector3(92.0, -7.0, 52.0), "facing": -78.0, "text": "columbia-whole", "cabin": "", "guided": true, "round": Vector3(0, 0, 34)},
		# The film's: from behind as the stages part, and close by.
		{"at": Vector3(38.0, 10.0, 112.0), "facing": -26.0, "text": "columbia-whole", "cabin": "", "guided": true, "round": Vector3(0, 0, 34)},
		{"at": Vector3(26.0, 6.0, 52.0), "facing": -42.0, "text": "columbia-whole", "cabin": "", "guided": true, "round": Vector3(0, 0, 20)},
		_couch(Vector3(0, 8.42, 0.78), "columbia-inside", "columbia-cabin").merged({"guided": true}),
	]


# From Columbia's own frame to the world's.
static func _turned(v: Vector3) -> Vector3:
	return Vector3(v.x, v.z, -v.y)


func _couch(eyes: Vector3, text: String, cabin: String) -> Dictionary:
	var low := Vector3(-0.8, -0.35, -9.3)
	return {"at": _turned(eyes), "facing": 0.0, "text": text, "cabin": cabin, "moves": Moves.FLOAT, "pace": 0.4, "room": AABB(low, Vector3(1.6, 1.45, 1.3))}


func _ready() -> void:
	var to_sun := TO_SUN.normalized()
	add_child(Skies.environment(to_sun, 1.0, Color(0.32, 0.31, 0.29), Basis.IDENTITY, Color(0.02, 0.02, 0.025)))
	_sun = Skies.sunlight(to_sun, 2.3, 40.0)
	add_child(_sun)
	heavens.add_child(Skies.stars())
	_day = Bodies.today()
	_moon = Bodies.make("moon", MOON, to_sun, _day)
	_moon.position.y = -MOON - HEIGHT
	add_child(_moon)
	# Earth just over the Moon's edge ahead, as big as Collins saw her.
	var earth := Bodies.make("earth", 3400.0 * sin(deg_to_rad(1.6)), to_sun)
	earth.position = Vector3(-0.5, -0.31, -0.85).normalized() * 3400.0
	heavens.add_child(earth)
	_far_earth = earth
	_columbia = model("columbia")
	_columbia.rotation.x = -PI / 2.0
	_outside.add_child(_columbia)
	var eagle := model("eagle")
	eagle.position = Vector3(-5.0, 0.8, -19.0)
	eagle.rotation = Vector3(deg_to_rad(8.0), deg_to_rad(205.0), deg_to_rad(4.0))
	eagle.name = "eagle"
	_outside.add_child(eagle)
	add_child(_outside)


func arrive(index: int) -> void:
	if _stop:
		# Out of her at once: her lamps are set anew for all that is in her.
		_stop.get_parent().remove_child(_stop)
		_stop.queue_free()
		_stop = null
	var lies := LYING
	if stage().has("stop"):
		_stop = CabinStop.new(stage().stop)
		lies = Basis.IDENTITY if stage().stop.upright else LYING
		places[AT_STOP].merge(_stop.place(lies), true)
	var cabin: String = places[index].cabin
	if cabin != "" and not _cabins.has(cabin):
		_open(cabin)
	for name_of: String in _cabins:
		_cabins[name_of].visible = name_of == cabin
	if cabin != "" and _cabins[cabin].basis != lies:
		_cabins[cabin].basis = lies
		_light_cabin(cabin)
	if _stop:
		_cabins[cabin].add_child(_stop)
	var flies: bool = not stage().get("takes", []).is_empty()
	if flies and not _cast:
		_cast = OrbitCast.new(model("orbit-cast"))
		add_child(_cast)
	if _cast:
		_cast.visible = flies
	_columbia.visible = cabin == "" and not flies
	_set_up(stage(), flies)
	carried_round = places[index].get("round", Vector3(0, 0, -6.0)) if cabin == "" and not station.is_empty() else null


# Over the Moon or Earth, or far from both; Eagle beside Columbia or not there.
func _set_up(as_told: Dictionary, flies: bool) -> void:
	var under: String = as_told.get("under", "moon")
	_moon.visible = under == "moon"
	if under == "earth" and not _low_earth:
		_low_earth = Bodies.make("earth", MOON, TO_SUN.normalized(), _day)
		_low_earth.position.y = -MOON * 1.03
		add_child(_low_earth)
	if _low_earth:
		_low_earth.visible = under == "earth"
	_far_earth.visible = under != "earth"
	var eagle: Node3D = _outside.get_node("eagle")
	eagle.visible = not flies and as_told.get("eagle", "") != "none"


func _open(cabin: String) -> void:
	var made := model(cabin)
	made.basis = LYING
	add_child(made)
	_cabins[cabin] = made
	_light_cabin(cabin)


func _light_cabin(cabin: String) -> void:
	var more := 1.5 if cabin == "columbia-today" else 1.0
	Materials.light_cabin(_cabins[cabin], [[Vector3(-0.5, 8.6, 0.42), Color(1.0, 0.8, 0.58), 0.8 * more], [Vector3(0.5, 8.6, 0.42), Color(0.95, 0.92, 0.88), 0.5 * more], [Vector3(0, 8.45, -0.6), Color(0.5, 0.75, 1.0), 0.4 * more]], 2.6, Color(0.22, 0.213, 0.2))


func allowed(from: Vector3, to: Vector3) -> Vector3:
	if places[place].has("room"):
		return super(from, to)
	# Round Columbia, not through her: she lies along z, 11 m long and 4 m across.
	var along := clampf(to.z, -12.5, 0.5)
	var off := to - Vector3(0, 0, along)
	if off.length() < 2.6:
		off = off.normalized() * 2.6 if off.length() > 0.01 else Vector3(2.6, 0, 0)
	return (Vector3(0, 0, along) + off).limit_length(maxf(60.0, from.length()))


func _process(delta: float) -> void:
	# The Moon goes by under one, as fast as it did: a round in just under two hours.
	_moon.rotate_x(delta * TAU / MOON_ROUND)
	_outside.get_node("eagle").rotate_y(delta * 0.03)
	if _low_earth:
		_low_earth.rotate_x(delta * TAU / 5400.0)
	if _cast and _cast.visible:
		_cast.show_at(takes)


func flares_from() -> Vector3:
	return TO_SUN if places[place].cabin == "" else Vector3.ZERO


func covers() -> Array[Vector4]:
	return [Vector4(_moon.global_position.x, _moon.global_position.y, _moon.global_position.z, MOON)]
