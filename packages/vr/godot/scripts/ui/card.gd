class_name Card
extends Touchable
# A tour or a lesson to choose: its title and a line about it, on glass.

const SIZE := Vector2(0.56, 0.17)

var _pane: Pane


func _init(title: String, note: String, wide := SIZE.x) -> void:
	super()
	_pane = Pane.new(Vector2(wide, SIZE.y), 0.022, 0.92)
	add_child(_pane)
	var room := wide - 0.05
	var head := Pane.label(title, 0.034, true, room)
	var under := Pane.label(note, 0.026, false, room)
	under.modulate = Color(0.66, 0.76, 0.9)
	var top := (head.size.y + under.size.y + 0.006) / 2.0
	for line: Writing in [head, under]:
		line.from_corner = true
		line.position = Vector3(-room / 2.0, top, 0.004)
		top -= line.size.y + 0.006
		add_child(line)
	shape(Vector3(wide, SIZE.y, 0.02))
	found.connect(_on_found)


func _on_found(on: bool) -> void:
	_pane.glow(on)
	create_tween().tween_property(self, "scale", Vector3.ONE * (1.05 if on else 1.0), 0.12)
