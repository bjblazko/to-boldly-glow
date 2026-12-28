class_name Tranquility
extends World
# Tranquility Base: the ground, Eagle and her cockpit, and the sky. What goes on there - the landing,
# the moonwalk, the liftoff - are takes on the mission's clock (Takes), as the station asks for.

# Eagle's own body and the crew keep one off (m).
const EAGLE_CLEAR := 2.3
const EAGLE_FLOOR := 3.66
# The first boot's print (GET, s): before it the ground is untouched.
const FIRST_PRINT := 393860.0
# The place in the cockpit from which the landing's alarm is seen, and where Earth then was: before the
# windows, a little to the Commander's side (in Eagle's frame).
const COCKPIT := 8
# And the one at the Commander's window, for the liftoff.
const WINDOW := 9
const EARTH_AHEAD := Vector3(0.3, 0.02, 1.0)
const MESSAGES := ["radioSurface", "radioDesolation", "radioPresident"]

var about: Dictionary
var _heights: PackedFloat32Array
var _eagle: Node3D
var _flight: EagleFlight
var _walkers := Moonwalkers.new()
var _ground_look := ShaderMaterial.new()
var _cabin: Node3D
var _dsky: Dsky
var _land := Node3D.new()
var _rock_look: ShaderMaterial
var _sun: DirectionalLight3D
# In flight, seen from the cockpit: down to the landing, high over the ground; or up from it.
var _aboard := false
var _radio := AudioStreamPlayer.new()


func _init() -> void:
	super()
	about = JSON.parse_string(FileAccess.get_file_as_string("res://assets/site.json"))
	_heights = FileAccess.get_file_as_bytes("res://assets/walk-heights.bin").to_float32_array()
	gravity = 1.62
	ambience = ""
	places = [
		# Between where Eagle comes from (east) and where she sets down.
		{"at": Vector3(-14.0, 0, -24.0), "facing": 118.0, "text": "tour-landing"},
		{"at": Vector3(-13.6, 0, -9.0), "facing": 138.0, "text": "tour-flag"},
		{"at": Vector3(-8.6, 0, 2.6), "facing": 47.0, "text": "tour-firstStep"},
		{"at": Vector3(7.0, 0, -5.5), "facing": 235.0, "text": "eagle-whole"},
		_cabin_place(Vector3(0.0, 1.6, 0.55), "eagle-inside"),
		_cabin_place(Vector3(0.5, 1.62, 0.9), "eagle-panels"),
		{"at": Vector3(-10.0, 0, 30.5), "facing": 18.0, "text": "tour-experiments", "guided": true},
		{"at": Vector3(-9.5, 0, 3.6), "facing": 43.0, "text": "tour-moonwalk", "guided": true},
		_cabin_place(Vector3(0.26, 1.4, 0.68), "tour-landing").merged({"guided": true}),
		_cabin_place(Vector3(0.58, 1.5, 0.92), "eagle-panels").merged({"guided": true, "facing": 262.0}, true),
	]


# A place in the cockpit, given as Eagle has it (x to the Commander's side, y over the floor, z ahead).
func _cabin_place(eyes: Vector3, text: String) -> Dictionary:
	var stands := Basis(Vector3.UP, about.eagleYaw)
	var at := stands * Vector3(eyes.x, eyes.y + EAGLE_FLOOR, eyes.z)
	return {"at": at, "facing": 270.0, "text": text, "moves": Moves.FLOAT, "pace": 0.5, "room": AABB(Vector3(-1.4, 4.4, -0.75), Vector3(1.7, 1.15, 1.5))}


func _ready() -> void:
	_light()
	add_child(_land)
	takes.begun.connect(_on_take)
	_ground()
	_eagle = model("eagle")
	_flight = EagleFlight.new(_eagle, about.eagleYaw)
	add_child(_flight)
	_walkers.add([model("armstrong", true), model("aldrin", true)], model("items", true))
	add_child(_walkers)
	_sky()
	add_child(_radio)


