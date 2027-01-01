class_name SmallBodies
extends Node3D
# What else goes round the Sun, in the hologram: the asteroid belt with its gaps, Jupiter's Trojans
# and the Kuiper belt; the great comets with their tails; Ceres, Vesta, Pallas and Pluto. A name
# shows when one is pointed at, a comet's also while it is near the Sun.

const FLOATS := 8
const NEAR_SUN_AU := 3.0
# Ways are drawn no farther out than this (AU): some comets go ten times as far as Neptune.
const WAY_TO_AU := 48.0
const WAY_STEPS := 320

static var _belt_mesh: ArrayMesh

# Whether their ways are drawn, too.
var ways := true
var _belts: ShaderMaterial
var _all := catalog()
var _nodes: Dictionary[String, Node3D] = {}
var _names: Dictionary[String, Writing] = {}
var _touches: Dictionary[String, Touchable] = {}
var _near_sun: Dictionary[String, bool] = {}
var _pointed := ""

signal picked(id: String)


static func catalog() -> Array:
	return JSON.parse_string(FileAccess.get_file_as_string("res://assets/small.json"))


func _ready() -> void:
	_add_belts()
	for one: Dictionary in _all:
		var node: Node3D = Comet.new(one) if one.kind == "comet" else _dwarf(one)
		add_child(node)
		_nodes[one.id] = node
		_name(one.id, node)
		if ways:
			add_child(_way(one))


func show_day(day: float) -> void:
	_belts.set_shader_parameter("day", day)
	for one: Dictionary in _all:
		var node := _nodes[one.id]
		var au := Kepler.place(one, day)
		if node is Comet:
			node.show_day(day)
		else:
			node.position = Orrery.squeezed(au)
		_near_sun[one.id] = node is Comet and au.length() < NEAR_SUN_AU
		_show_name(one.id)


func _process(_delta: float) -> void:
	var eyes := get_viewport().get_camera_3d().global_position
	for id: String in _names:
		var grown := Orrery.follow(_names[id], _nodes[id].global_position, 0.0, eyes, 0.035)
		Orrery.widen(_touches[id], grown)


func _name(id: String, node: Node3D) -> void:
	var line := Pane.label(Words.body(id), 0.026, true)
	line.turned = Writing.Turned.WHOLLY
	line.modulate.a = 0.7
	node.add_child(line)
	_names[id] = line
	var touch := Touchable.new()
	touch.ball(0.045)
	node.add_child(touch)
	_touches[id] = touch
	touch.found.connect(func(on: bool) -> void: _on_found(id, on))
	touch.chosen.connect(func() -> void: picked.emit(id))


func _on_found(id: String, on: bool) -> void:
	_pointed = id if on else ""
	_show_name(id)


func _show_name(id: String) -> void:
	_names[id].visible = _pointed == id or _near_sun.get(id, false)


func _dwarf(one: Dictionary) -> Node3D:
	return Skies.glow(Color(one.color[0], one.color[1], one.color[2]), 0.012 if one.id == "pluto" else 0.009, 1.4, 5.0)


func _add_belts() -> void:
	_belts = ShaderMaterial.new()
	_belts.shader = load("res://shaders/asteroids.gdshader")
	_belts.set_shader_parameter("metres", Orrery.AU if Orrery.far_apart else 0.0)
	var node := MeshInstance3D.new()
	node.mesh = _belt()
	node.material_override = _belts
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)


static func _belt() -> ArrayMesh:
	if _belt_mesh:
		return _belt_mesh
	var orbits := FileAccess.get_file_as_bytes("res://assets/asteroids.bin").to_float32_array()
	var shapes := PackedVector3Array()
	var turned := PackedFloat32Array()
	var colors := PackedColorArray()
	for i in range(0, orbits.size(), FLOATS):
		shapes.append(Vector3(orbits[i], orbits[i + 1], orbits[i + 2]))
		turned.append_array(orbits.slice(i + 3, i + 7))
		colors.append(Color(orbits[i + 7], 0, 0))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = shapes
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_CUSTOM0] = turned
	_belt_mesh = ArrayMesh.new()
	_belt_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_POINTS, arrays, [], {}, Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	_belt_mesh.custom_aabb = AABB(Vector3.ONE * -25.0, Vector3.ONE * 50.0)
	return _belt_mesh


# Its way as a faint line, as far as it is drawn.
func _way(one: Dictionary) -> Node3D:
	var places: Array[Vector3] = []
	var e: float = one.eccentricity
	for i in WAY_STEPS + 1:
		var angle := (float(i) / WAY_STEPS * 2.0 - 1.0) * (PI - 0.001)
		var au := Kepler.at_anomaly(one, 2.0 * atan(sqrt((1.0 - e) / (1.0 + e)) * tan(angle / 2.0)))
		if au.length() < WAY_TO_AU:
			places.append(Orrery.squeezed(au))
	return Orrery.line(places, Color(0.45, 0.6, 0.6) if one.kind == "comet" else Color(0.6, 0.5, 0.4), 0.16)
