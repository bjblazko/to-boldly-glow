class_name Flat
extends CanvasLayer
# Without a headset - a tablet, or a window on a computer: drag to look round, a stick under the
# left thumb to move, a tap to choose; keys and mouse do as well.

const TURN := 0.0032
const STICK := 90.0
const TAP_MOVES := 14.0

var player: Player
var _pointer := Pointer.new()
var _looking := -1
var _moving := -1
var _from := Vector2.ZERO
var _went := 0.0
var _pitch := 0.0
var _ring := Panel.new()


func _init(of: Player) -> void:
	player = of


func _ready() -> void:
	player.head.position.y = 1.65
	player.head.fov = 72.0
	player.head.add_child(_pointer)
	_pointer.visible = false
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.4, 0.75, 1.0, 0.1)
	style.border_color = Color(0.5, 0.8, 1.0, 0.45)
	style.set_border_width_all(2)
	style.set_corner_radius_all(int(STICK))
	_ring.add_theme_stylebox_override("panel", style)
	_ring.size = Vector2.ONE * STICK * 2.0
	_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_ring)
	_button(Words.say("menu"), func() -> void: player.menu_wanted.emit())


func _button(said: String, what: Callable) -> void:
	var button := Button.new()
	button.text = said
	button.add_theme_font_override("font", Words.font(true))
	button.add_theme_font_size_override("font_size", 24)
	button.position = Vector2(24, 24)
	button.custom_minimum_size = Vector2(120, 56)
	button.pressed.connect(what)
	add_child(button)


func _home() -> Vector2:
	return Vector2(STICK + 40.0, get_viewport().get_visible_rect().size.y - STICK - 40.0)


func _process(_delta: float) -> void:
	if _moving < 0:
		_ring.position = _home() - _ring.size / 2.0
		player.stick = Vector2(Input.get_axis("ui_left", "ui_right"), Input.get_axis("ui_down", "ui_up"))


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		_touch(event)
	elif event is InputEventScreenDrag:
		_drag(event)


func _touch(event: InputEventScreenTouch) -> void:
	if event.pressed:
		if event.position.distance_to(_home()) < STICK * 1.3 and _moving < 0:
			_moving = event.index
		elif _looking < 0:
			_looking = event.index
			_from = event.position
			_went = 0.0
	elif event.index == _moving:
		_moving = -1
		player.stick = Vector2.ZERO
	elif event.index == _looking:
		_looking = -1
		if _went < TAP_MOVES:
			tap(event.position)


func _drag(event: InputEventScreenDrag) -> void:
	if event.index == _moving:
		var off := (event.position - _home()) / STICK
		player.stick = Vector2(off.x, -off.y).limit_length(1.0)
	elif event.index == _looking:
		_went += event.relative.length()
		player.turn(event.relative.x * TURN)
		_pitch = clampf(_pitch + event.relative.y * TURN, -1.45, 1.45)
		player.head.rotation.x = _pitch


func level() -> void:
	_pitch = 0.0
	player.head.rotation.x = 0.0


func tap(at: Vector2) -> void:
	_pointer.global_transform = Transform3D(Basis.looking_at(player.head.project_ray_normal(at), Vector3.UP.cross(player.head.global_basis.x).normalized() if absf(_pitch) > 1.4 else Vector3.UP), player.head.global_position)
	_pointer.look()
	_pointer.choose()
	_pointer.rest()
