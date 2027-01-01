class_name Dsky
extends Node3D
# Eagle's computer display as it showed in the landing: a glowing face for each program and alarm,
# laid over the cockpit's own (in Eagle's frame).

var _shown: Array = JSON.parse_string(FileAccess.get_file_as_string("res://assets/dsky.json"))
var _faces: Dictionary[String, MeshInstance3D] = {}


func _init() -> void:
	var made: Node3D = load("res://assets/dsky.glb").instantiate()
	# Clear of the panel (its corners were moved a little in making it simpler).
	made.position = Vector3(0, 0.004, -0.004)
	add_child(made)
	for face: MeshInstance3D in made.find_children("*", "MeshInstance3D", true, false):
		var look := StandardMaterial3D.new()
		look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		look.cull_mode = BaseMaterial3D.CULL_DISABLED
		look.albedo_texture = Materials.picture("dsky-" + face.name)
		face.material_override = look
		face.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_faces[face.name] = face


func show_at(get_now: float) -> void:
	var now := ""
	for one: Array in _shown:
		if get_now >= one[0]:
			now = one[1] if one[1] else ""
	for face in _faces:
		_faces[face].visible = face == now
