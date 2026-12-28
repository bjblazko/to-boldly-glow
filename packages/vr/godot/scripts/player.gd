class_name Player
extends XROrigin3D
# The one who is here: head and hands, moving as the world has it - on foot, floating, flying -,
# turned in steps, jumping and throwing stones where things fall slowly. Without a headset (flat.gd)
# the same player is moved by fingers.

const VEIL_SECONDS := 0.25
const TURN := deg_to_rad(30.0)
const JUMP := 2.2
# Whose eyes are lower than this over the floor (m) - it is measured wrongly, or one sits on it - gets
# eyes as high as a standing one's.
const LOWEST_EYES := 0.8
const EYES := 1.6
# How fast one rises from a deck, against walking there.
const RISE := 0.6
# Round what a tour shows: radians a second, and how softly it begins (s).
const CARRY_PACE := deg_to_rad(3.2)
const CARRY_EASE := 6.0

signal menu_wanted
signal next_wanted
signal tale_wanted

var world: World
var head := XRCamera3D.new()
var hands: Array[Hand] = []
# Moved from outside (flat.gd): the left stick, up and down.
var stick := Vector2.ZERO
var rise := 0.0
var flare := Flare.new()
var _veil := ShaderMaterial.new()
# How closed it is (0 to 1), and is to be.
var _veiled := 0.0
var _veil_to := 0.0
var _veil_mesh := MeshInstance3D.new()
var _shade: Node3D
var _may_turn := true
# How high over the ground a jump has one, and how fast one goes up.
var _over := 0.0
var _up := 0.0
var _lift := 0.0
var _speed := Vector3.ZERO
# How long one has been carried (s).
var _carried := 0.0
# One has moved by one's own hand since coming here: whatever carries one lets go.
var taken_over := false
# A film runs: the hands' rays show only what they point at.
var watching := false


func _ready() -> void:
	head.near = 0.05
	# Callisto is almost 9 km from Jupiter in the grand tour.
	head.far = 11000.0
	add_child(head)
	_add_veil()
	head.add_child(flare)
	for side: String in ["left", "right"]:
		var hand := Hand.new(side)
		hand.pressed.connect(_on_button.bind(side))
		add_child(hand)
		hands.append(hand)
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


# One's own shadow on the ground: a man in a suit.
func _add_shadow() -> void:
	_shade = load("res://assets/armstrong.glb").instantiate()
	for part in _shade.find_children("*", "MeshInstance3D", true, false):
		part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	_shade.top_level = true
	_shade.visible = false
	add_child(_shade)


func _spot() -> Dictionary:
	return world.places[world.place]


func _moves() -> World.Moves:
	return _spot().get("moves", world.moves)


# Puts one at the world's place: the head, wherever it is in the room, there and looking that way.
func stand_at(spot: Dictionary) -> void:
	_over = 0.0
	_up = 0.0
	_speed = Vector3.ZERO
	_carried = 0.0
	taken_over = false
	rotation.y = 0.0
	rotation.y = -deg_to_rad(spot.facing) - _head_yaw()
	var at: Vector3 = spot.at
	var off := head.global_position - global_position
	global_position = at - off
	_lift = EYES - head.position.y if head.position.y < LOWEST_EYES else 0.0
	if _moves() == World.Moves.WALK:
		global_position.y = world.floor_at(at.x, at.z) + _lift
	_keep_up()


func _head_yaw() -> float:
	var ahead := -head.transform.basis.z
	return atan2(-ahead.x, -ahead.z)


# Which way one looks along the ground.
func ahead() -> Vector3:
	var way := -head.global_basis.z
	return Vector3(way.x, 0, way.z).normalized()


func veil(to: float) -> void:
	_veil_to = to
	while _veiled != _veil_to:
		await get_tree().process_frame


# From where it is: whoever asks for it last has it, no two pull at it.
func _draw_veil(delta: float) -> void:
	if _veiled == _veil_to:
		return
	_veiled = move_toward(_veiled, _veil_to, delta / VEIL_SECONDS)
	_veil.set_shader_parameter("amount", _veiled)
	_veil_mesh.visible = _veiled > 0.0


