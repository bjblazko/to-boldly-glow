class_name BigKey
extends Touchable
# The one button one is invited to: larger than the others, in the web app's colours.

const HIGH := 0.092

var _glow: MeshInstance3D


func _init(said: String, colors: Array[Color]) -> void:
	super()
	var writing := Pane.label("▶  " + said, 0.04, true)
	var size := Vector2(writing.size.x + 0.1, HIGH)
	_glow = Pane.stripe(size, Color.WHITE, Vector3.ZERO, colors)
	add_child(_glow)
	add_child(writing)
	shape(Vector3(size.x, size.y, 0.02))
	found.connect(_on_found)


func _on_found(on: bool) -> void:
	create_tween().set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK).tween_property(self, "scale", Vector3.ONE * (1.07 if on else 1.0), 0.18)
