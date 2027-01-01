class_name Choice
extends Touchable
# Something to choose from the menu: a small model turning over its title and a few words, on glass.

const EDGE := 0.03

var _turning := Node3D.new()
var _pane: Pane


func _init(id: String, title: String, note: String, size: Vector2) -> void:
	super()
	_pane = Pane.new(size, 0.026, 0.86)
	add_child(_pane)
	var room := size.x - 2.0 * EDGE
	var head := Pane.label(title, 0.042, true, room)
	var under := Pane.label(note, 0.027, false, room)
	under.modulate = Color(0.72, 0.8, 0.92)
	var low := -size.y / 2.0 + EDGE + head.size.y + 0.01 + under.size.y
	_put(head, Vector3(-room / 2.0, low, 0.004))
	_put(under, Vector3(-room / 2.0, low - head.size.y - 0.01, 0.004))
	var free := size.y / 2.0 - low
	var small := minf(free * 0.82, size.x * 0.7)
	_turning.add_child(Miniature.of(id, small))
	_turning.position = Vector3(0, low + free / 2.0, small * 0.55)
	_turning.rotation.x = deg_to_rad(12.0)
	add_child(_turning)
	shape(Vector3(size.x, size.y, 0.03))
	found.connect(_on_found)


func _put(line: Writing, at: Vector3) -> void:
	line.from_corner = true
	line.position = at
	add_child(line)


func _on_found(on: bool) -> void:
	_pane.glow(on)
	create_tween().set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK).tween_property(_turning, "scale", Vector3.ONE * (1.15 if on else 1.0), 0.25)


func _process(delta: float) -> void:
	_turning.rotate_object_local(Vector3.UP, delta * 0.35)
