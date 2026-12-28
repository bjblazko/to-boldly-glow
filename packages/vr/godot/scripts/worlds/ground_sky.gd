class_name GroundSky
extends Node3D
# The sky as seen from the ground: the Moon of an evening or a morning, and a solar eclipse, over
# dark hills.

# How high the eclipsed Sun stands (degrees), and how large she is drawn.
const SUN_UP := 24.0
const SUN_SIZE := deg_to_rad(4.2)

var around: WorldEnvironment
var _dusk := ShaderMaterial.new()
var _time := 0.0
# The Moon's distance from the Sun (its radii), its size to the Sun's, the glasses.
var _sky := Vector3.ONE
# What one sees beside the Sun: "through the glasses", "corona".
var _told: Writing


func _init() -> void:
	_dusk.shader = load("res://shaders/dusk_sky.gdshader")
	around = Skies.lit_by(_dusk, 0.4)


func clear() -> void:
	for child in get_children():
		child.queue_free()


func _begin() -> void:
	clear()
	_land()


# The eclipse goes on to its next chapter from where it is.
func go_on() -> void:
	_time = 0.0


# Where something stands in the sky: so far round from north, so high (degrees).
static func _up_there(round_to: float, high: float) -> Vector3:
	var a := deg_to_rad(round_to)
	return Vector3(sin(a) * cos(deg_to_rad(high)), sin(deg_to_rad(high)), -cos(a) * cos(deg_to_rad(high)))


func show_evening(told: Dictionary) -> void:
	_begin()
	var moon_high: float = told.moonAltitudeDegrees
	var sun_high: float = told.sunAltitudeDegrees
	var age: float = told.moonAgeDegrees
	var share := (cos(deg_to_rad(age)) - sin(deg_to_rad(moon_high)) * sin(deg_to_rad(sun_high))) / (cos(deg_to_rad(moon_high)) * cos(deg_to_rad(sun_high)))
	var apart := rad_to_deg(acos(clampf(share, -1.0, 1.0)))
	# Waxing the Sun has set to its right, in the west; waning it comes up to its left.
	var to_moon := _up_there(0.0, moon_high)
	var to_sun := _up_there(apart if age <= 180.0 else -apart, sun_high)
	_dusk.set_shader_parameter("eclipse", false)
	_dusk.set_shader_parameter("to_sun", to_sun)
	_dusk.set_shader_parameter("altitude", sun_high)
	# Drawn some 23 times larger than it is, so that its phase is plain to see.
	var ball := Bodies.make("moon", 200.0 * tan(deg_to_rad(6.0)), to_sun)
	ball.position = to_moon * 200.0 + Vector3(0, 1.6, 0)
	var face: MeshInstance3D = ball.get_node("ball")
	var toward := -to_moon
	var pole := (Vector3.UP - toward * toward.y).normalized()
	face.basis = Basis(toward, pole.cross(toward), pole).scaled(Vector3.ONE * face.scale.x)
	var look: ShaderMaterial = face.material_override
	look.shader = load("res://shaders/planet_by_day.gdshader")
	look.render_priority = -100
	look.set_shader_parameter("earthshine", 0.03)
	add_child(ball)


# The dark land round one, low hills along the horizon.
func _land() -> void:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var hills := FastNoiseLite.new()
	hills.frequency = 0.012
	var rim: Array[Vector3] = []
	for i in 181:
		var way := Vector3(sin(TAU * i / 180.0), 0, -cos(TAU * i / 180.0))
		rim.append(way * 480.0 + Vector3.UP * (6.0 + 14.0 * absf(hills.get_noise_2d(way.x * 300.0, way.z * 300.0)) * 2.0))
	for i in 180:
		var low := [rim[i] * Vector3(0.9, 0, 0.9), rim[i + 1] * Vector3(0.9, 0, 0.9)]
		for corner: Vector3 in [Vector3.ZERO, low[0], low[1], low[0], rim[i], rim[i + 1], low[0], rim[i + 1], low[1]]:
			tool.add_vertex(corner)
	var look := StandardMaterial3D.new()
	look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	look.cull_mode = BaseMaterial3D.CULL_DISABLED
	look.albedo_color = Color(0.035, 0.04, 0.05)
	var land := MeshInstance3D.new()
	land.mesh = tool.commit()
	land.material_override = look
	land.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(land)


func show_eclipse(told: Dictionary) -> void:
	_begin()
	var to_sun := _up_there(0.0, SUN_UP)
	_dusk.set_shader_parameter("eclipse", true)
	_dusk.set_shader_parameter("to_sun", to_sun)
	_dusk.set_shader_parameter("sun_size", sin(SUN_SIZE))
	_told = MoonMarks.line("corona", Vector3.ZERO, 1.3)
	add_child(_told)
	_name_sight(told)
	_time = 0.0
	_sky = Vector3(told.skySeparation, told.moonSizeRatio, told.glasses)
	_place_moon()


# The Moon slides in from the right (the west), up along the Sun's way.
func _place_moon() -> void:
	var apart := _sky.x
	var to_sun := _up_there(0.0, SUN_UP)
	var ratio := _sky.y
	_dusk.set_shader_parameter("moon_ratio", ratio)
	_dusk.set_shader_parameter("glasses", _sky.z)
	var off := Vector3(1, 0.35, 0).normalized() * apart * sin(SUN_SIZE)
	_dusk.set_shader_parameter("to_moon", to_sun + off)
	_dusk.set_shader_parameter("covered", covered(maxf(apart, 0.0), ratio))


func _name_sight(told: Dictionary) -> void:
	var glasses: bool = told.glasses > 0.5
	_told.visible = glasses or (told.skySeparation < 0.02 and told.moonSizeRatio > 1.0)
	_told.text = Words.labels("sky")["eclipseGlasses" if glasses else "corona"]
	_told.position = _up_there(0.0, SUN_UP) * 60.0 + Vector3(0, 1.6, 0) + (Vector3(0, -8.5, 0) if glasses else Vector3(11.0, 9.0, 0))


# Where the Moon is before the Sun, its size and the glasses, on their way to what is told now.
func move_on(told: Dictionary, delta: float) -> void:
	_time += delta
	var apart: float = told.skySeparation
	if apart > 0.2:
		apart = maxf(0.0, apart - _time * 0.004)
	_name_sight(told)
	_sky = _sky.lerp(Vector3(apart, told.moonSizeRatio, told.glasses), 1.0 - exp(-delta * 0.9))
	_place_moon()


# How much of the Sun a disc `ratio` times as large covers, `apart` Sun radii from its middle.
static func covered(apart: float, ratio: float) -> float:
	if apart >= 1.0 + ratio:
		return 0.0
	if apart <= absf(ratio - 1.0):
		return minf(1.0, ratio * ratio)
	var a := acos((apart * apart + 1.0 - ratio * ratio) / (2.0 * apart))
	var b := acos((apart * apart + ratio * ratio - 1.0) / (2.0 * apart * ratio))
	return (a - sin(2.0 * a) / 2.0 + ratio * ratio * (b - sin(2.0 * b) / 2.0)) / PI
