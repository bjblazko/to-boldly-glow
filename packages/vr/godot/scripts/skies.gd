class_name Skies
# The stars, the Milky Way and the light of a world in space. The sky's own frame (../src/exportSky.ts):
# x to the vernal equinox, y ecliptic north; a world that stands otherwise turns it with `axes`.

const ASSETS := "res://assets/"
# How far off the stars are put (m): within the headset camera's 4 km.
const FAR := 3700.0

static var about: Dictionary = {}
static var _stars: ArrayMesh


static func sky() -> Dictionary:
	if about.is_empty():
		about = JSON.parse_string(FileAccess.get_file_as_string(ASSETS + "sky.json"))
	return about


static func vector(list: Array) -> Vector3:
	return Vector3(list[0], list[1], list[2])


static func columns(list: Array) -> Basis:
	return Basis(vector(list[0]), vector(list[1]), vector(list[2]))


static func stars(axes := Basis.IDENTITY) -> MeshInstance3D:
	if not _stars:
		_stars = _star_mesh()
	var node := MeshInstance3D.new()
	node.mesh = _stars
	node.basis = axes
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	node.extra_cull_margin = 16000.0
	return node


# Black space, and what lights things from all round: `ambient` strong, `ground` the colour below.
static func environment(to_sun: Vector3, ambient: float, ground: Color, axes := Basis.IDENTITY, around := Color.BLACK) -> WorldEnvironment:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/sky.gdshader")
	look.set_shader_parameter("milky_way", load(ASSETS + "textures/milkyWay.png"))
	look.set_shader_parameter("galactic", axes * columns(sky().galactic))
	look.set_shader_parameter("to_sun", to_sun)
	look.set_shader_parameter("ground", ground)
	look.set_shader_parameter("around", around)
	return lit_by(look, ambient)


static func lit_by(look: ShaderMaterial, ambient: float) -> WorldEnvironment:
	var sky_node := Sky.new()
	sky_node.sky_material = look
	sky_node.process_mode = Sky.PROCESS_MODE_QUALITY
	sky_node.radiance_size = Sky.RADIANCE_SIZE_128
	var made := Environment.new()
	made.background_mode = Environment.BG_SKY
	made.sky = sky_node
	made.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	made.ambient_light_energy = ambient
	made.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	made.tonemap_white = 1.6
	var world := WorldEnvironment.new()
	world.environment = made
	return world


static func sunlight(to_sun: Vector3, energy: float, shadows_to := 0.0) -> DirectionalLight3D:
	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.985, 0.95)
	sun.light_energy = energy
	sun.shadow_enabled = shadows_to > 0.0
	# The nearer part finer: a shadow at one's feet has no steps in its edge.
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_split_1 = 0.15
	sun.directional_shadow_max_distance = shadows_to
	sun.shadow_bias = 0.03
	sun.shadow_normal_bias = 1.0
	sun.shadow_blur = 0.7
	var up := Vector3.UP if absf(to_sun.y) < 0.99 else Vector3.RIGHT
	sun.look_at_from_position(Vector3.ZERO, -to_sun, up)
	return sun


static func glow(color: Color, size: float, strength: float, tight := 5.0) -> MeshInstance3D:
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/glow.gdshader")
	look.set_shader_parameter("color", color)
	look.set_shader_parameter("strength", strength)
	look.set_shader_parameter("tight", tight)
	quad.material = look
	var node := MeshInstance3D.new()
	node.mesh = quad
	node.scale = Vector3.ONE * size
	node.extra_cull_margin = size
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


static func _star_mesh() -> ArrayMesh:
	var data := FileAccess.get_file_as_bytes(ASSETS + "stars.bin").to_float32_array()
	var count := data.size() / 7
	var places := PackedVector3Array()
	var colours := PackedColorArray()
	var uvs := PackedVector2Array()
	var corners := PackedInt32Array()
	for i in count:
		var way := Vector3(data[i * 7], data[i * 7 + 1], data[i * 7 + 2])
		var strength := data[i * 7 + 3]
		# A star's glow: a little over a pixel across for the faint ones, wider for the brightest.
		var size := FAR * (0.0021 + 0.0016 * clampf(strength - 0.35, 0.0, 1.5))
		var across := way.cross(Vector3.UP if absf(way.y) < 0.9 else Vector3.RIGHT).normalized() * size
		var along := way.cross(across).normalized() * size
		var colour := Color(data[i * 7 + 4], data[i * 7 + 5], data[i * 7 + 6]) * minf(strength * 1.3, 1.0)
		for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
			places.append(way * FAR + across * corner.x + along * corner.y)
			colours.append(Color(colour.r, colour.g, colour.b, 1.0))
			uvs.append(corner * 0.5 + Vector2(0.5, 0.5))
		for corner in [0, 1, 2, 0, 2, 3]:
			corners.append(i * 4 + corner)
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = places
	arrays[Mesh.ARRAY_COLOR] = colours
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = corners
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/stars.gdshader")
	mesh.surface_set_material(0, look)
	return mesh
