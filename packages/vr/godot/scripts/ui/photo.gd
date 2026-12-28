class_name Photo
extends Node3D
# A photograph from the time, hung in the room with what it shows under it.

const WIDE := 1.0
const TALLEST := 0.78
const EDGE := 0.022

# Its upper edge (m over its middle).
var top := 0.0


func _init(file: String, caption: String) -> void:
	var picture: Texture2D = load("res://assets/textures/photo-" + file)
	var size := Vector2(WIDE, WIDE * picture.get_height() / picture.get_width())
	if size.y > TALLEST:
		size *= TALLEST / size.y
	var words := Pane.label(caption, 0.03, false, maxf(size.x, 0.6))
	var whole := Vector2(maxf(size.x, 0.6) + EDGE * 2.0, size.y + words.size.y + EDGE * 3.0)
	top = whole.y / 2.0
	add_child(Pane.new(whole, 0.02, 0.86))
	var sheet := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = size
	quad.material = _look(picture)
	sheet.mesh = quad
	sheet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sheet.position = Vector3(0, whole.y / 2.0 - EDGE - size.y / 2.0, 0.003)
	add_child(sheet)
	words.from_corner = true
	words.position = Vector3(-whole.x / 2.0 + EDGE, -whole.y / 2.0 + EDGE + words.size.y, 0.004)
	add_child(words)


func _look(picture: Texture2D) -> StandardMaterial3D:
	var look := StandardMaterial3D.new()
	look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	look.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	look.albedo_texture = picture
	look.albedo_color = Color(0.92, 0.92, 0.92)
	look.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	look.no_depth_test = Pane.over
	look.render_priority = 11
	return look
