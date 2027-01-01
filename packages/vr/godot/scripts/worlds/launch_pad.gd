class_name LaunchPad
extends World
# Pad 39A on the morning of 16 July 1969: Apollo 11 on her launcher - to stand before, beside and,
# by the White Room, a hundred metres up - and her launch, on the measured climb, with the sound
# taking its time to come over.

const LAUNCHER_BOTTOM := 21.3
const HARDSTAND := 14.6
const DECK := LAUNCHER_BOTTOM + 8.43
const ARM := LAUNCHER_BOTTOM + 103.55
# The rocket's own base over the launcher's underside, and where the climb was measured on her.
const ROCKET_UP := 5.43
const MEASURED_AT := 91.5
const AZIMUTH := deg_to_rad(72.058)
const SOUND_SPEED := 343.0
const PUFFS := 130
const BY_THE_WIRE := 7
# By oneself: from the end of the countdown until she is out of sight.
const LAUNCH := {"from": -9.0, "to": 60.0}
# The arms' swing back: [from, to] seconds after liftoff.
const SWINGS := {"intertankArm": [-7.5, -3.0], "mast1": [0.6, 2.5], "mast2": [0.6, 2.5], "mast3": [0.6, 2.5], "cover1": [2.5, 4.0], "cover2": [2.5, 4.0], "cover3": [2.5, 4.0], "serviceArms": [0.3, 2.8], "damperArm": [0.3, 2.8]}

var _about: Dictionary
var _hinges: Dictionary
var _launcher: Node3D
var _rocket: Node3D
# The way out's; seen from farther off it would only flicker.
var _wire: Node3D
var _flame := MeshInstance3D.new()
var _smoke := MeshInstance3D.new()
var _smoke_look := ShaderMaterial.new()
var _noise := NoiseTexture2D.new()
# Seconds after liftoff; before the countdown: none.
var _get := -1000.0
var _roar := AudioStreamPlayer.new()
var _roar_from := -1.0


func _init() -> void:
	super()
	_about = JSON.parse_string(FileAccess.get_file_as_string("res://assets/launch.json"))
	_hinges = JSON.parse_string(FileAccess.get_file_as_string("res://assets/pad.json")).hinges
	ambience = ""
	pace = 3.0
	places = [
		{"at": Vector3(52.0, 0, 66.0), "facing": 322.0, "text": "launcher-whole"},
		{"at": Vector3(12.5, 0, 9.5), "facing": 307.0, "text": "launcher-platform", "floor": DECK, "pace": 1.5, "room": AABB(Vector3(9.5, 0, -7.0), Vector3(9.5, 400, 20.0))},
		{"at": Vector3(5.6, 0, -9.0), "facing": 214.0, "text": "launcher-crewArm", "floor": ARM, "pace": 1.2, "room": AABB(Vector3(4.6, 0, -16.5), Vector3(1.9, 400, 12.0))},
		{"at": Vector3(-215.0, 0, 330.0), "facing": 33.0, "text": "tour-launch", "floor": 0.0, "pace": 6.0},
		{"at": Vector3(78.0, 0, -92.0), "facing": 221.0, "text": "launcher-whole", "guided": true},
		_aloft(Vector3(31.0, 88.0, 8.0), 298.0),
		_aloft(Vector3(11.5, ARM + 2.4, 9.5), 318.0),
		_aloft(Vector3(-11.0, ARM - 0.5, -48.0), 28.0),
		_aloft(Vector3(62.0, HARDSTAND + 2.4, 84.0), 322.0),
	]


# Hanging in the air beside the tower, for the lesson on it.
func _aloft(at: Vector3, facing: float) -> Dictionary:
	return {"at": at, "facing": facing, "text": "launcher-whole", "guided": true, "moves": Moves.FLY}


func _ready() -> void:
	var to_sun := Skies.vector(_about.toSun)
	var fine := FastNoiseLite.new()
	fine.fractal_octaves = 5
	fine.frequency = 0.008
	_noise.noise = fine
	_noise.seamless = true
	_noise.width = 256
	_noise.height = 256
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/day_sky.gdshader")
	look.set_shader_parameter("to_sun", to_sun)
	look.set_shader_parameter("noise", _noise)
	add_child(Skies.lit_by(look, 0.85))
	var sun := Skies.sunlight(to_sun, 1.9, 200.0)
	# A point of the shadows' picture is a hand's width here: else they stripe what the Sun grazes.
	sun.shadow_bias = 0.15
	sun.shadow_normal_bias = 4.0
	add_child(sun)
	var land := PadLand.make(_noise)
	add_child(land)
	_launcher = model("launcher")
	var mound: Node3D = load("res://assets/pad.glb").instantiate()
	for mesh in mound.find_children("*", "MeshInstance3D", true, false):
		mesh.material_override = (land.mesh as PlaneMesh).material
		mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_launcher.add_child(mound)
	_wire = model("slidewire")
	_launcher.add_child(_wire)
	_launcher.position.y = LAUNCHER_BOTTOM
	_launcher.rotation.y = PI
	add_child(_launcher)
	_rocket = model("saturn")
	add_child(_rocket)
	_stand_rocket()
	_fire(to_sun)
	_roar.stream = load("res://assets/audio/roar.mp3")
	add_child(_roar)


