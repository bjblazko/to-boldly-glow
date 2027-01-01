class_name Ways
# Lines through the room, as thin bands of light always turned a little toward one from every side:
# two crossed strips.


static func _strip(points: PackedVector3Array, thick: float, over: bool) -> Array:
	var places := PackedVector3Array()
	var uvs := PackedVector2Array()
	var last := points.size() - 1
	for i in points.size():
		var along := (points[mini(i + 1, last)] - points[maxi(i - 1, 0)]).normalized()
		var side := along.cross(Vector3.UP if absf(along.y) < 0.95 else Vector3.RIGHT).normalized()
		if over:
			side = side.cross(along)
		for way: float in [-0.5, 0.5]:
			places.append(points[i] + side * thick * way)
			uvs.append(Vector2(float(i) / last, way + 0.5))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = places
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	return arrays


static func _node(points: PackedVector3Array, thick: float, look: ShaderMaterial) -> MeshInstance3D:
	var mesh := ArrayMesh.new()
	for over in [false, true]:
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLE_STRIP, _strip(points, thick, over))
		mesh.surface_set_material(mesh.get_surface_count() - 1, look)
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


static func band(points: PackedVector3Array, color: Color, strength := 0.6, thick := 0.006) -> MeshInstance3D:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/beam.gdshader")
	look.set_shader_parameter("color", color)
	look.set_shader_parameter("strength", strength)
	return _node(points, thick, look)


# A band seen through whatever stands before it.
static func band_over(points: PackedVector3Array, color: Color, strength: float, thick: float) -> MeshInstance3D:
	return _node(points, thick, over_look(color, strength))


static func over_look(color: Color, strength: float) -> ShaderMaterial:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/frame.gdshader")
	look.render_priority = 11
	look.set_shader_parameter("color", color)
	look.set_shader_parameter("strength", strength)
	return look


# A way that is drawn as it is gone: set "until" and "from" (0 to 1) on its material_override.
static func gone(points: PackedVector3Array, color: Color, thick := 0.008) -> MeshInstance3D:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/way.gdshader")
	look.set_shader_parameter("color", color)
	var node := _node(points, thick, look)
	node.material_override = look
	return node


# The places along a circle (m), the first again at its end.
static func circle(radius: float, basis_of := Basis.IDENTITY, count := 72) -> PackedVector3Array:
	var points := PackedVector3Array()
	for i in count + 1:
		var a := TAU * i / count
		points.append(basis_of * Vector3(cos(a) * radius, 0, sin(a) * radius))
	return points
