class_name PadLand
# The Cape round pad 39A: the aerial photographs, with grass and gravel where one stands.


static func make(noise: Texture2D) -> MeshInstance3D:
	var look := ShaderMaterial.new()
	look.shader = load("res://shaders/land.gdshader")
	look.set_shader_parameter("noise", noise)
	look.set_shader_parameter("grain", _grain())
	look.set_shader_parameter("near_picture", load("res://assets/textures/pad-launch-pad.jpg"))
	look.set_shader_parameter("cape", load("res://assets/textures/launch-cape.jpg"))
	var plate := PlaneMesh.new()
	plate.size = Vector2.ONE * 9000.0
	plate.subdivide_width = 24
	plate.subdivide_depth = 24
	plate.material = look
	var node := MeshInstance3D.new()
	node.mesh = plate
	node.position.y = -0.4
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node


# Many fine grains, seamless.
static func _grain() -> NoiseTexture2D:
	var fine := FastNoiseLite.new()
	fine.frequency = 0.09
	fine.fractal_octaves = 3
	var picture := NoiseTexture2D.new()
	picture.noise = fine
	picture.seamless = true
	picture.generate_mipmaps = true
	picture.width = 512
	picture.height = 512
	return picture
