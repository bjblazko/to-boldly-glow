class_name Pointer
extends Node3D
# A ray out of a hand (or, on a tablet, out of the eyes toward a tap) that finds what can be chosen.

const REACH := 14.0

var on: Touchable
var _ray := MeshInstance3D.new()
var _spot: MeshInstance3D
var _tick := AudioStreamPlayer.new()

signal felt


func _ready() -> void:
	var line := BoxMesh.new()
	line.size = Vector3(0.003, 0.003, 1.0)
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/beam.gdshader")
	line.material = look
	_ray.mesh = line
	_ray.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_ray.visible = false
	add_child(_ray)
	_spot = Skies.glow(Color(0.6, 0.88, 1.0), 0.035, 1.4)
	_spot.visible = false
	_spot.top_level = true
	add_child(_spot)
	_tick.stream = load("res://assets/audio/tick.wav")
	add_child(_tick)


# Looks along this node's -z; `faint`: how far the ray shows when it finds nothing (m).
func look(faint := 0.0) -> void:
	var from := global_position
	var way := -global_basis.z.normalized()
	var hit := find(from, way)
	_be_on(hit.get("collider") as Touchable)
	var far: float = from.distance_to(hit.position) if on else faint
	_ray.visible = far > 0.0
	_ray.scale.z = maxf(far, 0.001)
	_ray.position.z = -far / 2.0
	_spot.visible = on != null
	if on:
		_spot.global_position = hit.position - way * 0.01


func find(from: Vector3, way: Vector3) -> Dictionary:
	var ask := PhysicsRayQueryParameters3D.create(from, from + way * REACH, Touchable.LAYER)
	ask.collide_with_areas = true
	ask.collide_with_bodies = false
	return get_world_3d().direct_space_state.intersect_ray(ask)


func rest() -> void:
	_be_on(null)
	_ray.visible = false
	_spot.visible = false


func _be_on(what: Touchable) -> void:
	if what == on and (on == null or is_instance_valid(on)):
		return
	if is_instance_valid(on):
		on.found.emit(false)
	on = what
	if on:
		on.found.emit(true)
		_tick.play()
		felt.emit()


func choose() -> bool:
	if not is_instance_valid(on):
		return false
	on.chosen.emit()
	return true
