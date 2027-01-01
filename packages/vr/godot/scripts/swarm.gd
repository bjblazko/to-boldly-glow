class_name Swarm
# Many small sheets in one mesh, each with its own data for the shader (CUSTOM0: four numbers,
# CUSTOM1: three more).

const CORNERS := [Vector2(-0.5, 0.5), Vector2(0.5, 0.5), Vector2(0.5, -0.5), Vector2(-0.5, -0.5)]
const TRIANGLES := [0, 1, 2, 0, 2, 3]


# Sheets of `size`, upright or `lying`, as many as there are `data`.
static func of(data: PackedVector4Array, more: PackedVector3Array, size := Vector2.ONE, lying := false) -> ArrayMesh:
	var corners := PackedVector3Array()
	var uvs := PackedVector2Array()
	var first := PackedFloat32Array()
	var second := PackedFloat32Array()
	var order := PackedInt32Array()
	for i in data.size():
		for corner: int in TRIANGLES:
			order.append(i * 4 + corner)
		for corner: Vector2 in CORNERS:
			var at := corner * size
			corners.append(Vector3(at.x, 0.0, -at.y) if lying else Vector3(at.x, at.y, 0.0))
			uvs.append(Vector2(corner.x + 0.5, 0.5 - corner.y))
			first.append_array([data[i].x, data[i].y, data[i].z, data[i].w])
			second.append_array([more[i].x, more[i].y, more[i].z, 0.0])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = corners
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_CUSTOM0] = first
	arrays[Mesh.ARRAY_CUSTOM1] = second
	arrays[Mesh.ARRAY_INDEX] = order
	var mesh := ArrayMesh.new()
	var four := Mesh.ARRAY_CUSTOM_RGBA_FLOAT
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays, [], {}, four << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT | four << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	return mesh
