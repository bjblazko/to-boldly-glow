class_name Bodies
# The Sun, planets and moons as balls of any size, turned as they stand on a day (days since J2000);
# and where they are then.

const TEXTURES := "res://assets/textures/"
# How far out the corona's picture goes (Sun radii, exportCorona.ts).
const CORONA_REACH := 6.0
const OBLIQUITY := deg_to_rad(23.4392911)

static var _orbits: PackedFloat32Array


static func today() -> float:
	return (Time.get_unix_time_from_system() - 946728000.0) / 86400.0


static func about(id: String) -> Dictionary:
	for one: Dictionary in Skies.sky().bodies + Skies.sky().moons:
		if one.id == id:
			return one
	return {}


static func moons_of(id: String) -> Array:
	return Skies.sky().moons.filter(func(moon: Dictionary) -> bool: return moon.parent == id)


# Where a planet is (AU from the Sun): a smooth curve through the exported places. Past the table's
# end (2060) it stays at the end.
static func place(id: String, day: float) -> Vector3:
	if _orbits.is_empty():
		_orbits = FileAccess.get_file_as_bytes("res://assets/orbits.bin").to_float32_array()
	for row: Dictionary in Skies.sky().orbits:
		if row.id == id:
			var at := clampf(day / row.step + 1.0, 1.0, row.count - 2.001)
			var i := int(at)
			var first := int(row.first) + i
			return _point(first).cubic_interpolate(_point(first + 1), _point(first - 1), _point(first + 2), at - i)
	return Vector3.ZERO


static func _point(index: int) -> Vector3:
	return Vector3(_orbits[index * 3], _orbits[index * 3 + 1], _orbits[index * 3 + 2])


# How a body stands: its own x (longitude 0), y (90 degrees east) and z (north pole) in the world.
static func axes(id: String, day: float) -> Basis:
	var one := about(id)
	if one.has("parent"):
		return _moon_axes(one, day)
	if id == "earth":
		var sidereal := deg_to_rad(fmod(280.46062 + 360.98564737 * day, 360.0))
		return Basis(Vector3.RIGHT, -PI / 2.0) * Basis(Vector3.RIGHT, -OBLIQUITY) * Basis(Vector3.BACK, sidereal)
	var pole := Skies.vector(one.pole)
	var across := pole.cross(Vector3.RIGHT).normalized()
	var turn := fmod(day * 24.0 / one.hours, 1.0) * TAU
	return Basis(across.cross(pole), across, pole) * Basis(Vector3.BACK, turn)


# A moon keeps one face (longitude 0) toward its planet.
static func _moon_axes(moon: Dictionary, day: float) -> Basis:
	var out := moon_way(moon, day)
	var pole := Skies.vector(moon.along).cross(Skies.vector(moon.across)).normalized()
	return Basis(-out, pole.cross(-out), pole)


static func moon_way(moon: Dictionary, day: float) -> Vector3:
	var angle := deg_to_rad(moon.atEpoch) + fmod(day / moon.days, 1.0) * TAU
	return Skies.vector(moon.along) * cos(angle) + Skies.vector(moon.across) * sin(angle)


# A body `radius` m big. `to_sun`: the Sun's direction from it.
static func make(id: String, radius: float, to_sun: Vector3, day := today()) -> Node3D:
	var node := Node3D.new()
	node.set_meta("id", id)
	var ball := MeshInstance3D.new()
	ball.name = "ball"
	ball.mesh = BodyShapes.ball(radius)
	ball.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ball.basis = axes(id, day).scaled(Vector3.ONE * radius)
	ball.material_override = _sun_look() if id == "sun" else _look(id, to_sun)
	node.add_child(ball)
	var one := about(id)
	if id == "sun":
		node.add_child(Skies.glow(Color(1.0, 0.45, 0.25), radius * 4.2, 1.0, 4.0))
		node.add_child(corona(radius))
	elif one.get("airStrength", 0.0) > 0.0:
		node.add_child(_air(one, radius, to_sun))
	# Not under the observatory (1 km big, its day side below one): it would cost and not show.
	if id == "earth" and radius > 0.1 and radius < 1000.0:
		node.add_child(_aurora(ball.basis, to_sun))
	if id == "saturn":
		node.add_child(_rings(ball.basis, to_sun))
	return node


static func light(node: Node3D, to_sun: Vector3) -> void:
	for child in node.get_children():
		if child is MeshInstance3D and child.material_override is ShaderMaterial:
			child.material_override.set_shader_parameter("to_sun", to_sun)


static func turn(node: Node3D, day: float) -> void:
	var ball: MeshInstance3D = node.get_node("ball")
	ball.basis = axes(node.get_meta("id"), day).scaled(Vector3.ONE * ball.scale.x)


