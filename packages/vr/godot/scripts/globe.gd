class_name Globe
# What is drawn on and through a globe that leans: its axis and its parallels.


# A ball's axes with its pole along `pole`, turned by `spin`.
static func standing(pole: Vector3, spin: float, radius: float) -> Basis:
	var across := pole.cross(Vector3.BACK).normalized()
	return (Basis(across, pole.cross(across), pole) * Basis(Vector3.BACK, spin)).scaled(Vector3.ONE * radius)


static func add_axis(to: Node3D, pole: Vector3, radius: float) -> void:
	to.add_child(Ways.band(PackedVector3Array([-pole * radius * 1.45, pole * radius * 1.45]), Color(1.0, 0.95, 0.8), 0.8, radius * 0.018))


static func add_parallel(to: Node3D, pole: Vector3, radius: float, latitude: float, color: Color) -> void:
	var points := Ways.circle(radius * 1.006 * cos(latitude), Basis(Quaternion(Vector3.UP, pole)))
	for i in points.size():
		points[i] += pole * radius * 1.006 * sin(latitude)
	to.add_child(Ways.band(points, color, 0.9, radius * 0.012))
