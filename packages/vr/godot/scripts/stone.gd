class_name Stone
extends MeshInstance3D
# A moonstone in the hand; let go, it flies as far as the world's gravity has it, bounces, and lies.

const SIZE := 0.045

var world: World
var _speed := Vector3.ZERO
var _flying := false
var _spin := Vector3(3.0, 1.2, 2.0)


func _init(where: World) -> void:
	world = where
	var ball := SphereMesh.new()
	ball.radius = SIZE
	ball.height = SIZE * 1.5
	ball.radial_segments = 7
	ball.rings = 4
	var look := StandardMaterial3D.new()
	look.albedo_color = Color(0.36, 0.35, 0.33)
	look.roughness = 1.0
	ball.material = look
	mesh = ball


func fly(speed: Vector3) -> void:
	var here := global_transform
	get_parent().remove_child(self)
	world.add_child(self)
	global_transform = here
	_speed = speed
	_flying = true


func _process(delta: float) -> void:
	if not _flying:
		return
	_speed.y -= world.gravity * delta
	position += _speed * delta
	rotation += _spin * delta
	var ground := world.floor_at(position.x, position.z) + SIZE * 0.5
	if position.y < ground:
		position.y = ground
		_speed = Vector3(_speed.x * 0.5, -_speed.y * 0.28, _speed.z * 0.5)
		_spin *= 0.4
		_flying = _speed.length() > 0.12