static func _sun_look() -> ShaderMaterial:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/sun.gdshader")
	look.set_shader_parameter("map", load(TEXTURES + "sun.jpg"))
	return look


static func _look(id: String, to_sun: Vector3) -> ShaderMaterial:
	var one := about(id)
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/planet.gdshader")
	look.set_shader_parameter("to_sun", to_sun)
	var map: String = one.map
	if map == "":
		look.set_shader_parameter("map", _plain())
	else:
		look.set_shader_parameter("map", load(TEXTURES + map))
	if map == "" or one.grey:
		look.set_shader_parameter("tint", Color(one.color[0], one.color[1], one.color[2]) * 1.35)
	if one.get("airStrength", 0.0) > 0.0:
		look.set_shader_parameter("air", Skies.vector(one.air))
		look.set_shader_parameter("air_strength", one.airStrength)
	_set_material(look, one.material)
	match id:
		"earth":
			look.set_shader_parameter("night", load(TEXTURES + "earth_night.png"))
			look.set_shader_parameter("clouds", load(TEXTURES + "clouds.jpg"))
		"moon":
			look.set_shader_parameter("relief", load(TEXTURES + "moon-relief.jpg"))
			look.set_shader_parameter("relief_strength", 6.0)
		"saturn":
			look.set_shader_parameter("ringed", true)
			look.set_shader_parameter("ring", load(TEXTURES + "saturn_ring.png"))
	return look


# What it is made of (../../app/src/bodies/surfaceMaterial.ts).
static func _set_material(look: ShaderMaterial, made: Dictionary) -> void:
	look.set_shader_parameter("surface", Vector4(made.roughness, made.specular, made.regolith, made.limbDarkening))
	look.set_shader_parameter("map_relief", made.relief)
	for part: String in ["ocean", "ice"]:
		if made.has(part):
			look.set_shader_parameter(part, Vector3(made[part].roughness, made[part].specular, 1.0))
	if made.has("twilight"):
		look.set_shader_parameter("twilight", _with(made.twilight))
	look.set_shader_parameter("cloud_shadow", made.get("cloudShadow", 0.0))


static func _with(light: Dictionary) -> Vector4:
	return Vector4(light.color[0], light.color[1], light.color[2], light.strength)


static func _aurora(stands: Basis, to_sun: Vector3) -> Node3D:
	var node := MeshInstance3D.new()
	node.mesh = BodyShapes.caps()
	node.basis = stands.scaled(Vector3.ONE * 1.065)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/aurora.gdshader")
	look.set_shader_parameter("to_sun", to_sun)
	node.material_override = look
	return node


# `full`: 0 beside the bright disc, 1 with the Sun covered.
static func corona(radius: float, full := 0.0) -> MeshInstance3D:
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/corona.gdshader")
	look.set_shader_parameter("picture", load(TEXTURES + "corona.png"))
	quad.material = look
	var node := MeshInstance3D.new()
	node.mesh = quad
	node.scale = Vector3.ONE * radius * CORONA_REACH * 2.0
	node.extra_cull_margin = radius * 12.0
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	open_corona(node, full)
	return node


static func open_corona(node: MeshInstance3D, full: float) -> void:
	var look: ShaderMaterial = (node.mesh as QuadMesh).material
	look.set_shader_parameter("strength", lerpf(0.09, 0.95, full))
	look.set_shader_parameter("flames", full * 1.6)


static func _plain() -> Texture2D:
	var image := Image.create(1, 1, false, Image.FORMAT_RGB8)
	image.fill(Color(0.8, 0.8, 0.8))
	return ImageTexture.create_from_image(image)


static func _air(one: Dictionary, radius: float, to_sun: Vector3) -> MeshInstance3D:
	var shell := MeshInstance3D.new()
	shell.mesh = BodyShapes.ball(radius)
	shell.scale = Vector3.ONE * radius * 1.025
	shell.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/air.gdshader")
	look.set_shader_parameter("air", Skies.vector(one.air))
	look.set_shader_parameter("strength", one.airStrength)
	var made: Dictionary = one.material
	look.set_shader_parameter("deep", 1.0 if made.limbDarkening >= 0.3 else 0.0)
	look.set_shader_parameter("backlit", 0.5 if made.limbDarkening >= 0.3 else 1.0)
	look.set_shader_parameter("sunset", Vector4(1.0, 0.45, 0.2, 0.8) if one.id == "earth" else (_with(made.twilight) if made.has("twilight") else Vector4.ZERO))
	look.set_shader_parameter("to_sun", to_sun)
	shell.material_override = look
	return shell


static func _rings(stands: Basis, to_sun: Vector3) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = BodyShapes.ring()
	node.basis = stands
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/ring.gdshader")
	look.set_shader_parameter("map", load(TEXTURES + "saturn_ring.png"))
	look.set_shader_parameter("to_sun", to_sun)
	node.material_override = look
	return node
