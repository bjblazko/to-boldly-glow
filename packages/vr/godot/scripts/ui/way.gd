class_name Way
extends Touchable
# One way into a subject - guided tour, film or lesson, each in its colour: what it is, how long it
# takes, and what it is like.

const COLORS := {"tour": Color(1.0, 0.79, 0.29), "film": Color(1.0, 0.5, 0.81), "lesson": Color(0.37, 0.88, 1.0)}
const EDGE := 0.018
const BAR := 0.005

var high: float
var _pane: Pane


func _init(about: Dictionary, wide: float) -> void:
	super()
	var room := wide - 2.0 * EDGE
	var color: Color = COLORS[about.kind]
	var head := _line(about.label, 0.031, true, 0.0, color)
	var time := _line(about.time, 0.024, false, 0.0, Color(0.66, 0.76, 0.9))
	var under := _line(about.text, 0.027, false, room, Color(0.93, 0.96, 1.0))
	# Beside each other only if there is room for both.
	var beside := head.size.x + time.size.x + 0.02 < room
	high = 2.0 * EDGE + head.size.y + under.size.y + (0.0 if beside else time.size.y)
	var top := high / 2.0 - EDGE * 0.8
	head.position = Vector3(-room / 2.0, top, 0.004)
	under.position = Vector3(-room / 2.0, top - head.size.y, 0.004)
	time.position = Vector3(room / 2.0 - time.size.x, top - (head.size.y - time.size.y) * 0.7, 0.004) if beside else Vector3(-room / 2.0, under.position.y - under.size.y, 0.004)
	_pane = Pane.new(Vector2(wide, high), 0.012, 0.92)
	add_child(_pane)
	add_child(Pane.stripe(Vector2(wide - 0.02, BAR), color, Vector3(0, high / 2.0 - BAR / 2.0, 0.003)))
	shape(Vector3(wide, high, 0.02))
	found.connect(_on_found)


func _line(said: String, tall: float, bold: bool, wide: float, color: Color) -> Writing:
	var made := Pane.label(said, tall, bold, wide)
	made.modulate = color
	made.from_corner = true
	add_child(made)
	return made


func _on_found(on: bool) -> void:
	_pane.glow(on)
	create_tween().tween_property(self, "position:z", 0.016 if on else 0.0, 0.12)
