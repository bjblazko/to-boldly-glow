class_name BodyShapes
# The shapes heavenly bodies are made of, each made once: the ball, Saturn's ring, the caps an aurora
# is seen in.

# Up to this size (m) a coarser ball looks the same: a hologram's planets need not cost as much as
# one that fills the sky.
const SMALL := 0.12

static var _ball: ArrayMesh
static var _small_ball: ArrayMesh
static var _ring: ArrayMesh
static var _ends: ArrayMesh


# A ball of radius 1 for a body `radius` m big, its poles on z, longitude 0 (the maps' middle) toward x.
static func ball(radius: float) -> ArrayMesh:
	if radius <= SMALL:
		if not _small_ball:
			_small_ball = _grid(48, 24, _on_ball)
		return _small_ball
	if not _ball:
		_ball = _grid(96, 64, _on_ball)
	return _ball


static func _on_ball(u: float, v: float) -> Array:
	var longitude := (u - 0.5) * TAU
	var latitude := (0.5 - v) * PI
	var at := Vector3(cos(latitude) * cos(longitude), cos(latitude) * sin(longitude), sin(latitude))
	return [at, at]


# The ball's two ends, as far as an aurora can be seen through them: down to 58 degrees from the pole.
static func caps() -> ArrayMesh:
	if not _ends:
		_ends = ArrayMesh.new()
		for side: float in [1.0, -1.0]:
			var cap := _grid(64, 16, func(u: float, v: float) -> Array:
				var out := deg_to_rad(58.0) * v
				var at := Vector3(sin(out) * cos(u * TAU), sin(out) * sin(u * TAU) * side, cos(out) * side)
				return [at, at])
			_ends.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, cap.surface_get_arrays(0))
	return _ends


static func ring() -> ArrayMesh:
	if not _ring:
		_ring = _grid(4, 128, func(u: float, v: float) -> Array:
			return [Vector3(cos(v * TAU), sin(v * TAU), 0.0) * lerpf(1.3, 2.3, u), Vector3.BACK])
	return _ring


static func _grid(across: int, down: int, at: Callable) -> ArrayMesh:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	var places := PackedVector3Array()
	var normals := PackedVector3Array()
	var uvs := PackedVector2Array()
	var corners := PackedInt32Array()
	for j in down + 1:
		for i in across + 1:
			var uv := Vector2(float(i) / across, float(j) / down)
			var point: Array = at.call(uv.x, uv.y)
			places.append(point[0])
			normals.append(point[1])
			uvs.append(uv)
			if i < across and j < down:
				var a := j * (across + 1) + i
				var b := a + across + 1
				corners.append_array([a, a + 1, b, a + 1, b + 1, b])
	arrays[Mesh.ARRAY_VERTEX] = places
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = corners
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh
