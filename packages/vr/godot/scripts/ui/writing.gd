class_name Writing
extends MeshInstance3D
# Writing in the room. Godot's own Label3D stays empty on the Neo 3 (its size there is zero), so the
# words are painted once into a picture, which then hangs on a plain rectangle.

enum Turned { NOT, UPRIGHT, WHOLLY }

const POINTS := 48
const EDGE := 4
# Short words (names, buttons) come up again and again: the pictures of so many are kept.
const KEPT := 64
const KEPT_PICTURES := 160

static var _kept: Dictionary[String, Texture2D] = {}

var text := "":
	set(said):
		if said != text:
			text = said
			_lay_out()
# How wide a line may be (m; 0: as long as it is), and how high one is.
var wide := 0.0
var tall := 0.03
var bold := false
# Said anew all the time (a running date, the words on the radio): painted into one lasting picture. To
# fetch a picture back for keeping holds the headset up for three frames.
var running := false
# From its upper left corner instead of its middle.
var from_corner := false:
	set(on):
		from_corner = on
		_place_quad()
var modulate := Color(0.93, 0.96, 1.0):
	set(color):
		modulate = color
		_look.set_shader_parameter("ink", color)
var turned := Turned.NOT:
	set(how):
		turned = how
		_look.set_shader_parameter("turned", how)
# What it measures (m).
var size := Vector2.ZERO
var _look := ShaderMaterial.new()
var _quad := QuadMesh.new()
var _painter: SubViewport


func _init(said: String, high: float, heavy := false, width := 0.0, over := false) -> void:
	tall = high
	bold = heavy
	wide = width
	_look.shader = load("res://shaders/writing_over.gdshader" if over else "res://shaders/writing.gdshader")
	_look.render_priority = 12
	_look.set_shader_parameter("ink", modulate)
	_quad.material = _look
	mesh = _quad
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	extra_cull_margin = 0.5
	text = said


func _pixel() -> float:
	return tall / 58.0


# How wide a line may be, in the picture (-1: as long as it is).
func _line() -> float:
	return wide / _pixel() if wide > 0.0 else -1.0


func _pixels() -> Vector2:
	return Words.font(bold).get_multiline_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, _line(), POINTS)


func _lay_out() -> void:
	var needs := _pixels()
	size = needs * _pixel()
	_quad.size = _canvas_size() * _pixel()
	_place_quad()
	if is_inside_tree():
		_paint()


func _place_quad() -> void:
	_quad.center_offset = Vector3(_quad.size.x / 2.0 - EDGE * _pixel(), EDGE * _pixel() - _quad.size.y / 2.0, 0) if from_corner else Vector3.ZERO


func _ready() -> void:
	_paint()


func _paint() -> void:
	visible = text != ""
	if running and text != "":
		_paint_again()
		return
	# What is still being painted is out of date: it must not come after the new.
	if _painter:
		_painter.queue_free()
		_painter = null
	if text == "":
		return
	var name_of := "%s|%s|%s" % [text, bold, wide]
	if _kept.has(name_of):
		_look.set_shader_parameter("painted", _kept[name_of])
		return
	_painter = _canvas()
	var painter := _painter
	add_child(painter)
	await RenderingServer.frame_post_draw
	if not is_instance_valid(painter) or painter != _painter:
		return
	# A picture of its own, with smaller copies: else small writing glitters.
	var image := painter.get_texture().get_image()
	image.generate_mipmaps()
	var picture := ImageTexture.create_from_image(image)
	_look.set_shader_parameter("painted", picture)
	if text.length() < KEPT:
		_keep(name_of, picture)
	painter.queue_free()
	_painter = null


static func _keep(name_of: String, picture: Texture2D) -> void:
	if _kept.size() >= KEPT_PICTURES:
		_kept.erase(_kept.keys()[0])
	_kept[name_of] = picture


func _paint_again() -> void:
	if not _painter:
		_painter = _canvas()
		add_child(_painter)
		_look.set_shader_parameter("painted", _painter.get_texture())
	_painter.size = Vector2i(_canvas_size())
	_painter.get_child(0).queue_redraw()
	_painter.render_target_update_mode = SubViewport.UPDATE_ONCE


# A running one's never shrinks: digits differ in width.
func _canvas_size() -> Vector2:
	var needs := _pixels().ceil() + Vector2.ONE * EDGE * 2
	return needs.max(Vector2(_painter.size)) if running and _painter else needs


func _canvas() -> SubViewport:
	var canvas := SubViewport.new()
	canvas.size = Vector2i(_canvas_size())
	canvas.transparent_bg = true
	canvas.disable_3d = true
	canvas.render_target_update_mode = SubViewport.UPDATE_ONCE
	# Written by the same call that measures it: a Label breaks its lines elsewhere.
	var sheet := Control.new()
	var font := Words.font(bold)
	sheet.draw.connect(func() -> void: sheet.draw_multiline_string(font, Vector2(EDGE, EDGE + font.get_ascent(POINTS)), text, HORIZONTAL_ALIGNMENT_LEFT, _line(), POINTS))
	canvas.add_child(sheet)
	return canvas