func _on_button(button: String, side: String) -> void:
	match button:
		"by_button", "menu_button":
			menu_wanted.emit()
		"ax_button":
			if side == "left":
				next_wanted.emit()
			elif world and world.gravity > 0.0 and _moves() == World.Moves.WALK:
				jump()
			else:
				tale_wanted.emit()


func jump() -> void:
	if _over <= 0.0:
		_up = JUMP


func _process(delta: float) -> void:
	_draw_veil(delta)
	if not world:
		return
	var moved := stick
	var turned := 0.0
	var lifted := rise
	if hands[0].awake():
		moved += hands[0].stick()
	if hands[1].awake():
		turned = hands[1].stick().x
		lifted += hands[1].stick().y if absf(hands[1].stick().x) < 0.4 else 0.0
	_move(moved, lifted, delta)
	taken_over = taken_over or moved.length() > 0.15 or absf(lifted) > 0.3
	_carry(delta)
	_glide(delta)
	_turn(turned)
	_fall(delta)
	_keep_up()


func _move(by: Vector2, up: float, delta: float) -> void:
	var kind := _moves()
	var way := -head.global_basis.z if kind == World.Moves.FLY else ahead()
	var side := ahead().cross(Vector3.UP)
	var aim := Vector3.ZERO
	if by.length() > 0.15:
		aim = way * by.y + side * by.x
	if kind != World.Moves.WALK and absf(up) > 0.3:
		aim += Vector3.UP * up
	if kind == World.Moves.WALK and world.ceiling > 0.0 and absf(up) > 0.3:
		_over = clampf(_over + up * RISE * world.pace * delta, 0.0, world.ceiling)
	# Flying starts and stops softly; on foot one is there at once.
	aim *= _spot().get("pace", world.pace)
	_speed = _speed.lerp(aim, 1.0 - exp(-delta * 3.0)) if kind == World.Moves.FLY else aim
	if _speed.length() * delta < 0.00001:
		return
	var from := head.global_position
	global_position += world.allowed(from, from + _speed * delta) - from


# Slowly round what a tour shows, on and on: it stays before one and shows all its sides.
func _carry(delta: float) -> void:
	if world.carried_round == null or taken_over:
		return
	_carried += delta
	var pace := CARRY_PACE * smoothstep(0.0, CARRY_EASE, _carried)
	if world.carried_sway > 0.0:
		pace *= cos(_carried * CARRY_PACE / world.carried_sway)
	turn_round(world.carried_round, pace * delta)


# Along with the film's camera.
func _glide(delta: float) -> void:
	var by := world.takes.gliding() * delta
	if not taken_over and by != Vector3.ZERO:
		var from := head.global_position
		global_position += world.allowed(from, from + by) - from


func _turn(by: float) -> void:
	if absf(by) < 0.4:
		_may_turn = true
	elif _may_turn and absf(by) > 0.7:
		_may_turn = false
		turn(-signf(by) * TURN)


# About the head, not about the room's middle.
func turn(angle: float) -> void:
	turn_round(head.global_position, angle)


func turn_round(pivot: Vector3, angle: float) -> void:
	var by := Basis(Vector3.UP, angle)
	# Made square again: thousands of small turns would skew it.
	global_transform = Transform3D((by * global_basis).orthonormalized(), pivot + by * (global_position - pivot))


func _fall(delta: float) -> void:
	if _over <= 0.0 and _up <= 0.0:
		return
	_up -= world.gravity * delta
	_over = maxf(0.0, _over + _up * delta)
	if _over == 0.0:
		_up = 0.0


# On the ground under the head, wherever that is; the stars and one's shadow come along.
func _keep_up() -> void:
	var here := head.global_position
	world.heavens.global_position = here
	var walks := _moves() == World.Moves.WALK
	_shade.visible = walks and world.gravity > 0.0
	if not walks:
		return
	var ground := world.floor_at(here.x, here.z)
	global_position.y = ground + _over + _lift
	if _shade.visible:
		_shade.global_transform = Transform3D(Basis(Vector3.UP, rotation.y + _head_yaw() + PI), Vector3(here.x, ground + _over, here.z) + head.global_basis.z * 0.12)