# The ground's height at a place (m; x east, z south), between the grid's points.
func height_at(x: float, z: float) -> float:
	var points := int(about.walk.points)
	var half := (points - 1) / 2.0
	var column := clampf(x / about.walk.spacing + half, 0.0, points - 1.001)
	var row := clampf(z / about.walk.spacing + half, 0.0, points - 1.001)
	var c := int(column)
	var r := int(row)
	var top := lerpf(_heights[r * points + c], _heights[r * points + c + 1], column - c)
	var bottom := lerpf(_heights[(r + 1) * points + c], _heights[(r + 1) * points + c + 1], column - c)
	return lerpf(top, bottom, row - r)


func floor_at(x: float, z: float) -> float:
	return height_at(x, z)


# Out of Eagle and off the crew's toes, and where the ground is finely made; in the cockpit, within it.
func allowed(from: Vector3, to: Vector3) -> Vector3:
	if places[place].has("room"):
		return super(from, to)
	var flat := Vector3(to.x, 0, to.z)
	if flat.length() < EAGLE_CLEAR:
		flat = flat.normalized() * EAGLE_CLEAR if flat.length() > 0.01 else Vector3(-EAGLE_CLEAR, 0, 0)
	for one in _walkers.stand:
		var off := flat - Vector3(one.x, 0, one.z)
		if off.length() < 0.6 and off.length() > 0.001:
			flat = Vector3(one.x, 0, one.z) + off.normalized() * 0.6
	flat = flat.limit_length(45.0)
	return Vector3(flat.x, to.y, flat.z)


func _light() -> void:
	var to_sun := Skies.vector(about.toSun)
	_sun = Skies.sunlight(to_sun, 2.4, 34.0)
	add_child(_sun)
	add_child(Skies.environment(to_sun, 1.5, Color(0.3, 0.29, 0.27), Skies.columns(about.skyAxes)))


func _ground() -> void:
	var look := _ground_look
	look.shader = load("res://shaders/ground.gdshader")
	look.set_shader_parameter("photo", load("res://assets/textures/tranquility-albedo.jpg"))
	look.set_shader_parameter("grain", load("res://assets/textures/regolith-slopes.png"))
	look.set_shader_parameter("prints", load("res://assets/textures/footprints.png"))
	_show_prints(true)
	_rock_look = look.duplicate() as ShaderMaterial
	_rock_look.set_shader_parameter("slant", 1.0)
	for file: String in ["ground", "rocks", "rocks-far", "pebbles"]:
		var model: Node3D = load("res://assets/%s.glb" % file).instantiate()
		for mesh in model.find_children("*", "MeshInstance3D", true, false):
			mesh.material_override = look if file == "ground" else _rock_look
			# The ground's own shadows are worked out beforehand; a pebble's is not worth its price.
			if file != "rocks":
				mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_land.add_child(model)


func _show_prints(on: bool) -> void:
	_ground_look.set_shader_parameter("prints_at", Vector3(about.prints.east if on else 1e6, about.prints.north, about.prints.size))


# The cockpit, made when one first goes in: lit by its own lamps, not by the Sun outside.
func _open_cabin() -> void:
	_cabin = model("eagle-cabin")
	_eagle.add_child(_cabin)
	var up := Vector3(0, EAGLE_FLOOR, 0)
	Materials.light_cabin(_cabin, [[Vector3(0.45, 1.95, 0.75) + up, Color(1.0, 0.8, 0.58), 0.9], [Vector3(-0.45, 1.95, 0.75) + up, Color(0.95, 0.92, 0.88), 0.45], [Vector3(0, 0.3, 0.2) + up, Color(0.5, 0.75, 1.0), 0.35]], 2.8, Color(0.2, 0.193, 0.18))


func arrive(index: int) -> void:
	_radio.stop()
	_fly_aboard(false)
	var inside := places[index].has("room")
	if inside and not _cabin:
		_open_cabin()
	if _cabin:
		_cabin.visible = inside
	# From inside, the outer skin would stand in the windows.
	for mesh in _ascent_meshes():
		mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if inside else GeometryInstance3D.SHADOW_CASTING_SETTING_ON


# From the ground into the cockpit and back, as the take has it.
func _on_take() -> void:
	var inside: bool = takes.take.get("inside", false)
	if inside == _aboard:
		return
	var up := takes.get_now > EagleFlight.LANDED
	place = (WINDOW if up else COCKPIT) if inside else 0
	arrive(place)
	_fly_aboard(inside)
	placed.emit()


