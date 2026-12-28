class_name VoyagerFlight
extends World
# Beside Voyager at her full size, 13 metres of boom and all; her golden record close enough to read.
# Behind her Jupiter, Saturn, or nothing but stars.

# How large the planets stand behind her (m, 1900 m away).
const BIG := {"earth": 420.0, "jupiter": 520.0, "saturn": 330.0}
# How long a planet takes to come and to go by (s).
const PASSING := 8.0
# While one looks at it a planet goes by (radians a second), and turns (its days a second).
const DRIFT := deg_to_rad(0.15)
const TURNING := 600.0 / 86400.0
const TO_SUN := Vector3(-0.55, 0.5, 0.67)

var _probe: Node3D
var _behind: Node3D
var _day := Bodies.today()
var _coming: Tween
# Till one is there: the planet is near enough to be told about.
var _nearing: Tween
var _sun: MeshInstance3D
var _twin: Node3D
var _face: ShaderMaterial
var _disc: MeshInstance3D


func _init() -> void:
	super()
	moves = Moves.FLY
	pace = 2.5
	places = [
		{"at": Vector3(3.6, 1.4, 7.2), "facing": -28.0, "text": "voyager-on-board", "behind": ""},
		{"at": Vector3(1.75, 0.02, 0.05), "facing": 270.0, "text": "voyager-golden-record", "behind": "", "pace": 0.6},
		{"at": Vector3(8.0, 2.0, 5.5), "facing": -55.0, "text": "voyager-jupiter", "behind": "jupiter"},
		{"at": Vector3(-5.5, 1.0, 8.5), "facing": 30.0, "text": "voyager-saturn", "behind": "saturn"},
		{"at": Vector3(5.0, 3.0, 8.5), "facing": -30.0, "text": "voyager-pale-blue-dot", "behind": "dot"},
		{"at": Vector3(-6.5, 2.5, 7.0), "facing": 42.0, "text": "voyager-interstellar", "behind": ""},
		{"at": Vector3(6.6, 1.6, 7.6), "facing": -41.0, "text": "voyager-on-board", "behind": "", "guided": true},
	]


func _ready() -> void:
	var to_sun := TO_SUN.normalized()
	add_child(Skies.environment(to_sun, 2.6, Color(0.05, 0.05, 0.06), Basis.IDENTITY, Color(0.035, 0.04, 0.05)))
	add_child(Skies.sunlight(to_sun, 3.4, 30.0))
	heavens.add_child(Skies.stars())
	_sun = Skies.glow(Color(1.0, 0.95, 0.85), 110.0, 1.8, 8.0)
	_sun.position = to_sun * 3500.0
	heavens.add_child(_sun)
	_probe = model("voyager")
	add_child(_probe)
	_record()


# The record's cover as the photograph shows it, on the probe's own plain disc.
func _record() -> void:
	var disc := MeshInstance3D.new()
	var face := QuadMesh.new()
	face.size = Vector2.ONE * 0.3048
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/record.gdshader")
	look.set_shader_parameter("picture", load("res://assets/textures/record-cover.jpg"))
	face.material = look
	disc.mesh = face
	disc.rotation.y = PI / 2.0
	disc.position = Vector3(0.975, 0.0, 0.0)
	disc.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_probe.add_child(disc)
	_face = look
	_disc = disc


func arrive(index: int) -> void:
	for under_way: Tween in [_coming, _nearing]:
		if under_way:
			under_way.kill()
	if _behind:
		_behind.queue_free()
		_behind = null
	var spot := places[index]
	var way := Vector3(sin(deg_to_rad(spot.facing)), 0.06, -cos(deg_to_rad(spot.facing))).normalized()
	var set_up := stage()
	carried_round = Vector3.ZERO if index == 6 else null
	carried_sway = deg_to_rad(34.0)
	_face.set_shader_parameter("picture", load("res://assets/textures/record-%s.jpg" % set_up.get("side", "cover")))
	_shrink_sun(set_up.get("au", 1.0))
	_add_twin(set_up.get("twin", false))
	var behind: String = set_up.get("behind", spot.behind)
	match behind:
		"earth", "jupiter", "saturn", "uranus", "neptune":
			_behind = Bodies.make(behind, BIG.get(behind, 360.0), TO_SUN.normalized())
			# On a tour over the dish, between what there is to read and the photo.
			_behind.position = way.rotated(Vector3.UP, -0.32) * 1900.0 + Vector3(0, 90, 0) if station.is_empty() else way.rotated(Vector3.UP, 0.02) * 1900.0 + Vector3(0, 620, 0)
		"dot":
			# Earth from six billion kilometres: a point of light.
			_behind = Skies.glow(Color(0.55, 0.75, 1.0), 26.0, 1.5, 7.0)
			_behind.position = way.rotated(Vector3.UP, -0.2) * 3400.0 + Vector3(0, 420, 0)
	if _behind:
		heavens.add_child(_behind)


# On a tour the probe stays before one and the planets come by.
func flies_to(index: int, then: Dictionary) -> bool:
	return index == 6 and place == 6 and not then.is_empty()


func fly(_index: int) -> void:
	var old := _behind
	_behind = null
	if old:
		var leaving := create_tween().set_parallel()
		leaving.tween_property(old, "position", old.position.rotated(Vector3.UP, 1.9) * 0.8, PASSING).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
		leaving.chain().tween_callback(old.queue_free)
	arrive(6)
	if _behind:
		var there := _behind.position
		_behind.position = there * 1.7 + Vector3(0, -260, 0)
		_behind.scale = Vector3.ONE * 0.012
		_coming = create_tween().set_parallel().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
		_coming.tween_property(_behind, "position", there, PASSING)
		_coming.tween_property(_behind, "scale", Vector3.ONE, PASSING)
	_nearing = create_tween()
	_nearing.tween_interval(PASSING * 0.6)
	_nearing.tween_callback(landed.emit)


func flares_from() -> Vector3:
	return TO_SUN


# Out there the Sun is but a very bright star.
func _shrink_sun(au: float) -> void:
	_sun.scale = Vector3.ONE * lerpf(110.0, 34.0, clampf(log(maxf(au, 1.0)) / log(120.0), 0.0, 1.0))


func _add_twin(on: bool) -> void:
	if on and not _twin:
		_twin = model("voyager")
		_twin.position = Vector3(-16.0, 5.0, -38.0)
		_twin.rotation = Vector3(0.2, 0.7, 0.1)
		add_child(_twin)
	if _twin:
		_twin.visible = on


func _process(delta: float) -> void:
	if _behind and _behind.has_meta("id"):
		_day += delta * TURNING
		Bodies.turn(_behind, _day)
		if not (_coming and _coming.is_running()):
			_behind.position = _behind.position.rotated(Vector3.UP, delta * DRIFT)
	if stage().get("spinning", false):
		# As it is played: 16 2/3 turns a minute.
		_disc.rotate_object_local(Vector3.BACK, -delta * TAU / 3.6)


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	var r := to.length()
	return to if r < 0.01 else to / r * clampf(r, 1.15, 26.0)
