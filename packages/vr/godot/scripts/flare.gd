class_name Flare
extends MeshInstance3D
# What a lens adds to the Sun in the picture (../src/exportFlare.ts). Hangs on the head. It fades as a
# planet slides before the Sun, and as the Sun leaves the picture.

# How far out the Sun may stand (tangent of the angle) at full strength, and where the flare is gone.
const FULL := 0.75
const GONE := 1.25

var world: World
# One for each element.
var _looks: Array[ShaderMaterial] = []
var _seen := 0.0
# How much of the Sun stands clear of the bodies before it.
var clear_of := 1.0


func _init() -> void:
	var made := ArrayMesh.new()
	for one: Dictionary in JSON.parse_string(FileAccess.get_file_as_string("res://assets/flare.json")):
		made.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, _band(one) if one.shape[2] == 4 else _square())
		made.surface_set_material(_looks.size(), _look(one))
		_looks.append(made.surface_get_material(_looks.size()))
	mesh = made
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	extra_cull_margin = 16000.0


static func _look(one: Dictionary) -> ShaderMaterial:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/flare.gdshader")
	look.render_priority = 100
	look.set_shader_parameter("color", Vector3(one.color[0], one.color[1], one.color[2]))
	for part: String in ["shape", "style"]:
		var four: Array = one[part]
		look.set_shader_parameter("form" if part == "shape" else part, Vector4(four[0], four[1], four[2], four[3]))
	return look


static func _square() -> Array:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-1, -1, 0), Vector3(1, -1, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0)])
	arrays[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
	return arrays


# A ring's own band only: its whole square would be worked out at every pixel for nothing.
static func _band(one: Dictionary) -> Array:
	var spread: float = one.style[1]
	var soft: float = one.style[2]
	var padding := 1.0 + 2.0 * spread + 3.0 * soft
	var inner := maxf(1.0 - spread - 3.0 * soft, 0.0) / padding
	var places := PackedVector3Array()
	var corners := PackedInt32Array()
	for i in 65:
		var way := Vector3(cos(TAU * i / 64.0), sin(TAU * i / 64.0), 0.0)
		places.append_array([way * inner, way])
		if i < 64:
			corners.append_array([2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = places
	arrays[Mesh.ARRAY_INDEX] = corners
	return arrays


func _tell(what: String, value: Variant) -> void:
	for look in _looks:
		look.set_shader_parameter(what, value)


func _process(delta: float) -> void:
	var way := world.flares_from() if world else Vector3.ZERO
	var aim := 0.0
	if way != Vector3.ZERO:
		var from := global_basis.inverse() * way.normalized()
		if from.z < -0.2:
			var place := Vector2(from.x, from.y) / -from.z
			_tell("sun", place)
			clear_of = _uncovered(way.normalized())
			aim = clampf((GONE - place.length()) / (GONE - FULL), 0.0, 1.0) * clear_of
	_seen = lerpf(_seen, aim, 1.0 - exp(-delta * 14.0))
	visible = _seen > 0.005
	_tell("strength", _seen)


# How much of the Sun stands clear of the bodies before it.
func _uncovered(way: Vector3) -> float:
	var free := 1.0
	for ball: Vector4 in world.covers():
		var to := Vector3(ball.x, ball.y, ball.z) - global_position
		var far := maxf(to.length(), ball.w * 1.001)
		var edge := asin(ball.w / far)
		var apart := to.normalized().angle_to(way)
		free = minf(free, smoothstep(edge - 0.012, edge + 0.012, apart))
	return free
