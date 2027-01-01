class_name InfoPanel
extends Node3D
# What there is to read at a place, with the buttons under it.

const WIDE := 0.98
const EDGE := 0.045
const GAP := 0.02

# How much of the stay here is over, as a line of light along the pane's foot.
var _line_over: MeshInstance3D
# Its upper edge (m over its middle).
var top := 0.0


# `said`: { title, text, and where there are: over (a line above the title), facts ([name, value]),
# note }. `buttons`: rows of [{ "label", "do" }].
func show_text(said: Dictionary, buttons: Array = []) -> void:
	for child in get_children():
		child.queue_free()
	var lines := _lines(said)
	var whole := EDGE * 2.0 - GAP
	for line in lines:
		whole += line.size.y + GAP
	add_child(Pane.new(Vector2(WIDE, whole)))
	top = whole / 2.0
	var down := top - EDGE
	for line in lines:
		line.from_corner = true
		line.position = Vector3(-WIDE / 2.0 + EDGE, down, 0.004)
		down -= line.size.y + GAP
		add_child(line)
	_line_over = Ways.band(PackedVector3Array([Vector3.ZERO, Vector3(WIDE - 2.0 * EDGE, 0, 0)]), Color(0.5, 0.85, 1.0), 0.9, 0.005)
	_line_over.position = Vector3(-WIDE / 2.0 + EDGE, -whole / 2.0 + 0.016, 0.005)
	add_child(_line_over)
	show_share(0.0)
	_buttons(buttons, -whole / 2.0 - 0.055)


func show_share(share: float) -> void:
	_line_over.visible = share > 0.0
	_line_over.scale.x = maxf(share, 0.001)


func _lines(said: Dictionary) -> Array[Writing]:
	var room := WIDE - 2.0 * EDGE
	var lines: Array[Writing] = []
	if said.get("over", "") != "":
		lines.append(_line(said.over, 0.028, Color(0.55, 0.8, 1.0), true))
	lines.append(Pane.label(said.title, 0.054, true, room))
	if said.text != "" and not said.get("told", false):
		lines.append(Pane.label(said.text, 0.034, false, room))
	var facts: Array = said["facts"] if said.get("facts") else []
	if not facts.is_empty():
		var each := facts.map(func(one: Array) -> String: return "%s:  %s" % [one[0], one[1]])
		lines.append(_line("\n".join(each), 0.032, Color(1.0, 0.86, 0.66)))
	if said.get("note", "") != "":
		lines.append(_line(said.note, 0.024, Color(0.62, 0.69, 0.8)))
	return lines


func _line(text: String, tall: float, color: Color, bold := false) -> Writing:
	var line := Pane.label(text, tall, bold, WIDE - 2.0 * EDGE)
	line.modulate = color
	return line


func _buttons(rows: Array, down: float) -> void:
	for list: Array in rows:
		if not list.is_empty():
			Key.row(self, list, down)
			down -= Key.HEIGHT + 0.016
