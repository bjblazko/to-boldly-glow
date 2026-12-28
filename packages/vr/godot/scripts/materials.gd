class_name Materials
# The pictures and surfaces put on the exported models, whose materials are only named
# (../src/glb.ts).

const FOIL := {
	"goldfoil": 0.32, "redfoil": 0.38, "silverfo": 0.28, "silverfokapton": 0.3,
}
const METAL := ["quads", "rcs", "sps", "lmasc", "lmdcs", "aes_rad", "palette", "lm-palette", "plaque", "csm-csm-palette", "csm-sm-paint"]

static var _made := {}


static func picture(name: String) -> Texture2D:
	for ending in ["jpg", "png"]:
		var path := "res://assets/textures/%s.%s" % [name, ending]
		if ResourceLoader.exists(path):
			return load(path)
	return null


static func surface(name: String) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = load("res://shaders/%s.gdshader" % ("craft_solid" if name.begins_with("pad-") else "craft"))
	material.set_shader_parameter("picture", picture(name))
	if name in FOIL:
		material.set_shader_parameter("metal", 0.75)
		material.set_shader_parameter("rough", FOIL[name])
	elif name in METAL:
		material.set_shader_parameter("metal", 0.25)
		material.set_shader_parameter("rough", 0.6)
	return material


# Every mesh under `node` dressed; `suit`: the crew's palette is another picture of the same name.
static func dress(node: Node, eva := false) -> void:
	for child in node.find_children("*", "MeshInstance3D", true, false):
		var mesh: Mesh = child.mesh
		for i in mesh.get_surface_count():
			var name: String = mesh.surface_get_material(i).resource_name
			if eva and name == "palette":
				name = "eva-palette"
			if not _made.has(name):
				_made[name] = surface(name)
			child.set_surface_override_material(i, _made[name])


# A part of a craft that can be cut open and picked out: dressed by itself, each its own surface.
static func part(child: MeshInstance3D, solid := false) -> Array[ShaderMaterial]:
	var made: Array[ShaderMaterial] = []
	for i in child.mesh.get_surface_count():
		var name: String = child.mesh.surface_get_material(i).resource_name
		var look := surface(name)
		look.shader = load("res://shaders/parts_solid.gdshader" if solid else "res://shaders/parts.gdshader")
		child.set_surface_override_material(i, look)
		made.append(look)
	return made


# A cabin (in the tree already) lit by three lamps, each [where in `node`, color, strength].
static func light_cabin(node: Node3D, lamps: Array, reach: float, all_round: Color) -> void:
	var places := PackedVector3Array()
	var colors := PackedVector3Array()
	for lamp: Array in lamps:
		places.append(node.global_transform * (lamp[0] as Vector3))
		var color: Color = lamp[1].srgb_to_linear() * lamp[2]
		colors.append(Vector3(color.r, color.g, color.b))
	var made := {}
	for child: MeshInstance3D in node.find_children("*", "MeshInstance3D", true, false):
		child.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		for i in child.mesh.get_surface_count():
			var before := child.get_surface_override_material(i) as ShaderMaterial
			if not made.has(before):
				var look := ShaderMaterial.new()
				look.shader = load("res://shaders/cabin.gdshader")
				look.set_shader_parameter("picture", before.get_shader_parameter("picture"))
				look.set_shader_parameter("lamps", places)
				look.set_shader_parameter("colors", colors)
				look.set_shader_parameter("reach", reach)
				look.set_shader_parameter("all_round", Vector3(all_round.r, all_round.g, all_round.b))
				made[before] = look
			child.set_surface_override_material(i, made[before])