func _fire(to_sun: Vector3) -> void:
	var cone := CylinderMesh.new()
	cone.top_radius = 4.6
	cone.bottom_radius = 9.0
	cone.height = 190.0
	cone.rings = 14
	cone.cap_top = false
	cone.cap_bottom = false
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/flame.gdshader")
	look.set_shader_parameter("noise", _noise)
	cone.material = look
	_flame.mesh = cone
	_flame.position.y = -95.0
	_flame.visible = false
	_flame.extra_cull_margin = 100.0
	_flame.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_rocket.add_child(_flame)
	_puffs(to_sun)


# The clouds, all decided beforehand: out of the trench north and south while she is held and rises,
# then behind her along her way.
func _puffs(to_sun: Vector3) -> void:
	_smoke_look.shader = load("res://shaders/smoke.gdshader")
	_smoke_look.set_shader_parameter("noise", _noise)
	_smoke_look.set_shader_parameter("to_sun", to_sun)
	var dice := RandomNumberGenerator.new()
	dice.seed = 11
	var data := PackedVector4Array()
	var from := PackedVector3Array()
	for i in PUFFS:
		var from_pad := i < PUFFS * 0.55
		var born := -6.5 + 17.0 * float(i) / (PUFFS * 0.55) if from_pad else 6.0 + 26.0 * float(i - PUFFS * 0.55) / (PUFFS * 0.45)
		var way := Vector2(dice.randf_range(-45, 45), (1.0 if dice.randf() < 0.55 else -1.0) * dice.randf_range(70, 230)) if from_pad else Vector2(dice.randf_range(-12, 12), dice.randf_range(-12, 12))
		from.append(Vector3(dice.randf_range(-7, 7), HARDSTAND - 6.0, signf(way.y) * 40.0) if from_pad else _place_at(born).origin + Vector3(0, -70, 0))
		data.append(Vector4(born, way.x, way.y, dice.randf_range(55, 105) if from_pad else dice.randf_range(30, 48)))
	_smoke.mesh = Swarm.of(data, from)
	_smoke.material_override = _smoke_look
	_smoke.custom_aabb = AABB(Vector3(-900, -50, -900), Vector3(1800, 4000, 1800))
	_smoke.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_smoke.visible = false
	add_child(_smoke)


# Where the rocket's base is so many seconds after liftoff, and how she stands.
func _place_at(seconds: float) -> Transform3D:
	var climb: Array = _about.climb
	var at := clampf(seconds * 2.0, 0.0, climb.size() - 1.001)
	var one: Array = climb[int(at)]
	var two: Array = climb[int(at) + 1]
	var u := at - int(at)
	var along := Vector3(sin(AZIMUTH), 0, -cos(AZIMUTH))
	var right := Vector3(cos(AZIMUTH), 0, sin(AZIMUTH))
	var moved: Vector3 = Vector3.UP * lerpf(one[0], two[0], u) + right * lerpf(one[1], two[1], u) + along * lerpf(one[2], two[2], u)
	var tipped := Basis(Vector3.UP.cross(along).normalized(), lerpf(one[3], two[3], u))
	var stood := Vector3(0, LAUNCHER_BOTTOM + ROCKET_UP, 0)
	var middle := Vector3(0, MEASURED_AT, 0)
	return Transform3D(tipped * Basis(Vector3.UP, PI), stood + moved + middle - tipped * middle)


func _stand_rocket() -> void:
	_rocket.transform = _place_at(0.0)


