class_name Comet
extends Node3D
# A comet in the hologram: its coma, and the two tails it grows near the Sun - the ions' straight
# away from her, the dust's lagging behind (the web app's cometActivity.ts).

const SEGMENTS := 96
const HALF_ACTIVE_AU := 2.4
const ION_AU := 0.32
const DUST_AU := 0.2
const DUST_BEND := 0.35
# How big the light round a lively nucleus is (m).
const COMA := 0.05

static var _ribbon: ArrayMesh

var _orbit: Dictionary
var _vigor: float
var _ions := _tail(Color(0.42, 0.62, 1.0), 0.05, false)
var _dust := _tail(Color(1.0, 0.88, 0.7), 0.22, true)
var _coma := Skies.glow(Color(0.62, 1.0, 0.82), COMA, 1.0, 5.0)


func _init(orbit: Dictionary) -> void:
	_orbit = orbit
	_vigor = clampf(pow(orbit.radiusKm / 5.0, 0.6), 0.5, 3.0)
	for part: Node3D in [_ions, _dust, _coma]:
		add_child(part)


func show_day(day: float) -> void:
	var au := Kepler.place(_orbit, day)
	var off := au.length()
	# How many metres an AU is out there (the slope of Orrery.squeezed).
	var metres := Orrery.AU if Orrery.far_apart else 1.0 / (1.0 + 1.25 * off)
	position = Orrery.squeezed(au)
	_show(au / off, Kepler.heading(_orbit, day), off, metres)


# As it was nearest the Sun, so many times larger, for one who stands before it; it climbs, its
# dust lags below.
func show_near(to_sun: Vector3, larger: float) -> void:
	var away := -to_sun
	var heading := (Vector3.UP - away * away.y).normalized()
	_show(away, heading, _orbit.semiMajorAxisAu * (1.0 - _orbit.eccentricity), larger, larger)


# `metres`: how many an AU is; `coma`: how many times larger than in the hologram.
func _show(away: Vector3, heading: Vector3, off: float, metres: float, coma := 1.0) -> void:
	var active := _vigor / (1.0 + pow(off / HALF_ACTIVE_AU, 4.0))
	var long := metres * active / sqrt(maxf(off, 0.3))
	_stretch(_ions, away, Vector3.ZERO, ION_AU * long, 1.1 * minf(active, 1.5))
	_stretch(_dust, away, -heading * DUST_BEND, DUST_AU * long, 0.6 * minf(active, 1.5))
	_coma.scale = Vector3.ONE * COMA * coma * (0.35 + 0.65 * minf(active, 1.5))


static func _stretch(tail: MeshInstance3D, away: Vector3, bend: Vector3, reach: float, strength: float) -> void:
	tail.visible = reach > 0.004
	var look: ShaderMaterial = tail.material_override
	look.set_shader_parameter("away", away)
	look.set_shader_parameter("bend", bend)
	look.set_shader_parameter("reach", reach)
	look.set_shader_parameter("strength", strength)


static func _tail(color: Color, width: float, dust: bool) -> MeshInstance3D:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/comet.gdshader")
	look.set_shader_parameter("color", Vector3(color.r, color.g, color.b))
	look.set_shader_parameter("width", width)
	look.set_shader_parameter("dust", dust)
	var node := MeshInstance3D.new()
	node.mesh = _strip()
	node.material_override = look
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


static func _strip() -> ArrayMesh:
	if _ribbon:
		return _ribbon
	var places := PackedVector3Array()
	var uvs := PackedVector2Array()
	for i in SEGMENTS + 1:
		for side in 2:
			places.append(Vector3.ZERO)
			uvs.append(Vector2(float(i) / SEGMENTS, side))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = places
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	_ribbon = ArrayMesh.new()
	_ribbon.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLE_STRIP, arrays)
	# The shader puts the corners where they belong.
	_ribbon.custom_aabb = AABB(Vector3.ONE * -1.0, Vector3.ONE * 2.0)
	return _ribbon
