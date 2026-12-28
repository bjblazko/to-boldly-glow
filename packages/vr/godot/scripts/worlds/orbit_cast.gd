class_name OrbitCast
extends Node3D
# What flew at an hour of the mission - the Saturn V's stages, Columbia, Eagle, each in its parts
# (src/exportOrbitCast.ts) -, the engines burning, and the glow of the air Columbia comes home through.

# The air is met (GET, s).
const INTERFACE := 702185.7
const GLOW_FROM := 60.0

var _parts: Node3D
var _burns: Array
var _plumes: Array[MeshInstance3D] = []
var _air: Node3D


func _init(parts: Node3D) -> void:
	_parts = parts
	add_child(parts)
	# Columbia's nose (her +Y) is north here.
	rotation.x = -PI / 2.0
	_burns = JSON.parse_string(FileAccess.get_file_as_string("res://assets/burns.json"))
	for burn: Dictionary in _burns:
		var many := Node3D.new()
		for exit: Array in burn.exits:
			var plume := _plume(burn)
			plume.position = Skies.vector(exit)
			many.add_child(plume)
		add_child(many)
		burn.node = many
	_air = _hot_air()
	add_child(_air)


static func _plume(burn: Dictionary) -> Node3D:
	var cone := CylinderMesh.new()
	cone.top_radius = burn.radius * 0.9
	cone.bottom_radius = burn.radius * 2.6
	cone.height = burn.length
	cone.radial_segments = 24
	cone.cap_top = false
	cone.cap_bottom = false
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/plume.gdshader")
	var color: Array = burn.color
	look.set_shader_parameter("color", Vector3(color[0], color[1], color[2]))
	look.set_shader_parameter("long", burn.length)
	cone.material = look
	var node := MeshInstance3D.new()
	node.mesh = cone
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var holder := Node3D.new()
	node.position.y = -burn.length / 2.0
	holder.add_child(node)
	return holder


static func _hot_air() -> Node3D:
	var air := Node3D.new()
	for one: Array in [[Color(1.0, 0.75, 0.45), 9.0, 1.6, 0.0], [Color(1.0, 0.4, 0.15), 17.0, 0.6, 4.0], [Color(1.0, 0.3, 0.2), 24.0, 0.3, 11.0]]:
		var glow := Skies.glow(one[0], one[1], one[2], 3.0)
		glow.position = Vector3(0, one[3], 0)
		air.add_child(glow)
	return air


func show_at(takes: Takes) -> void:
	if takes.take.is_empty():
		return
	takes.pose(_parts)
	for burn: Dictionary in _burns:
		var strength := smoothstep(burn.from, burn.from + 1.2, takes.get_now) * (1.0 - smoothstep(burn.to - 1.2, burn.to, takes.get_now))
		burn.node.visible = strength > 0.01
		burn.node.scale.y = maxf(strength, 0.01)
	_heat(takes.get_now)


# The air glows before the heat shield, the command module's broad end, and trails off past her.
func _heat(now: float) -> void:
	_air.visible = now > INTERFACE - GLOW_FROM
	if not _air.visible:
		return
	var module: MeshInstance3D = _parts.get_node("csm-cm")
	_air.transform = module.transform * Transform3D(Basis.IDENTITY, Vector3(0, module.get_aabb().position.y, 0))
	_air.scale = Vector3.ONE * maxf(smoothstep(INTERFACE - GLOW_FROM, INTERFACE, now), 0.01)
