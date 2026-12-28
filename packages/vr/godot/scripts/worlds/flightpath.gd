class_name Flightpath
extends World
# Apollo 11's way to the Moon and back as a hologram: Earth, the Moon - true in size to each other,
# five times too close -, the way drawn as it is flown.

const MIDDLE := Vector3(0, 1.2, 0)
const SECONDS := 16.0
# How large Earth's radius is drawn (m) in each view, and what stands in the middle.
const VIEWS := {"earth": [0.5, "earth"], "whole": [0.2, "between"], "moon": [1.05, "moon"]}
const TO_SUN := Vector3(-0.35, 0.25, 0.9)

var _about: Dictionary
var _drawing := Node3D.new()
var _route: MeshInstance3D
var _eagle_way: MeshInstance3D
var _points := PackedVector3Array()
var _eagle_points := PackedVector3Array()
var _craft: Node3D
var _eagle: Node3D
var _time := 0.0
var _size := 0.24
var _at := Vector3.ZERO


func _init() -> void:
	super()
	ceiling = 3.0
	places = [{"at": Vector3(0, 0, 2.6), "facing": 0.0, "text": "tour-launch"}]


func _ready() -> void:
	_about = JSON.parse_string(FileAccess.get_file_as_string("res://assets/flightpath.json"))
	add_child(Skies.environment(TO_SUN, 0.7, Color(0.08, 0.1, 0.16), Basis.IDENTITY, Color(0.05, 0.06, 0.08)))
	heavens.add_child(Skies.stars())
	add_child(Observatory.deck_plate(4.6))
	add_child(_drawing)
	# Seen a little from above.
	_drawing.rotation.x = deg_to_rad(38.0)
	for point: Array in _about.route:
		_points.append(_flat(point))
	for point: Array in _about.eagle:
		_eagle_points.append(_flat(point))
	_drawing.add_child(Bodies.make("earth", 1.0, TO_SUN.normalized()))
	var moon := Bodies.make("moon", _about.moonRadius, TO_SUN.normalized())
	moon.position = _flat(_about.moon)
	_drawing.add_child(moon)
	_route = Ways.gone(_points, Color(1.0, 0.78, 0.4), 0.03)
	_eagle_way = Ways.gone(_eagle_points, Color(0.5, 0.9, 1.0), 0.02)
	_drawing.add_child(_route)
	_drawing.add_child(_eagle_way)
	_craft = _light(Color(1.0, 0.85, 0.55))
	_eagle = _light(Color(0.6, 0.95, 1.0))


# The drawing's plane lying flat, the Moon to the right of Earth.
func _flat(point: Array) -> Vector3:
	var toward := Vector2(_about.moon[0], _about.moon[1]).normalized()
	var place := Vector2(point[0], point[1])
	return Vector3(place.dot(toward), 0, -(place.x * -toward.y + place.y * toward.x))


func _light(color: Color) -> Node3D:
	var node := Node3D.new()
	node.add_child(Skies.glow(color, 0.14, 1.8, 6.0))
	var line := Pane.label("", 0.07, true)
	line.name = "line"
	line.turned = Writing.Turned.WHOLLY
	line.position.y = 0.09
	line.modulate = color
	node.add_child(line)
	add_child(node)
	return node


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	var flat := Vector2(to.x, to.z).limit_length(4.2)
	return Vector3(flat.x, to.y, flat.y)


func _view() -> Array:
	return VIEWS.get(stage().get("view", "whole"), VIEWS.whole)


func _focus() -> Vector3:
	match _view()[1]:
		"earth":
			return Vector3.ZERO
		"moon":
			return Vector3(_about.moonDistance, 0, 0)
	return Vector3(_about.moonDistance / 2.0, 0, 0)


func flies_to(_index: int, then: Dictionary) -> bool:
	return not then.is_empty()


func fly(_index: int) -> void:
	_show()
	landed.emit()


func arrive(_index: int) -> void:
	_size = _view()[0]
	_at = _focus()
	_show()


func _show() -> void:
	_time = 0.0
	var names: Dictionary = Words.labels("apollo11")
	var told := stage()
	var apart: bool = told.get("eagle") != null
	_craft.get_node("line").text = names.burns[told.burn] if told.get("burn") else names["columbia" if apart else "apollo11"]
	_eagle.get_node("line").text = names.eagle
	_eagle.visible = apart
	_eagle_way.visible = apart
	_set_out()


func _process(delta: float) -> void:
	_time += delta
	# From one view to the next it grows and slides over.
	var share := 1.0 - exp(-delta * 1.3)
	_size = lerpf(_size, _view()[0], share)
	_at = _at.lerp(_focus(), share)
	_set_out()


func _set_out() -> void:
	_drawing.scale = Vector3.ONE * _size
	_drawing.position = MIDDLE - _drawing.basis * _at
	var told := stage()
	var share := smoothstep(0.0, 1.0, clampf(fmod(_time, SECONDS + 6.0) / SECONDS, 0.0, 1.0))
	_go(_route, _points, 5.0, told.get("from", 0.0), told.get("to", 5.0), share, _craft)
	if told.get("eagle"):
		_go(_eagle_way, _eagle_points, 2.0, told.eagle.from, told.eagle.to, share, _eagle)


func _go(way: MeshInstance3D, points: PackedVector3Array, whole: float, from: float, to: float, share: float, light: Node3D) -> void:
	var now := lerpf(from, to, share) / whole
	var at := now * (points.size() - 1)
	var i := mini(int(at), points.size() - 2)
	light.position = _drawing.transform * points[i].lerp(points[i + 1], at - i)
	way.material_override.set_shader_parameter("until", now)
	way.material_override.set_shader_parameter("from", from / whole)
