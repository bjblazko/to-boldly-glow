class_name EagleFlight
extends Node3D
# Eagle at a second of the mission: coming down on her engine along the way she flew, standing, or
# her upper stage lifting off the next day.

const LANDED := 369941.4
const LIFTOFF := 447720.79
# The engines' nozzles in Eagle's frame (m up), and how long the upper stage is seen (s).
const NOZZLES := {"descent": 0.45, "ascent": 2.45}
const SEEN := 60.0
# Below this (m) the engine blows the dust away.
const DUST_BELOW := 32.0
# The descent engine's light (m), and how wide it at least shows from afar: like a bright star.
const FLAME := 5.0
const STAR := 0.007

var eagle: Node3D
var ascent: Node3D
# How far the liftoff's blast has pushed the flag over (0 to 1).
var blown := 0.0
var _yaw := 0.0
var _way: Array
var _flame := Skies.glow(Color(1.0, 0.72, 0.45), FLAME, 1.2)
var _dust := MeshInstance3D.new()
# Where on the ground the dust is blown from.
var _under := Vector3.ZERO
var _dust_look := ShaderMaterial.new()


func _init(model: Node3D, yaw: float) -> void:
	eagle = model
	ascent = eagle.get_node("ascent")
	_yaw = yaw
	_way = JSON.parse_string(FileAccess.get_file_as_string("res://assets/landing.json"))
	add_child(eagle)
	add_child(_flame)
	var disc := PlaneMesh.new()
	disc.size = Vector2.ONE * 90.0
	_dust_look.shader = load("res://shaders/dust.gdshader")
	disc.material = _dust_look
	_dust.mesh = disc
	_dust.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_dust)


func show_at(get_now: float) -> void:
	eagle.get_node("descent").transform = Transform3D.IDENTITY
	_come_down(get_now)
	_rise(get_now - LIFTOFF)


# In flight far over the ground, seen from her own cabin: she is what stays.
func rest() -> void:
	eagle.transform = Transform3D(Basis(Vector3.UP, _yaw), Vector3.ZERO)
	_flame.visible = false
	_dust.visible = false


# Coming down as seen from her own cabin: she stays, and the ground comes up. Returns where it is.
func come_down_aboard(get_now: float) -> Transform3D:
	_come_down(get_now)
	var under := eagle.transform.affine_inverse()
	var dusty := _dust.visible
	rest()
	_dust.visible = dusty
	_lay_dust(eagle.transform * under)
	return eagle.transform * under


# Whether she is on the way whose every half second is known.
func is_near(get_now: float) -> bool:
	return get_now >= _way[0][0]


# Lifting off as seen from her own cabin: she stays, and the ground falls away. Returns where it is.
func rise_aboard(get_now: float) -> Transform3D:
	rest()
	_rise(get_now - LIFTOFF)
	var under := ascent.transform.affine_inverse()
	ascent.transform = Transform3D.IDENTITY
	ascent.visible = true
	eagle.get_node("descent").transform = under
	_flame.visible = false
	_dust.visible = false
	return eagle.transform * under * eagle.transform.affine_inverse()


func _come_down(get_now: float) -> void:
	var at := clampf((get_now - _way[0][0]) / (_way[1][0] - _way[0][0]), 0.0, _way.size() - 1.001)
	var a: Array = _way[int(at)]
	var b: Array = _way[int(at) + 1]
	var share := at - int(at)
	eagle.position = Vector3(a[1], a[2], a[3]).lerp(Vector3(b[1], b[2], b[3]), share)
	if get_now >= LANDED + 3.0:
		eagle.position = Vector3.ZERO
	eagle.basis = Basis(Vector3.BACK, -lerpf(a[4], b[4], share)) * Basis(Vector3.UP, _yaw)
	var burns := get_now < LANDED
	_burn("descent", burns, eagle.position)
	_blow(smoothstep(DUST_BELOW, 3.0, eagle.position.y) if burns else 1.0 - smoothstep(LANDED, LANDED + 3.0, get_now), get_now)


func _burn(engine: String, burns: bool, from: Vector3) -> void:
	_flame.visible = burns
	_flame.position = from + eagle.basis.y * (NOZZLES[engine] - 0.6)
	var eye := get_viewport().get_camera_3d()
	var far := eye.global_position.distance_to(_flame.global_position) if eye else 0.0
	_flame.scale = Vector3.ONE * maxf(FLAME, far * STAR)


func _blow(strength: float, now: float) -> void:
	_dust.visible = strength > 0.01
	_dust_look.set_shader_parameter("strength", strength)
	_dust_look.set_shader_parameter("now", fmod(now, 1000.0))
	_under = Vector3(eagle.position.x, 0.35, eagle.position.z)
	_lay_dust(Transform3D.IDENTITY)


# On the ground under her, wherever that lies.
func _lay_dust(ground: Transform3D) -> void:
	_dust.transform = ground * Transform3D(Basis.IDENTITY, _under)
	_dust_look.set_shader_parameter("home", _dust.transform.affine_inverse())


# Straight up for ten seconds, then tipping over to the west; the engine a third stronger than the
# Moon pulls.
func _rise(t: float) -> void:
	var over := maxf(0.0, t - 10.0)
	ascent.position = Vector3(0, 0.5 * 1.75 * maxf(t, 0.0) ** 2, 0.35 * over * over)
	ascent.rotation.x = minf(over * 0.09, 0.9)
	ascent.visible = t < SEEN
	var fall := clampf((t - 0.4) / 2.2, 0.0, 1.0)
	blown = fall * fall
	if t > 0.0:
		_burn("ascent", t < SEEN, eagle.basis * ascent.position)
		_blow(1.0 - smoothstep(1.0, 5.0, t), t)
