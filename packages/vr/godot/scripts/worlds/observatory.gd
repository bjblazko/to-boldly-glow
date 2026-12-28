class_name Observatory
extends World
# Where one starts: a glass deck high above Earth, where the menu hangs. Once it is closed deck and
# Earth sink away and one flies freely round today's solar system, a hologram among the stars.

const DECK := 5.4
const EARTH := 1000.0
const HOLOGRAM := Vector3(0, 0.88, 0)
# How far one may fly from its middle (m): past Neptune, whichever way his distance is drawn.
const REACH := 19.0
const REACH_COMPACT := 7.0
# As fast as one is far off (a second), within limits (m/s): slow among the inner planets.
const PACE := 0.55
const SLOWEST := 0.7
const FASTEST := 5.0
const EYES := 1.6
# How deep Earth sinks (in her radii), and how long she takes.
const SUNK := Vector3(0, -1.6, 0)
const SINK_SECONDS := 1.6
# Where Earth's middle is from the deck, in its radii: its edge lies a little under the horizon ahead.
const EARTH_AT := Vector3(0, -1.22, -0.73)
const TO_SUN := Vector3(0.62, 0.28, -0.73)

var _earth: Node3D
# The deck and Earth under it, wherever one is when the menu opens.
var _balcony := Node3D.new()
var _planets: Orrery
var _day := 0.0
var _sinking: Tween


func _init() -> void:
	super()
	Pane.over = false
	moves = Moves.FLY
	places = [{"at": Vector3(0, EYES, 2.6), "facing": 0.0, "text": "welcome"}]


func _ready() -> void:
	var to_sun := TO_SUN.normalized()
	add_child(Skies.environment(to_sun, 0.7, Color(0.1, 0.17, 0.3), Basis.IDENTITY, Color(0.05, 0.06, 0.08)))
	add_child(Skies.sunlight(to_sun, 1.7))
	# The models' own light, from over one's shoulder.
	add_child(Skies.sunlight(Vector3(-0.3, 0.6, 0.75).normalized(), 1.5))
	heavens.add_child(Skies.stars())
	var sun := Skies.glow(Color(1.0, 0.93, 0.8), 700.0, 1.6, 7.0)
	sun.position = to_sun * 3500.0
	heavens.add_child(sun)
	_day = Bodies.today()
	_earth = Bodies.make("earth", EARTH, to_sun, _day)
	_earth.position = EARTH_AT * EARTH
	_balcony.add_child(_earth)
	_balcony.add_child(deck_plate(DECK))
	_balcony.hide()
	add_child(_balcony)
	_set_up_planets()


func _set_up_planets() -> void:
	_planets = Orrery.new(Words.true_sizes)
	_planets.position = HOLOGRAM
	_planets.picked.connect(_on_picked)
	_planets.picked_small.connect(_on_picked_small)
	add_child(_planets)


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	return HOLOGRAM + (to - HOLOGRAM).limit_length(REACH if Orrery.far_apart else REACH_COMPACT)


# A round floor of dark glass with rings of light in it, Earth showing through.
static func deck_plate(radius: float) -> MeshInstance3D:
	var disc := PlaneMesh.new()
	disc.size = Vector2.ONE * radius * 2.0
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/deck.gdshader")
	look.set_shader_parameter("radius", radius)
	disc.material = look
	var node := MeshInstance3D.new()
	node.mesh = disc
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


func actions() -> Array[Dictionary]:
	return [
		{"id": "earlier", "label": Words.say("earlier")},
		{"id": "now", "label": Words.say("now")},
		{"id": "later", "label": Words.say("later")},
		{"id": "sizes", "label": Words.say("true_sizes" if Words.true_sizes else "compact_sizes")},
	]


func act(id: String) -> void:
	match id:
		"earlier":
			_planets.hasten(-1)
		"later":
			_planets.hasten(1)
		"now":
			_planets.go_to_today()
		"sizes":
			Words.true_sizes = not Words.true_sizes
			Words.keep_settings()
			resize()


# Made anew at the scale chosen now.
func resize() -> void:
	var before := _planets
	_set_up_planets()
	_planets.take_after(before)
	_planets.visible = before.visible
	_planets.process_mode = before.process_mode
	before.queue_free()


func _on_picked(id: String) -> void:
	says.emit({"key": "planet-" + id, "do": [{"label": Words.say("fly_there"), "do": func() -> void: wants.emit("planets", PlanetVisit.index_of(id))}]})


func _on_picked_small(id: String) -> void:
	var comet := CometVisit.index_of(id)
	var ways := [{"label": Words.say("fly_there"), "do": func() -> void: wants.emit("comets", comet)}] if comet >= 0 else []
	says.emit({"key": "small-" + id, "do": ways})


func _process(delta: float) -> void:
	# Earth turns under one, two hundred times as fast as she does.
	_day += delta * 200.0 / 86400.0
	Bodies.turn(_earth, _day)
	places[0].pace = clampf(player.head.global_position.distance_to(HOLOGRAM) * PACE, SLOWEST, FASTEST)


func menu_open(on: bool) -> void:
	_planets.visible = not on
	_planets.process_mode = Node.PROCESS_MODE_DISABLED if on else Node.PROCESS_MODE_INHERIT
	_show_earth(on)


func _show_earth(on: bool) -> void:
	if _sinking:
		_sinking.kill()
	if on:
		_balcony.global_position = player.head.global_position + Vector3.DOWN * EYES
		_balcony.show()
	_sinking = create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT if on else Tween.EASE_IN)
	_sinking.tween_property(_earth, "position", (EARTH_AT if on else EARTH_AT + SUNK) * EARTH, SINK_SECONDS)
	if not on:
		_sinking.tween_callback(_balcony.hide)


func flares_from() -> Vector3:
	return TO_SUN


func covers() -> Array[Vector4]:
	if not _balcony.visible:
		return []
	return [Vector4(_earth.global_position.x, _earth.global_position.y, _earth.global_position.z, EARTH)]
