class_name Key
extends Touchable
# A button of glass.

const HEIGHT := 0.062

var wide: float
var _pane: Pane


func _init(said: String, at_least := 0.0) -> void:
	super()
	var writing := Pane.label(said, 0.027, true)
	wide = maxf(writing.size.x + 0.05, at_least)
	_pane = Pane.new(Vector2(wide, HEIGHT), HEIGHT / 2.0, 0.6)
	add_child(_pane)
	add_child(writing)
	shape(Vector3(wide, HEIGHT, 0.02))
	found.connect(_on_found)


func _on_found(on: bool) -> void:
	_pane.glow(on)
	create_tween().tween_property(self, "position:z", 0.018 if on else 0.004, 0.12)


# A row of buttons, centred on x 0 at a height: [{ "label", "do" (Callable) }].
static func row(parent: Node3D, list: Array, height: float, at_least := 0.0) -> float:
	var keys: Array[Key] = []
	var whole := -0.014
	for one: Dictionary in list:
		var key := Key.new(one.label, at_least)
		key.chosen.connect(one["do"])
		keys.append(key)
		whole += key.wide + 0.014
	var x := -whole / 2.0
	for key in keys:
		key.position = Vector3(x + key.wide / 2.0, height, 0.004)
		x += key.wide + 0.014
		parent.add_child(key)
	return whole
