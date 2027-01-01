class_name Desk
extends Node
# What hangs round the player: the panel with what there is to read, a photo, the menu.

signal goes(world: String)
signal leads(guide: String)
signal speaks
signal revoices
signal resizes
signal plays
signal opened(on: bool)
signal shows_licenses

# Where each hangs from the eyes, on coming (m; x to the right, y up, -z ahead) and how large: low
# and to the sides, tilted up like a desk, out of the view. `..._near`: in a cabin.
const SPOTS := {
	"panel": [Vector3(-0.72, -0.66, -1.12), 0.92], "panel_near": [Vector3(-0.36, -0.2, -0.42), 0.34],
	"photo": [Vector3(0.78, -0.56, -1.2), 0.8], "photo_near": [Vector3(0.37, -0.16, -0.42), 0.28],
	"menu": [Vector3(0, -0.3, -1.3), 1.0], "menu_near": [Vector3(0, -0.14, -0.55), 0.4],
}

var player: Player
# On a tablet they are fixed to the picture; else one can move them (Handle).
var flat := false
# In a cabin's narrow room.
var close_by := false
var menu: Menu
var _panel: InfoPanel
var _photo: Photo


func _init(of: Player) -> void:
	player = of


func _over() -> void:
	Pane.over = flat or close_by


func show_text(said: Dictionary, buttons: Array) -> void:
	_over()
	if _panel:
		_panel.queue_free()
	_panel = InfoPanel.new()
	player.add_child(_panel)
	_panel.show_text(said, buttons)
	_give_handle(_panel, "panel", _panel.top + 0.03)
	_awake(_panel, menu == null)
	_place_panel()


func show_photo(photo: Variant) -> void:
	_over()
	if _photo:
		_photo.queue_free()
		_photo = null
	if photo == null:
		return
	_photo = Photo.new(photo.file, photo.caption)
	player.add_child(_photo)
	_give_handle(_photo, "photo", _photo.top + 0.03)
	_awake(_photo, menu == null)
	_place_photo()


func show_share(share: float) -> void:
	if _panel:
		_panel.show_share(share)


# Nothing before one's eyes while one flies.
func clear() -> void:
	show_photo(null)
	if _panel:
		_panel.queue_free()
		_panel = null


func place_all() -> void:
	_place_panel()
	_place_photo()


func _place_panel() -> void:
	if _panel and flat:
		_fix(_panel, Vector3(-0.62, 0.12, -1.1), 18.0, 0.62)
	elif _panel:
		_hang(_panel, "panel")


func _place_photo() -> void:
	if _photo and flat:
		_fix(_photo, Vector3(0.64, 0.2, -1.1), -18.0, 0.46)
	elif _photo:
		_hang(_photo, "photo")


func _fix(what: Node3D, at: Vector3, turned: float, big: float) -> void:
	what.reparent(player.head, false)
	what.scale = Vector3.ONE * big
	what.position = at
	what.rotation = Vector3(0, deg_to_rad(turned), 0)


# Hangs a thing where its kind belongs - or where one has put it.
func _hang(what: Node3D, kind: String) -> void:
	var spot := kind + "_near" if close_by else kind
	var eyes := player.head.global_position
	what.global_position = eyes + Basis.looking_at(player.ahead(), Vector3.UP) * (Words.moved.get(spot, SPOTS[spot][0]) as Vector3)
	what.scale = Vector3.ONE * (SPOTS[spot][1] as float)
	Handle.face(what, eyes)


# A bar to take it by, over its upper edge.
func _give_handle(what: Node3D, kind: String, up := 0.0) -> Handle:
	if flat:
		return null
	var handle := Handle.new(what)
	handle.position = Vector3(0, up, 0.004)
	what.add_child(handle)
	handle.let_go.connect(_keep_place.bind(what, kind + "_near" if close_by else kind))
	return handle


func _keep_place(what: Node3D, spot: String) -> void:
	Words.moved[spot] = Basis.looking_at(player.ahead(), Vector3.UP).inverse() * (what.global_position - player.head.global_position)
	Words.keep_settings()


static func _awake(what: Node3D, on: bool) -> void:
	what.visible = on
	what.process_mode = Node.PROCESS_MODE_INHERIT if on else Node.PROCESS_MODE_DISABLED


func toggle_menu() -> void:
	if menu:
		close_menu()
	else:
		open_menu()


func open_menu(page := "start") -> void:
	close_menu()
	# Glass drawn over everything would lie over the small models, too.
	Pane.over = close_by
	menu = Menu.new(page)
	player.add_child(menu)
	menu.goes.connect(goes.emit)
	menu.leads.connect(leads.emit)
	menu.closes.connect(close_menu)
	menu.speaks.connect(speaks.emit)
	menu.revoices.connect(revoices.emit)
	menu.resizes.connect(resizes.emit)
	menu.plays.connect(plays.emit)
	menu.shows_licenses.connect(shows_licenses.emit)
	menu.puts_back.connect(_put_back)
	_wake_others(false)
	opened.emit(true)
	if flat:
		_fix(menu, Vector3(0, 0, -1.75), 0.0, 1.0)
	else:
		menu.grip = _give_handle(menu, "menu")
		_hang(menu, "menu")


# Everything where it belongs again, at once.
func _put_back() -> void:
	Words.moved.clear()
	Words.keep_settings()
	place_all()
	if not flat:
		_hang(menu, "menu")


func close_menu() -> void:
	if menu:
		menu.queue_free()
		menu = null
		opened.emit(false)
	_wake_others(true)


func _wake_others(on: bool) -> void:
	for one: Node3D in [_panel, _photo]:
		if one:
			_awake(one, on)
