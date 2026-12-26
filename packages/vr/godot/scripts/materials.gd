class_name Materials
# The pictures and surfaces put on the exported models, whose materials are only named
# (../src/glb.ts).

const FOIL := {
	"goldfoil": 0.32, "redfoil": 0.38, "silverfo": 0.28, "silverfokapton": 0.3,
}
const METAL := ["quads", "rcs", "sps", "lmasc", "lmdcs", "aes_rad", "palette", "lm-palette", "plaque"]

static var _made := {}


static func picture(name: String) -> Texture2D:
	for ending in ["jpg", "png"]:
		var path := "res://assets/textures/%s.%s" % [name, ending]
		if ResourceLoader.exists(path):
			return load(path)
	return null


static func surface(name: String) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = load("res://shaders/craft.gdshader")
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
