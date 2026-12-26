class_name Site
extends Node3D
# Tranquility Base: the ground, Eagle, what stood round it, Armstrong and Aldrin, and the sky.

const ASSETS := "res://assets/"
# Eagle's own body and the crew keep one off (m).
const EAGLE_CLEAR := 2.3
# How far off the stars and Earth are put (m): within the headset camera's 4 km, past the horizon.
const FAR := 3700.0

var about: Dictionary
# The stars and Earth, kept round the head: no walking brings one nearer to them.
var heavens := Node3D.new()
var _heights: PackedFloat32Array
var _crew: Array[Vector3] = []


func _init() -> void:
	about = JSON.parse_string(FileAccess.get_file_as_string(ASSETS + "site.json"))
	_heights = FileAccess.get_file_as_bytes(ASSETS + "walk-heights.bin").to_float32_array()


func _ready() -> void:
	add_child(heavens)
	_light()
	_ground()
	_things()
	_people()
	_stars()
	_earth()


static func vector(list: Array) -> Vector3:
	return Vector3(list[0], list[1], list[2])


static func columns(list: Array) -> Basis:
	return Basis(vector(list[0]), vector(list[1]), vector(list[2]))


# The ground's height at a place (m; x east, z south), between the grid's points.
func height_at(x: float, z: float) -> float:
	var points := int(about.walk.points)
	var half := (points - 1) / 2.0
	var column := clampf(x / about.walk.spacing + half, 0.0, points - 1.001)
	var row := clampf(z / about.walk.spacing + half, 0.0, points - 1.001)
	var c := int(column)
	var r := int(row)
	var top := lerpf(_heights[r * points + c], _heights[r * points + c + 1], column - c)
	var bottom := lerpf(_heights[(r + 1) * points + c], _heights[(r + 1) * points + c + 1], column - c)
	return lerpf(top, bottom, row - r)


# A place moved out of Eagle and off the crew's toes, and kept where the ground is finely made.
func allowed(to: Vector3) -> Vector3:
	var flat := Vector3(to.x, 0, to.z)
	if flat.length() < EAGLE_CLEAR:
		flat = flat.normalized() * EAGLE_CLEAR if flat.length() > 0.01 else Vector3(-EAGLE_CLEAR, 0, 0)
	for one in _crew:
		var off := flat - Vector3(one.x, 0, one.z)
		if off.length() < 0.6 and off.length() > 0.001:
			flat = Vector3(one.x, 0, one.z) + off.normalized() * 0.6
	return flat.limit_length(45.0)


func _light() -> void:
	var to_sun := vector(about.toSun)
	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.985, 0.95)
	sun.light_energy = 2.4
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 34.0
	sun.shadow_bias = 0.03
	sun.shadow_normal_bias = 1.0
	sun.shadow_blur = 0.7
	add_child(sun)
	sun.look_at_from_position(Vector3.ZERO, -to_sun)

	var sky_look := ShaderMaterial.new()
	sky_look.shader = load("res://shaders/sky.gdshader")
	sky_look.set_shader_parameter("milky_way", load(ASSETS + "textures/milkyWay.jpg"))
	sky_look.set_shader_parameter("galactic", columns(about.galacticAxes))
	sky_look.set_shader_parameter("to_sun", to_sun)
	var sky := Sky.new()
	sky.sky_material = sky_look
	sky.process_mode = Sky.PROCESS_MODE_QUALITY
	sky.radiance_size = Sky.RADIANCE_SIZE_128
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 1.5
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_white = 1.6
	var world := WorldEnvironment.new()
	world.environment = environment
	add_child(world)


func _ground() -> void:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/ground.gdshader")
	look.set_shader_parameter("photo", load(ASSETS + "textures/tranquility-albedo.jpg"))
	look.set_shader_parameter("grain", load(ASSETS + "textures/regolith-slopes.png"))
	look.set_shader_parameter("prints", load(ASSETS + "textures/footprints.png"))
	look.set_shader_parameter("prints_at", Vector3(about.prints.east, about.prints.north, about.prints.size))
	var rock_look := look.duplicate() as ShaderMaterial
	rock_look.set_shader_parameter("slant", 1.0)
	for file in ["ground", "rocks", "pebbles"]:
		var model: Node3D = load(ASSETS + file + ".glb").instantiate()
		for mesh in model.find_children("*", "MeshInstance3D", true, false):
			mesh.material_override = look if file == "ground" else rock_look
			# The ground's own shadows are worked out beforehand; a pebble's is not worth its price.
			if file != "rocks":
				mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(model)


func _things() -> void:
	var eagle: Node3D = load(ASSETS + "eagle.glb").instantiate()
	eagle.rotation.y = about.eagleYaw
	Materials.dress(eagle)
	add_child(eagle)
	var items: Node3D = load(ASSETS + "items.glb").instantiate()
	Materials.dress(items, true)
	add_child(items)


func _people() -> void:
	for one in about.crew:
		var figure: Node3D = load(ASSETS + one.who + ".glb").instantiate()
		figure.position = vector(one.at)
		figure.rotation.y = one.yaw
		Materials.dress(figure, true)
		add_child(figure)
		_crew.append(figure.position)
		var player: AnimationPlayer = figure.find_children("*", "AnimationPlayer", true, false)[0]
		player.get_animation("stand").loop_mode = Animation.LOOP_PINGPONG
		player.play("stand")


func _stars() -> void:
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
	var stars := MeshInstance3D.new()
	stars.mesh = mesh
	stars.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	heavens.add_child(stars)


func _earth() -> void:
	var ball := SphereMesh.new()
	ball.radius = FAR * 0.97 * sin(about.earthRadius)
	ball.height = ball.radius * 2.0
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/earth.gdshader")
	look.set_shader_parameter("map", load(ASSETS + "textures/earth.jpg"))
	look.set_shader_parameter("axes", columns(about.earthAxes))
	look.set_shader_parameter("to_sun", vector(about.toSun))
	ball.material = look
	var earth := MeshInstance3D.new()
	earth.mesh = ball
	earth.position = vector(about.toEarth) * FAR * 0.97
	earth.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	heavens.add_child(earth)
