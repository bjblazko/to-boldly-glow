class_name Pane
extends MeshInstance3D
# A pane of glass, and the writing on it.

# Drawn over all that stands before it: in a cabin, whose walls are nearer than one can read; on a
# tablet. Set before the panes are made.
static var over := false

var look := ShaderMaterial.new()


func _init(size: Vector2, corner := 0.03, dense := 0.78) -> void:
	var quad := QuadMesh.new()
	quad.size = size
	look.shader = load("res://shaders/glass_over.gdshader" if over else "res://shaders/glass.gdshader")
	look.set_shader_parameter("size", size)
	look.set_shader_parameter("round", corner)
	look.set_shader_parameter("dense", maxf(dense, 0.93) if over else dense)
	look.render_priority = 10
	quad.material = look
	mesh = quad
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func resize(size: Vector2) -> void:
	(mesh as QuadMesh).size = size
	look.set_shader_parameter("size", size)


func glow(on: bool) -> void:
	var tween := create_tween()
	tween.tween_method(func(lit: float) -> void: look.set_shader_parameter("lit", lit), 0.0 if on else 1.0, 1.0 if on else 0.0, 0.12)


# A plain stripe of light in one colour, or running through several.
static func stripe(size: Vector2, color: Color, at: Vector3, colors: Array[Color] = []) -> MeshInstance3D:
	var made := StandardMaterial3D.new()
	made.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	made.no_depth_test = over
	made.render_priority = 11
	made.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	made.albedo_color = color
	if colors.size() > 1:
		var across := Gradient.new()
		across.offsets = range(colors.size()).map(func(i: int) -> float: return i / (colors.size() - 1.0))
		across.colors = colors
		var picture := GradientTexture2D.new()
		picture.gradient = across
		made.albedo_texture = picture
	var quad := QuadMesh.new()
	quad.size = size
	quad.material = made
	var node := MeshInstance3D.new()
	node.mesh = quad
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	node.position = at
	return node


# Writing `tall` m high (its line), over the pane.
static func label(said: String, tall: float, bold := false, wide := 0.0) -> Writing:
	var made := Writing.new(said, tall, bold, wide, over)
	made.position.z = 0.004
	return made
