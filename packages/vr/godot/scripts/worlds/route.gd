class_name Route
extends World
# The Voyagers' real way through the solar system as a hologram one stands in, from one date to
# another; at its edge the bubble the solar wind blows.

const MIDDLE := Vector3(0, 0.75, 0)
const SECONDS := 22.0
const COLORS := {"voyager1": Color(1.0, 0.72, 0.35), "voyager2": Color(0.45, 0.95, 0.8)}
const HELIOPAUSE := 120.0
const SWAY := deg_to_rad(40.0)

var _planets := Orrery.new()
var _ways: Dictionary[String, Dictionary] = {}
var _bubble: Node3D
var _time := 0.0


func _init() -> void:
	super()
	ceiling = 4.0
	places = [{"at": Vector3(0, 0, 3.3), "facing": 0.0, "text": "voyager-interstellar"}]


func _ready() -> void:
	add_child(Skies.environment(Vector3.UP, 0.7, Color(0.08, 0.1, 0.16), Basis.IDENTITY, Color(0.05, 0.06, 0.08)))
	heavens.add_child(Skies.stars())
	add_child(Observatory.deck_plate(5.4))
	_planets.low_date = true
	_planets.position = MIDDLE
	add_child(_planets)
	# Not on a tour: a careless pull of the trigger would end it.
	_planets.picked.connect(func(id: String) -> void: if station.is_empty(): wants.emit("planets", PlanetVisit.index_of(id)))
	var probes: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/voyagers.json"))
	for id: String in probes:
		_add_probe(id, probes[id])
	_add_bubble()


func _add_probe(id: String, rows: Array) -> void:
	var points := PackedVector3Array()
	var days := PackedFloat32Array()
	for row: Array in rows:
		days.append(row[0])
		points.append(Orrery.squeezed(Vector3(row[1], row[2], row[3])))
	var way := Ways.gone(points, COLORS[id], 0.009)
	way.position = MIDDLE
	add_child(way)
	var light := Skies.glow(COLORS[id], 0.16, 1.8, 6.0)
	add_child(light)
	var line := Pane.label(Words.labels("probes")[id], 0.075, true)
	line.turned = Writing.Turned.WHOLLY
	line.modulate = COLORS[id]
	add_child(line)
	_ways[id] = {"points": points, "days": days, "way": way, "light": light, "line": line}


func _add_bubble() -> void:
	var ball := SphereMesh.new()
	ball.radius = Orrery.squeezed(Vector3.RIGHT * HELIOPAUSE).length()
	ball.height = ball.radius * 2.0
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/shell.gdshader")
	look.set_shader_parameter("color", Color(0.45, 0.4, 0.95))
	look.set_shader_parameter("strength", 0.09)
	look.set_shader_parameter("thin", 2.0)
	ball.material = look
	_bubble = MeshInstance3D.new()
	_bubble.mesh = ball
	_bubble.position = MIDDLE
	_bubble.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_bubble)
	var line := Pane.label(Words.labels("heliopause"), 0.12, true)
	line.turned = Writing.Turned.WHOLLY
	line.modulate = Color(0.75, 0.72, 1.0)
	line.position = Vector3(1.3, 1.75, -3.1)
	_bubble.add_child(line)


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	var flat := Vector2(to.x, to.z).limit_length(5.0)
	return Vector3(flat.x, to.y, flat.y)


func flies_to(_index: int, then: Dictionary) -> bool:
	return not then.is_empty() and _bubble.visible == (then.stage.get("view", "") == "heliosphere")


func fly(index: int) -> void:
	arrive(index)
	landed.emit()


static func _day(date: String) -> float:
	return (Time.get_unix_time_from_datetime_string(date + "T00:00:00") - 946728000.0) / 86400.0


func arrive(_index: int) -> void:
	_time = 0.0
	# On a tour one goes slowly round it, to and fro: its writing stays to be read.
	carried_round = null if station.is_empty() else MIDDLE
	carried_sway = SWAY
	var told := stage()
	_bubble.visible = told.get("view", "") == "heliosphere"
	# The bubble is seen from outside.
	places[0].at = Vector3(0, 0, 4.9 if _bubble.visible else 3.3)
	var shown: Array = told["probes"] if told.get("probes") else COLORS.keys()
	for id: String in _ways:
		for what: String in ["way", "light", "line"]:
			_ways[id][what].visible = id in shown
	_set_out()


func _process(delta: float) -> void:
	_time += delta
	_set_out()


func _set_out() -> void:
	var told := stage()
	var from := _day(told.get("from", "1977-08-20"))
	var to := _day(told.get("to", "2026-11-15"))
	# Once along, then a while at its end, and again.
	var share := clampf(fmod(_time, SECONDS + 8.0) / SECONDS, 0.0, 1.0)
	var day := lerpf(from, to, smoothstep(0.0, 1.0, share))
	_planets.show_day(day)
	for id: String in _ways:
		_set_probe(_ways[id], from, day)


func _set_probe(one: Dictionary, from: float, day: float) -> void:
	var last: int = one.days.size() - 1
	var at := _along(one.days, day)
	var i := mini(int(at), last - 1)
	var place: Vector3 = MIDDLE + one.points[i].lerp(one.points[i + 1], at - i)
	one.light.position = place
	one.line.position = place + Vector3(0, 0.09, 0)
	one.way.material_override.set_shader_parameter("until", at / last)
	one.way.material_override.set_shader_parameter("from", _along(one.days, from) / last)


static func _along(days: PackedFloat32Array, day: float) -> float:
	var after := days.bsearch(day)
	if after <= 0:
		return 0.0
	if after >= days.size():
		return days.size() - 1.0
	return after - 1.0 + (day - days[after - 1]) / (days[after] - days[after - 1])
