class_name Warp
extends MeshInstance3D
# A few faint streaks one flies through, along its own -z: just enough to feel the speed.

const COUNT := 110

var _look := ShaderMaterial.new()
var _gone := 0.0


func _init() -> void:
	_look.shader = load("res://shaders/warp.gdshader")
	var dice := RandomNumberGenerator.new()
	dice.seed = 11
	var data := PackedVector4Array()
	var more := PackedVector3Array()
	more.resize(COUNT)
	for i in COUNT:
		var angle := dice.randf() * TAU
		var out := dice.randf_range(45.0, 260.0)
		data.append(Vector4(cos(angle) * out, sin(angle) * out, dice.randf(), 0.0))
	mesh = Swarm.of(data, more, Vector2(0.26, 1.0), true)
	material_override = _look
	extra_cull_margin = 16000.0
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	visible = false


# `speed` in m/s.
func fly(speed: float, delta: float) -> void:
	_gone += speed * delta
	visible = speed > 20.0
	_look.set_shader_parameter("gone", _gone)
	_look.set_shader_parameter("strength", clampf(speed / 500.0, 0.0, 1.0) * 0.26)
	_look.set_shader_parameter("long", 1.0 + speed * 0.022)