# The mound, the crawlerway's ramp and the trench under the launcher (the web app's launchPad.ts).
func floor_at(x: float, z: float) -> float:
	if places[place].has("floor") and places[place].floor > 0.0:
		return places[place].floor
	var north := -z
	var out := Vector2(maxf(absf(x) - 62.0, 0.0), maxf(maxf(-105.0 - north, north - 75.0), 0.0)).length()
	var ramp := HARDSTAND - (-105.0 - north) * 0.05 if absf(x) < 24.0 and north < -105.0 else 0.0
	return maxf(maxf(0.0, HARDSTAND - out / 3.5), ramp) + 0.02


func allowed(from: Vector3, to: Vector3) -> Vector3:
	if places[place].has("room"):
		return super(from, to)
	# On foot not into the flame trench.
	if places[place].get("moves", moves) == Moves.WALK and absf(to.x) < 10.0 and to.z > -47.0 and to.z < 97.0:
		return from
	return to.limit_length(1400.0)


func actions() -> Array[Dictionary]:
	if not station.is_empty():
		return []
	return [{"id": "launch", "label": Words.say("launch" if _get < -100.0 else "again")}]


func act(_id: String) -> void:
	takes.start([LAUNCH])


func arrive(index: int) -> void:
	_wire.visible = index == BY_THE_WIRE
	takes.stop()
	takes.take = {}
	_get = -1000.0
	_stand_rocket()
	_smoke.visible = false
	_burn()
	_swing()
	_hush_roar()


# On a tour one sees that something is about to happen, and when.
func caption() -> String:
	return Words.say("liftoff_in") % ceili(-_get) if not station.is_empty() and _get < 0.0 and _get > -100.0 else ""


func _hush_roar() -> void:
	_roar_from = -1.0
	_roar.stop()


func _process(_delta: float) -> void:
	if takes.take.is_empty():
		return
	if takes.get_now < _get:
		_hush_roar()
	_get = takes.get_now
	_roar.stream_paused = takes.held
	_rocket.transform = _place_at(_get)
	_rocket.visible = true
	_smoke.visible = true
	_burn()
	_swing()
	_smoke_look.set_shader_parameter("now", _get)
	_sound()


func _burn() -> void:
	var power := smoothstep(-6.4, -1.5, _get)
	_flame.visible = power > 0.0
	# Held down, the fire turns away in the trench; it grows long as she rises.
	var free := clampf((_rocket.position.y - LAUNCHER_BOTTOM - ROCKET_UP) / 160.0, 0.0, 1.0)
	_flame.scale = Vector3(1.0, lerpf(0.2, 1.0, free), 1.0)
	_flame.position.y = -95.0 * _flame.scale.y
	(_flame.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("power", power)
	_shine(power * (1.0 + 0.1 * sin(_get * 47.0) + 0.1 * sin(_get * 71.0)))


# The fire's light on the tower and the deck: worked out by craft.gdshader, far cheaper than a lamp.
func _shine(strength: float) -> void:
	var at := _rocket.global_position + Vector3(0, -12.0, 0)
	RenderingServer.global_shader_parameter_set("fire", Vector4(at.x, at.y, at.z, strength))


func _exit_tree() -> void:
	RenderingServer.global_shader_parameter_set("fire", Vector4.ZERO)


func _swing() -> void:
	for id: String in SWINGS:
		var node := _launcher.get_node_or_null(id) as Node3D
		if not node:
			continue
		var hinge: Dictionary = _hinges[id]
		var u := clampf((_get - SWINGS[id][0]) / (SWINGS[id][1] - SWINGS[id][0]), 0.0, 1.0)
		var turn := Basis(Skies.vector(hinge.axis).normalized(), hinge.angle * (1.0 - (1.0 - u) * (1.0 - u)))
		var pivot := Skies.vector(hinge.pivot)
		node.transform = Transform3D(turn, pivot - turn * pivot)


# The roar comes as late as sound needs, and the ground shakes in one's hands with it.
func _sound() -> void:
	var off := player.head.global_position.distance_to(_rocket.global_position)
	var heard := _get - off / SOUND_SPEED
	if heard > -6.4 and _roar_from < 0.0:
		_roar_from = 0.0
		_roar.play()
	if _roar_from < 0.0:
		return
	var loud := smoothstep(-6.4, -2.0, heard) * clampf(900.0 / maxf(off, 300.0), 0.0, 1.6)
	# Under the narrator only so loud that he is understood.
	_roar.volume_linear = clampf(loud * 0.7, 0.0, 1.0) * (0.3 if takes.is_quiet() else 1.0)
	if Engine.get_process_frames() % 6 == 0:
		for hand in player.hands:
			hand.shake(clampf(loud * 0.5, 0.0, 0.8), 0.1)


func flares_from() -> Vector3:
	return Skies.vector(_about.toSun)
