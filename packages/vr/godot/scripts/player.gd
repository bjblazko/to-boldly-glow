class_name Player
extends XROrigin3D
# The one wearing the headset: walks about the room and with the left stick, turns in steps with
# the right one, is taken from place to place with B or Y, and hears about each with A or X.

# Where one can be taken: where one stands (x east, z south), where one looks (degrees from north
# to east), how high over the ground, and the clip about it.
const PLACES := [
	{"at": Vector2(-13.0, 3.4), "facing": 62.0, "over": 0.0, "clip": "eagle"},
	{"at": Vector2(-11.3, -1.2), "facing": 33.0, "over": 0.0, "clip": "flag"},
	{"at": Vector2(-6.4, 0.9), "facing": 62.0, "over": 0.0, "clip": "ladder"},
	{"at": Vector2(7.0, -5.5), "facing": 235.0, "over": 0.0, "clip": "landing"},
]
const PACE := 1.5
const TURN := deg_to_rad(30.0)
const HELP := "Linker Stick: gehen\nRechter Stick: drehen\nA / X: Erzählung\nB / Y: nächster Ort"

var site: Site
var head := XRCamera3D.new()
var place := -1
var _hands: Array[XRController3D] = []
var _voice := AudioStreamPlayer.new()
var _veil := ShaderMaterial.new()
var _veil_mesh := MeshInstance3D.new()
var _shade: Node3D
var _over := 0.0
var _may_turn := true


func _ready() -> void:
	head.near = 0.05
	head.far = 4500.0
	add_child(head)
	add_child(_voice)
	_add_veil()
	_add_hands()
	_add_shadow()


func _add_veil() -> void:
	_veil.shader = load("res://shaders/fade.gdshader")
	_veil.render_priority = 127
	var quad := QuadMesh.new()
	quad.material = _veil
	_veil_mesh.mesh = quad
	_veil_mesh.visible = false
	_veil_mesh.extra_cull_margin = 16000.0
	_veil_mesh.position.z = -1.0
	_veil_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	head.add_child(_veil_mesh)


func _add_hands() -> void:
	for side in ["left", "right"]:
		var hand := XRController3D.new()
		hand.tracker = side + "_hand"
		hand.pose = "grip"
		var model: Node3D = load("res://assets/hands.glb").instantiate()
		for part in model.get_children():
			if part.name != side:
				part.free()
		Materials.dress(model, true)
		hand.add_child(model)
		hand.button_pressed.connect(_on_button)
		hand.profile_changed.connect(func(role: String) -> void: print("TBG controller ", role))
		add_child(hand)
		_hands.append(hand)
	var help := Label3D.new()
	help.text = HELP
	help.font_size = 40
	help.pixel_size = 0.0006
	help.position = Vector3(0.0, 0.14, -0.05)
	help.rotation.x = deg_to_rad(-35.0)
	help.no_depth_test = false
	_hands[0].add_child(help)
	get_tree().create_timer(40.0).timeout.connect(help.queue_free)


# One's own shadow on the ground: a man in a suit.
func _add_shadow() -> void:
	_shade = load("res://assets/armstrong.glb").instantiate()
	for part in _shade.find_children("*", "MeshInstance3D", true, false):
		part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	_shade.top_level = true
	add_child(_shade)


func go_to(index: int, fade := true) -> void:
	place = index % PLACES.size()
	if fade:
		await _fade(1.0)
	var spot: Dictionary = PLACES[place]
	_over = spot.over
	# Turn first, so that the head, wherever it is in the room, looks the right way.
	rotation.y = 0.0
	rotation.y = -deg_to_rad(spot.facing) - _head_yaw()
	var off := head.global_position - global_position
	global_position = Vector3(spot.at.x - off.x, 0.0, spot.at.y - off.z)
	_stand()
	_tell()
	if fade:
		await _fade(0.0)


func _head_yaw() -> float:
	var ahead := -head.transform.basis.z
	return atan2(-ahead.x, -ahead.z)


func _fade(to: float) -> void:
	_veil_mesh.visible = true
	var tween := create_tween()
	tween.tween_method(func(amount: float) -> void: _veil.set_shader_parameter("amount", amount), 1.0 - to, to, 0.25)
	await tween.finished
	_veil_mesh.visible = to > 0.0


func _tell() -> void:
	_voice.stream = load("res://assets/audio/%s.mp3" % PLACES[place].clip)
	_voice.play()


func _on_button(button: String) -> void:
	print("TBG button ", button)
	match button:
		"ax_button":
			if _voice.playing:
				_voice.stop()
			else:
				_tell()
		"by_button":
			go_to(place + 1)


func _process(delta: float) -> void:
	_walk(_hands[0].get_vector2("primary") if _hands[0].get_is_active() else Vector2.ZERO, delta)
	_turn(_hands[1].get_vector2("primary").x if _hands[1].get_is_active() else 0.0)
	_stand()


func _walk(stick: Vector2, delta: float) -> void:
	if stick.length() < 0.15:
		return
	var ahead := -head.global_basis.z
	ahead = Vector3(ahead.x, 0, ahead.z).normalized()
	var move := (ahead * stick.y + ahead.cross(Vector3.UP) * stick.x) * PACE * delta
	var from := head.global_position
	var to := site.allowed(from + move)
	global_position += Vector3(to.x - from.x, 0, to.z - from.z)


func _turn(stick: float) -> void:
	if absf(stick) < 0.4:
		_may_turn = true
	elif _may_turn and absf(stick) > 0.7:
		_may_turn = false
		# About the head, not about the room's middle.
		var pivot := head.global_position
		var turn := Basis(Vector3.UP, -signf(stick) * TURN)
		global_transform = Transform3D(turn * global_basis, pivot + turn * (global_position - pivot))


# On the ground under the head, wherever that is.
func _stand() -> void:
	var here := head.global_position
	var ground := site.height_at(here.x, here.z)
	global_position.y = ground + _over
	site.heavens.global_position = head.global_position
	_shade.global_transform = Transform3D(Basis(Vector3.UP, rotation.y + _head_yaw() + PI), Vector3(here.x, ground, here.z) + head.global_basis.z * 0.12)
