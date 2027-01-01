class_name Chip
extends Touchable
# A craft to look at by itself: its small model, turning, and its name.

const HIGH := 0.088

var _pane: Pane
var _turning := Node3D.new()


func _init(about: Dictionary, wide: float) -> void:
	super()
	_pane = Pane.new(Vector2(wide, HIGH), 0.012, 0.9)
	add_child(_pane)
	_turning.add_child(Miniature.of(about.model, HIGH * 0.86))
	_turning.position = Vector3(-wide / 2.0 + HIGH * 0.52, 0, 0.03)
	_turning.rotation.x = deg_to_rad(12.0)
	add_child(_turning)
	var room := wide - HIGH - 0.014
	var name_line := Pane.label(about.text, 0.026, true, room)
	name_line.from_corner = true
	name_line.position = Vector3(-wide / 2.0 + HIGH, name_line.size.y / 2.0, 0.004)
	add_child(name_line)
	shape(Vector3(wide, HIGH, 0.03))
	found.connect(_on_found)


func _on_found(on: bool) -> void:
	_pane.glow(on)
	create_tween().tween_property(_turning, "scale", Vector3.ONE * (1.25 if on else 1.0), 0.16)


func _process(delta: float) -> void:
	_turning.rotate_object_local(Vector3.UP, delta * 0.35)
