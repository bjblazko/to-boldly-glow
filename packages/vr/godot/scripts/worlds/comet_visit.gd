class_name CometVisit
extends World
# Before each of the great comets on the day it was nearest the Sun: the dark lump of ice and dust, its
# coma round it, the two tails streaming away from the Sun. One flies round it, and through them.

# How much larger than in the hologram all is drawn (m a metre), and the nucleus itself (m across).
const LARGER := 40.0
const NUCLEUS := 0.5
const TO_SUN := Vector3(-0.86, 0.22, 0.34)
const FARTHEST := 60.0

var _comet: Comet
var _nucleus: Node3D


static func all() -> Array:
	return SmallBodies.catalog().filter(func(one: Dictionary) -> bool: return one.kind == "comet")


static func index_of(id: String) -> int:
	return all().find_custom(func(one: Dictionary) -> bool: return one.id == id)


func _init() -> void:
	super()
	moves = Moves.FLY
	pace = 3.0
	for one: Dictionary in all():
		places.append({"at": Vector3(1.6, 0.5, 8.5), "facing": 0.0, "text": "small-" + one.id})


func _ready() -> void:
	var to_sun := TO_SUN.normalized()
	add_child(Skies.environment(to_sun, 1.0, Color(0.05, 0.05, 0.06), Basis.IDENTITY, Color(0.03, 0.04, 0.045)))
	add_child(Skies.sunlight(to_sun, 3.0))
	heavens.add_child(Skies.stars())
	var sun := Skies.glow(Color(1.0, 0.95, 0.85), 420.0, 1.7, 7.0)
	sun.position = to_sun * 3500.0
	heavens.add_child(sun)
	_nucleus = lump()
	add_child(_nucleus)


func arrive(index: int) -> void:
	if _comet:
		_comet.queue_free()
	_comet = Comet.new(all()[index])
	_comet.show_near(TO_SUN.normalized(), LARGER)
	add_child(_comet)


func _process(delta: float) -> void:
	_nucleus.rotate(Vector3(0.2, 0.95, 0.1).normalized(), delta * 0.12)


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	return to.limit_length(FARTHEST) if to.length() > NUCLEUS * 1.4 else to.normalized() * NUCLEUS * 1.4


# Darker than coal, and no ball: a sphere pushed in and out.
static func lump() -> MeshInstance3D:
	var noise := FastNoiseLite.new()
	noise.seed = 67
	noise.frequency = 0.9
	var ball := SphereMesh.new()
	ball.radius = NUCLEUS / 2.0
	ball.height = NUCLEUS
	ball.radial_segments = 48
	ball.rings = 32
	var arrays := ball.get_mesh_arrays()
	var corners: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	for i in corners.size():
		var out := corners[i].normalized()
		corners[i] = out * Vector3(1.35, 0.8, 0.85) * NUCLEUS / 2.0 * (1.0 + 0.5 * noise.get_noise_3dv(out) + 0.09 * noise.get_noise_3dv(out * 4.0))
	arrays[Mesh.ARRAY_VERTEX] = corners
	var rough := SurfaceTool.new()
	rough.create_from_arrays(arrays)
	rough.generate_normals()
	var look := StandardMaterial3D.new()
	look.albedo_color = Color(0.42, 0.38, 0.35)
	look.roughness = 1.0
	look.metallic_specular = 0.0
	var node := MeshInstance3D.new()
	node.mesh = rough.commit()
	node.material_override = look
	return node


func flares_from() -> Vector3:
	return TO_SUN.normalized()
