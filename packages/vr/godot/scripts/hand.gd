class_name Hand
extends Node3D
# A controller, shown as a suit's glove: its buttons, its pointer, and a stone in it on the Moon.

# How far the ray shows when it points at nothing (m).
const RAY := 4.0

signal pressed(button: String)

var grip := XRController3D.new()
var pointer := Pointer.new()
var _aim := XRController3D.new()
var _stone: Node3D
# The pane one moves, by its handle.
var _holds: Handle
# Where the hand was in the last few pictures, and how long each took.
var _was: Array[Vector3] = []
var _took: Array[float] = []


func _init(side: String) -> void:
	for one: XRController3D in [grip, _aim]:
		one.tracker = side + "_hand"
		add_child(one)
	grip.pose = "grip"
	_aim.pose = "aim"
	_aim.add_child(pointer)
	var glove: Node3D = load("res://assets/hands.glb").instantiate()
	for part in glove.get_children():
		if part.name != side:
			part.free()
	Materials.dress(glove, true)
	World.without_shadow(glove)
	grip.add_child(glove)
	grip.button_pressed.connect(_on_pressed)
	grip.button_released.connect(_on_released)
	grip.profile_changed.connect(func(role: String) -> void: print("TBG controller ", role))
	pointer.felt.connect(func() -> void: shake(0.25, 0.03))


func awake() -> bool:
	return grip.get_is_active()


func stick() -> Vector2:
	return grip.get_vector2("primary")


func shake(strength: float, seconds: float) -> void:
	grip.trigger_haptic_pulse("haptic", 0.0, strength, seconds, 0.0)


func _process(delta: float) -> void:
	visible = awake()
	if visible:
		if is_instance_valid(_holds):
			_holds.follow(_aim, (get_parent() as Player).head.global_position)
		pointer.look(0.0 if (get_parent() as Player).watching else RAY)
		_was.append(grip.global_position)
		_took.append(delta)
		if _was.size() > 6:
			_was.pop_front()
			_took.pop_front()
	else:
		pointer.rest()


func _on_pressed(button: String) -> void:
	if button == "trigger_click":
		# What it pointed at a moment ago may be gone.
		if is_instance_valid(pointer.on) and pointer.on is Handle:
			_holds = pointer.on
			_holds.take(_aim)
		elif pointer.choose():
			shake(0.6, 0.05)
	elif button == "grip_click":
		_take()
	if not button.ends_with("touch"):
		pressed.emit(button)


func _on_released(button: String) -> void:
	if button == "trigger_click" and is_instance_valid(_holds):
		_holds.let_go.emit()
	if button == "trigger_click":
		_holds = null
	if button == "grip_click" and is_instance_valid(_stone) and is_instance_valid(_stone.world):
		_stone.fly(_pace())
		_stone = null


func _take() -> void:
	var world := (get_parent() as Player).world
	if is_instance_valid(world) and world.gravity > 0.0:
		_stone = Stone.new(world)
		grip.add_child(_stone)
		_stone.position = Vector3(0, -0.02, -0.09)
		shake(0.3, 0.04)


# How fast the hand has just been going (m/s).
func _pace() -> Vector3:
	if _was.size() < 2:
		return Vector3.ZERO
	var seconds := 0.0
	for one in _took.slice(1):
		seconds += one
	return (_was[-1] - _was[0]) / maxf(seconds, 0.001)


# An open hand: the stone stays in the world one leaves.
func let_go() -> void:
	if is_instance_valid(_stone):
		_stone.queue_free()
	_stone = null
