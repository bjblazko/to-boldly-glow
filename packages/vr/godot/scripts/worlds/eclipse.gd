class_name Eclipse
extends Node3D
# A solar eclipse as a model: Sun, Moon and Earth in a row, or close to Earth as the shadow runs
# over her.

# To see the Moon's shadow on Earth one stands on the sunlit side.
const FROM_THE_SUN := Vector3(0.62, 0.12, 0.78)
const ORBIT := 1.15
const CLOSE_BY := 1.75

var _close: bool
var _way := Lab.TO_SUN
var _radius := 0.34
var _earth: Node3D
var _moon: Node3D
var _cone: MeshInstance3D
var _names: Array[Writing] = []
var _time := 0.0


# `node` says how far the Moon is from where its orbit crosses Earth's (degrees).
func _init(close: bool, node: float) -> void:
	_close = close
	if close:
		_way = FROM_THE_SUN.normalized()
		_radius = 0.8
	_earth = _body("earth", _radius, Lab.MIDDLE + (Vector3(-0.1, 0.05, -0.3) if close else Vector3(-0.55, 0, 0)))
	if close:
		_stand_close()
	else:
		_stand_afar(sin(deg_to_rad(node)) * Lab.MOON_TILT)
	var look: ShaderMaterial = _earth.get_node("ball").material_override
	look.set_shader_parameter("shadow_core", 0.05)
	look.set_shader_parameter("shadow_edge", 0.34)
	_process(0.0)


func _body(id: String, radius: float, at: Vector3) -> Node3D:
	var body := Bodies.make(id, radius, _way)
	body.position = at
	add_child(body)
	return body


func _stand_afar(up: float) -> void:
	_body("sun", 0.62, Lab.MIDDLE + Lab.TO_SUN * 2.5)
	var to_moon := Vector3(cos(up), sin(up), 0) * ORBIT
	_moon = _body("moon", _radius * 0.27, _earth.position + to_moon)
	var way := Ways.band(Ways.circle(ORBIT, Basis(Vector3.BACK, up)), Color(0.6, 0.7, 0.85), 0.45)
	way.position = _earth.position
	add_child(way)
	add_child(MoonMarks.line("moonOrbit", _earth.position - to_moon + Vector3(0, -0.1, 0)))
	add_child(MoonMarks.line("umbra", _moon.position + Vector3(-0.35, 0.16, 0), 0.036, MoonMarks.UMBRA))
	add_child(shade(_moon.position, _way, _radius * 0.26, 1.2))


func _stand_close() -> void:
	_moon = _body("moon", _radius * 0.27, _earth.position + _way * CLOSE_BY)
	_cone = shade(_moon.position, _way, _radius * 0.26, 1.05)
	_cone.mesh.material.set_shader_parameter("strength", 0.14)
	add_child(_cone)
	_names = [
		MoonMarks.line("umbraOnEarth", _earth.position + Vector3(1.05, -0.8, 0) * _radius, 0.05, MoonMarks.UMBRA),
		MoonMarks.line("penumbraOnEarth", _earth.position + Vector3(0.75, 0.95, 0) * _radius, 0.05, MoonMarks.PENUMBRA),
	]
	for one in _names:
		one.from_corner = true
		add_child(one)


# A globe's shadow behind it, as a cone of dusk.
static func shade(at: Vector3, to_sun: Vector3, radius: float, long: float) -> MeshInstance3D:
	var cone := CylinderMesh.new()
	cone.top_radius = radius
	cone.bottom_radius = radius * 0.72
	cone.height = long
	cone.cap_top = false
	cone.cap_bottom = false
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/shell.gdshader")
	look.set_shader_parameter("color", Color(0.45, 0.5, 0.75))
	look.set_shader_parameter("strength", 0.4)
	cone.material = look
	var node := MeshInstance3D.new()
	node.mesh = cone
	node.basis = Basis(Quaternion(Vector3.UP, to_sun))
	node.position = at - to_sun * long / 2.0
	return node


func _process(delta: float) -> void:
	_time += delta
	var ball: MeshInstance3D = _earth.get_node("ball")
	ball.basis = Globe.standing(Lab.axis(0.0), _time * 0.35, ball.scale.x)
	if _close:
		_go_by()
	ball.material_override.set_shader_parameter("shadow_at", (_moon.position - _earth.position) / _radius)


# The Moon goes by: its shadow runs over Earth from west to east. While it does, its parts have
# their names, in their outlines' colours.
func _go_by() -> void:
	var aside := fmod(_time * 0.05 + 0.35, 1.2) - 0.6
	_moon.position = _earth.position + _way * CLOSE_BY + Vector3.UP.cross(_way).normalized() * aside
	_cone.position = _moon.position - _way * 0.525
	for one in _names:
		one.visible = absf(aside) < _radius * 0.95
