class_name Sizes
extends World
# The planets side by side at one scale, Earth half a metre across, and the Sun a wall of fire
# behind them, 55 metres across. One walks along them on a long deck, or is taken along by the lesson.

const PER_KM := 0.25 / 6371.0
const GAP := 0.9
const IDS := ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]
const EYES := 1.5
const GLIDE_SECONDS := 6.0
# How far from the row one sees it whole (m).
const FROM_AFAR := 13.0
# How far out of the row they go to change places (m).
const ASIDE := 3.0
# One is taken along in a bow, as far out as this (m) on a long way: past the giants, not into them.
const BOW := 4.0

var _long := 0.0
var _balls: Dictionary[String, Node3D] = {}
var _said: Dictionary[String, Writing] = {}
# Where along the row each comes from and goes to (m), and how much of the way is done.
var _from := {}
var _to := {}
var _share := 1.0
var _seconds := GLIDE_SECONDS
var _from_here := Vector3.ZERO


func _init() -> void:
	super()
	ceiling = 4.0
	pace = 2.2
	var x := 0.0
	var at := {}
	for id: String in IDS:
		var r := _radius(id)
		x += _room(id)
		at[id] = x
		x += _room(id) + GAP
	_long = x
	places = [{"at": Vector3(at.earth, 0, 1.9), "facing": 10.0, "text": "sizes"}]
	for id: String in IDS:
		places.append({"at": Vector3(at[id], 0, _before(id)), "facing": 0.0, "text": "planet-" + id})
	set_meta("at", at)


static func _radius(id: String) -> float:
	return Bodies.about(id).radiusKm * PER_KM


func _ready() -> void:
	var to_sun := Vector3(-0.35, 0.35, 0.87).normalized()
	add_child(Skies.environment(to_sun, 0.6, Color(0.2, 0.12, 0.06)))
	heavens.add_child(Skies.stars())
	var at: Dictionary = get_meta("at")
	for id: String in IDS:
		var r := _radius(id)
		var ball := Bodies.make(id, r, to_sun)
		ball.position = Vector3(at[id], maxf(EYES, r * 0.72), -r * 0.3)
		add_child(ball)
		var said := Pane.label("%s  ·  %s km" % [Words.body(id), _spaced(int(Bodies.about(id).radiusKm * 2.0))], 0.06, true)
		said.position = Vector3(at[id], 0.22, r * 0.95 + 0.35)
		said.rotation.x = deg_to_rad(-40.0)
		add_child(said)
		_balls[id] = ball
		_said[id] = said
	var sun := Bodies.make("sun", Bodies.about("sun").radiusKm * PER_KM, to_sun)
	sun.position = Vector3(_long * 0.42, 6.0, -62.0)
	add_child(sun)
	_floor()


# How far before a planet one stands: Saturn's rings are to be seen whole.
static func _before(id: String) -> float:
	return _radius(id) * (3.4 if id == "saturn" else 1.15) + 1.1


# Half the width it takes in the row (m).
static func _room(id: String) -> float:
	return _radius(id) * (2.35 if id == "saturn" else 1.0)


func arrive(_index: int) -> void:
	_share = 1.0
	_line_up()
	_set_out()


# From chapter to chapter one glides along the row, and the planets change places before one's eyes.
func flies_to(index: int, then: Dictionary) -> bool:
	return index == 0 and place == 0 and not then.is_empty()


func fly(_index: int) -> void:
	for id: String in IDS:
		_from[id] = _balls[id].position.x
	_line_up()
	_from_here = player.head.global_position
	var way := Vector2(places[0].at.x - _from_here.x, places[0].at.z - _from_here.z).length()
	_seconds = clampf(way * 0.4, 2.5, GLIDE_SECONDS)
	_share = 0.0


# Lined up as the lesson has them: by mass, by the length of their day ...
func _line_up() -> void:
	var notes: Dictionary = stage().get("notes", {})
	var x := 0.0
	for id: String in stage().get("order", IDS):
		x += _room(id)
		_to[id] = x
		x += _room(id) + GAP
		_said[id].text = "%s  ·  %s" % [Words.body(id), notes.get(id, "%s km" % _spaced(int(Bodies.about(id).radiusKm * 2.0)))]
	if station.is_empty():
		return
	var to: String = stage().get("planet", "")
	places[0].at = Vector3(_to[to], 0, _before(to)) if to != "" else Vector3(_long * 0.5, 0, FROM_AFAR)
	places[0].facing = 0.0


# Who goes to the right passes before the others, who goes to the left behind them.
func _set_out() -> void:
	var on := smoothstep(0.0, 1.0, _share)
	for id: String in IDS:
		var way: float = _to[id] - _from.get(id, _to[id])
		var x: float = _to[id] - way * (1.0 - on)
		_balls[id].position.x = x
		_balls[id].position.z = -_radius(id) * 0.3 + signf(way) * ASIDE * sin(PI * on)
		_said[id].position.x = x


# How far one has been taken along (m) at a share of the way.
func _along(on: float) -> Vector3:
	var way: Vector3 = places[0].at - _from_here
	return Vector3(way.x * on, 0, way.z * on + minf(BOW, absf(way.x) * 0.3) * sin(PI * on))


func _process(delta: float) -> void:
	if _share >= 1.0:
		return
	var before := smoothstep(0.0, 1.0, _share)
	_share = minf(1.0, _share + delta / _seconds)
	_set_out()
	if not player.taken_over:
		player.global_position += _along(smoothstep(0.0, 1.0, _share)) - _along(before)
	if _share >= 1.0:
		landed.emit()


func _floor() -> void:
	var plate := PlaneMesh.new()
	plate.size = Vector2(_long + 8.0, 26.0)
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/walkway.gdshader")
	look.set_shader_parameter("size", plate.size)
	plate.material = look
	var node := MeshInstance3D.new()
	node.mesh = plate
	node.position = Vector3(_long / 2.0, 0, 3.0)
	add_child(node)


# 142984 as 142 984.
static func _spaced(number: int) -> String:
	var digits := str(number)
	return digits if digits.length() < 4 else digits.left(-3) + " " + digits.right(3)


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	return Vector3(clampf(to.x, -3.5, _long + 3.5), to.y, clampf(to.z, -8.0, 14.0))
