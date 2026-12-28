class_name Handle
extends Touchable
# The bar under a pane by which one takes it: held with the trigger, it follows the ray and keeps
# facing one.

signal let_go

const SIZE := Vector2(0.26, 0.022)

# What it moves, and whom that faces.
var moves: Node3D
var _bar := Pane.new(SIZE, SIZE.y / 2.0, 0.5)
var _far := 0.0
var _off := Vector3.ZERO


func _init(what: Node3D) -> void:
	super()
	moves = what
	add_child(_bar)
	shape(Vector3(SIZE.x + 0.06, 0.06, 0.02))
	found.connect(_bar.glow)


# Taken where the ray meets it.
func take(ray: Node3D) -> void:
	_far = ray.global_position.distance_to(global_position)
	_off = moves.global_position - (ray.global_position - ray.global_basis.z.normalized() * _far)


func follow(ray: Node3D, eyes: Vector3) -> void:
	moves.global_position = ray.global_position - ray.global_basis.z.normalized() * _far + _off
	face(moves, eyes)


# Turns a thing's front to the eyes, whatever its size.
static func face(what: Node3D, eyes: Vector3) -> void:
	var big := what.scale
	what.global_basis = Basis.looking_at(what.global_position - eyes, Vector3.UP)
	what.scale = big
