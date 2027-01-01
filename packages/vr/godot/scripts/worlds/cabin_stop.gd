class_name CabinStop
extends Node3D
# A stop of the tours on board Eagle and Columbia: glowing frames round the controls it is about, each
# with its name (made in src/cabinStop.ts, in the craft's own frame), and a line leading there from
# before the eyes where one has to look far up or down.

const GOLD := Color(1.0, 0.78, 0.25)
# From this far up or down (radians) one is led there; the line begins so far before the eyes (m).
const LEADS_FROM := 0.35
const BEGINS := 0.42
# How far one can lean about (m).
const LEANS := 0.3

var _about: Dictionary


func _init(about: Dictionary) -> void:
	_about = about
	for frame: Dictionary in about.frames:
		var points := PackedVector3Array()
		for point: Array in frame.points:
			points.append(_vector(point))
		add_child(Ways.band_over(points, GOLD, 1.0, 0.006 * frame.far))
		add_child(_name_of(frame))
	_lead()


# On a dark plate, facing the eye: most of the cabin is light.
func _name_of(frame: Dictionary) -> Node3D:
	var made := Node3D.new()
	made.position = _vector(frame.at)
	made.basis = Basis.looking_at(made.position - _vector(_about.eye), _up())
	var said := Writing.new(frame.label, 0.036 * frame.far, true, 0.0, true)
	said.modulate = Color(1.0, 0.92, 0.7)
	var plate := MeshInstance3D.new()
	var sheet := QuadMesh.new()
	sheet.size = said.size + Vector2(0.024, 0.004) * float(frame.far)
	sheet.material = Ways.over_look(Color(0.02, 0.025, 0.07), 0.82)
	plate.mesh = sheet
	plate.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	made.add_child(plate)
	made.add_child(said)
	return made


func _up() -> Vector3:
	return Vector3.UP if _about.upright else Vector3.BACK


static func _vector(from: Array) -> Vector3:
	return Vector3(from[0], from[1], from[2])


# The place to stand at, in a world where the craft lies as `lies` has it.
func place(lies: Basis) -> Dictionary:
	var eye := lies * _vector(_about.eye)
	var way := lies * (_vector(_about.look) - _vector(_about.eye))
	return {"at": eye, "facing": rad_to_deg(atan2(way.x, -way.z)), "room": AABB(eye - Vector3.ONE * LEANS, Vector3.ONE * LEANS * 2.0)}


func _lead() -> void:
	var eye := _vector(_about.eye)
	var way := _vector(_about.look) - eye
	var up := _up()
	var level := way - up * way.dot(up)
	var steep := absf(atan2(way.dot(up), level.length()))
	if steep < LEADS_FROM:
		return
	# Along the way the look takes, ending at the frame's edge.
	var from := level.normalized()
	var to := way.normalized()
	var points := PackedVector3Array()
	for i in 13:
		points.append(eye + from.slerp(to, 0.25 + 0.4 * i / 12.0) * BEGINS)
	add_child(Ways.band_over(points, GOLD, 0.5, 0.002))
