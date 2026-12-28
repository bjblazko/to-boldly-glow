class_name Touchable
extends Area3D
# Something the pointer can find and choose.

signal chosen
signal found(on: bool)

const LAYER := 2


func _init() -> void:
	collision_layer = LAYER
	collision_mask = 0
	monitoring = false


func shape(size: Vector3, at := Vector3.ZERO) -> void:
	var box := BoxShape3D.new()
	box.size = size
	var node := CollisionShape3D.new()
	node.shape = box
	node.position = at
	add_child(node)


func ball(radius: float) -> void:
	var round_shape := SphereShape3D.new()
	round_shape.radius = radius
	var node := CollisionShape3D.new()
	node.shape = round_shape
	add_child(node)