func _fly_aboard(on: bool) -> void:
	_aboard = on
	_drop_ground(Transform3D.IDENTITY)
	var braking := on and takes.get_now < EagleFlight.LANDED
	_land.visible = not braking
	_walkers.visible = not braking
	if braking:
		_brake()
	elif _dsky:
		_dsky.visible = false


# On the way down, Earth before the windows, no ground near.
func _brake() -> void:
	var ahead := (Basis(Vector3.UP, about.eagleYaw) * EARTH_AHEAD).normalized()
	heavens.basis = Basis(Quaternion(Skies.vector(about.toEarth).normalized(), ahead))
	if not _dsky:
		_dsky = Dsky.new()
		_eagle.add_child(_dsky)
	_dsky.visible = true


# The ground - with all on it, the sky and the Sun's light - as it lies under a cockpit that stays.
func _drop_ground(to: Transform3D) -> void:
	_land.transform = to
	_walkers.transform = to
	heavens.basis = to.basis
	_sun.basis = to.basis * Basis.looking_at(-Skies.vector(about.toSun))
	for look: ShaderMaterial in [_ground_look, _rock_look]:
		look.set_shader_parameter("home", to.affine_inverse())


func _ascent_meshes() -> Array:
	var ascent := _flight.ascent
	return [ascent] if ascent is MeshInstance3D else ascent.find_children("*", "MeshInstance3D", true, false)


# By oneself the flag is put up and saluted, over and over.
func ready_at(_index: int) -> void:
	if station.is_empty():
		takes.start(about.takes.always, 0.0, true)
	elif stage().get("takes", []).is_empty():
		takes.show_still(about.takes.always[1])


func actions() -> Array[Dictionary]:
	if not station.is_empty():
		return []
	var can: Array[Dictionary] = [{"id": "radio", "label": Words.say("radio")}]
	if not places[place].has("room"):
		can.append({"id": "landing", "label": Words.say("landing")})
		can.append({"id": "liftoff", "label": Words.say("liftoff")})
	return can


func act(id: String) -> void:
	_radio.stop()
	if id == "radio":
		_radio.stream = load("res://assets/audio/%s.mp3" % MESSAGES.pick_random())
		_radio.play()
	else:
		takes.start(about.takes[id])


func _process(_delta: float) -> void:
	if _aboard and takes.get_now > EagleFlight.LANDED:
		_drop_ground(_flight.rise_aboard(takes.get_now))
		_walkers.show_at(takes)
		_walkers.topple(_flight.blown)
	elif _aboard:
		_flight.rest()
		_dsky.show_at(takes.get_now)
	elif not takes.take.is_empty():
		_flight.show_at(takes.get_now)
		_walkers.show_at(takes)
		_walkers.topple(_flight.blown)
		_show_prints(takes.get_now > FIRST_PRINT)


func _sky() -> void:
	heavens.add_child(Skies.stars(Skies.columns(about.skyAxes)))
	var ball := SphereMesh.new()
	ball.radius = Skies.FAR * 0.97 * sin(about.earthRadius)
	ball.height = ball.radius * 2.0
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/earth.gdshader")
	look.set_shader_parameter("map", load("res://assets/textures/earth.jpg"))
	look.set_shader_parameter("clouds", load("res://assets/textures/clouds.jpg"))
	look.set_shader_parameter("axes", Skies.columns(about.earthAxes))
	look.set_shader_parameter("to_sun", Skies.vector(about.toSun))
	ball.material = look
	var earth := MeshInstance3D.new()
	earth.mesh = ball
	earth.position = Skies.vector(about.toEarth) * Skies.FAR * 0.97
	earth.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	heavens.add_child(earth)


# Not in the cockpit; and Eagle may stand before it.
func flares_from() -> Vector3:
	return Vector3.ZERO if places[place].has("room") else Skies.vector(about.toSun)


func covers() -> Array[Vector4]:
	return [Vector4(_eagle.position.x, _eagle.position.y + 3.6, _eagle.position.z, 2.4)]
