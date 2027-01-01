class_name Menu
extends Node3D
# What there is to do, as in the web app: the start page with the moving solar system and the way into
# the grand tour, every tour, film and lesson by subject, and looking round by oneself. One page at a
# time; the settings are one of their own.

signal goes(world: String)
signal leads(guide: String)
signal closes
signal speaks
signal revoices
signal resizes
signal plays
signal shows_licenses
signal puts_back

const PAGES := ["start", "apollo", "themes", "explore", "settings"]
const WORLDS := ["observatory", "planets", "comets", "sizes", "pad", "orbit", "tranquility", "voyager"]
const RADIUS := 1.35
const GAP := 0.03
const LOGO := 0.24
const SMALL_LOGO := 0.11
# The big button's colours, the web app's.
const INVITING: Array[Color] = [Color(0.85, 0.18, 0.6), Color(0.42, 0.28, 0.93), Color(0.05, 0.53, 0.72)]

var page := "start"
# The bar to move it by: always clear over what the page shows on top.
var grip: Handle:
	set(one):
		grip = one
		_place_grip()

var _content := Node3D.new()


func _init(first := "start") -> void:
	page = first
	var light := OmniLight3D.new()
	light.position = Vector3(0, 0.9, 1.3)
	light.omni_range = 3.0
	light.light_energy = 1.6
	add_child(light)
	add_child(_content)
	_fill()


func turn_to(id: String) -> void:
	page = id
	_fill()


func _fill() -> void:
	for child in _content.get_children():
		child.queue_free()
	var low := 0.0
	match page:
		"start":
			low = _start()
		"apollo":
			low = _apollo()
		"themes":
			low = _themes()
		"explore":
			low = _explore()
		"settings":
			low = _settings()
	match page:
		"start":
			pass
		"apollo":
			_title(_apollo_theme().title, _apollo_theme().lead)
		"themes":
			_title(Guides.menu().title, Guides.menu().lead)
			_content.add_child(_logo(SMALL_LOGO, 0.505 + SMALL_LOGO / 2.0))
		_:
			_title(Words.say(page), Words.say(page + "_note"))
	_foot(low)
	_place_grip()


func _place_grip() -> void:
	if grip:
		var top: float = {"start": 0.5 + LOGO, "themes": 0.505 + SMALL_LOGO}.get(page, 0.505)
		grip.position = Vector3(0, top + 0.045, 0.004)


func _title(said: String, note: String) -> void:
	for one: Array in [[said, 0.062, 0.47, Color(0.95, 0.98, 1.0)], [note, 0.032, 0.41, Color(0.66, 0.8, 0.96)]]:
		var line := Pane.label(one[0], one[1], one[1] > 0.05)
		line.position.y = one[2]
		line.modulate = one[3]
		_content.add_child(line)


# The Sun behind the Moon.
func _logo(size: float, up: float) -> MeshInstance3D:
	var look := StandardMaterial3D.new()
	look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	look.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	look.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	look.albedo_texture = load("res://logo.svg")
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * size
	quad.material = look
	var logo := MeshInstance3D.new()
	logo.mesh = quad
	logo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	logo.position.y = up
	return logo


# Back to the start page or to the settings, and away with the menu.
func _foot(low: float) -> void:
	var keys := [{"label": Words.say("settings"), "do": turn_to.bind("settings")}]
	if page != "start":
		keys = [{"label": "‹  " + Words.say("start"), "do": turn_to.bind("start")}]
	if page == "apollo":
		keys.append({"label": Guides.menu().start.everything, "do": turn_to.bind("themes")})
	keys.append({"label": Words.say("close"), "do": closes.emit})
	var foot := Node3D.new()
	foot.position = Vector3(0, low - 0.07, 0.08)
	_content.add_child(foot)
	Key.row(foot, keys, 0.0)


# Sets things out side by side on an arc round the one who reads, `up` m high.
func _arc(things: Array, wide: float, up: float) -> void:
	var step := (wide + GAP) / RADIUS
	for i in things.size():
		var angle := (i - (things.size() - 1) / 2.0) * step
		things[i].position = Vector3(sin(angle) * RADIUS, up, RADIUS - cos(angle) * RADIUS)
		things[i].rotation.y = -angle
		_content.add_child(things[i])


# The logo and the name, the solar system behind them on its way, and what it invites one to.
func _start() -> float:
	var said: Dictionary = Guides.menu().start
	_content.add_child(_logo(LOGO, 0.5 + LOGO / 2.0))
	_name(0.45)
	# In a cabin the walls are nearer than it is large.
	if not Pane.over:
		var system := Showpiece.new()
		system.position = Vector3(0, 0.18, -0.95)
		_content.add_child(system)
	var line := Pane.label(said.invitation, 0.034)
	line.position = Vector3(0, -0.2, 0.05)
	_content.add_child(line)
	var tour := BigKey.new(said.grand, INVITING)
	tour.position = Vector3(0, -0.29, 0.06)
	tour.chosen.connect(func() -> void: leads.emit("grand"))
	_content.add_child(tour)
	var hint := Pane.label(said.grandHint, 0.024)
	hint.modulate = Color(0.66, 0.76, 0.9)
	hint.position = Vector3(0, -0.365, 0.05)
	_content.add_child(hint)
	var others := Node3D.new()
	others.position = Vector3(0, -0.43, 0.06)
	_content.add_child(others)
	Key.row(others, [{"label": said.apollo, "do": turn_to.bind("apollo")}, {"label": said.explore, "do": turn_to.bind("explore")}, {"label": said.everything, "do": turn_to.bind("themes")}], 0.0)
	return -0.45


# To Boldly Glow, its last word heavy.
func _name(up: float) -> void:
	var light := Pane.label("To Boldly", 0.085)
	var heavy := Pane.label("Glow", 0.085, true)
	var between := 0.022
	var whole := light.size.x + between + heavy.size.x
	light.position = Vector3((light.size.x - whole) / 2.0, up, 0.0)
	heavy.position = Vector3((whole - heavy.size.x) / 2.0, up, 0.0)
	_content.add_child(light)
	_content.add_child(heavy)


func _apollo_theme() -> Dictionary:
	return (Guides.menu().themes as Array).filter(func(one: Dictionary) -> bool: return one.id == "apollo")[0]


# Apollo 11 alone: its tour, film and lesson beside each other, and the craft below.
func _apollo() -> float:
	var up := 0.34
	var journeys := (_apollo_theme().ways as Array).map(func(about: Dictionary) -> Journey:
		var journey := Journey.new(about)
		journey.leads.connect(leads.emit)
		return journey)
	_arc(journeys, Journey.WIDE, up)
	var low: float = up + journeys.map(func(one: Journey) -> float: return one.low).min() - GAP
	var wide := 0.36
	var chips := (_apollo_theme().models as Array).map(func(about: Dictionary) -> Chip:
		var chip := Chip.new(about, wide)
		chip.chosen.connect(func() -> void: leads.emit(about.guide))
		return chip)
	_arc(chips, wide, low - Chip.HIGH / 2.0)
	return low - Chip.HIGH


# Every tour, film and lesson, by subject.
func _themes() -> float:
	var up := 0.35
	var subjects := (Guides.menu().themes as Array).map(func(about: Dictionary) -> Subject:
		var subject := Subject.new(about)
		subject.leads.connect(leads.emit)
		return subject)
	_arc(subjects, Subject.WIDE, up)
	return up + subjects.map(func(one: Subject) -> float: return one.low).min()


func _explore() -> float:
	var size := Vector2(0.46, 0.33)
	var places := WORLDS.map(func(id: String) -> Choice:
		var place := Choice.new(id, Words.say(id), Words.say(id + "_note"), size)
		place.chosen.connect(func() -> void: goes.emit(id))
		return place)
	_arc(places.slice(0, 4), size.x, 0.2)
	_arc(places.slice(4), size.x, 0.2 - size.y - GAP)
	return 0.2 - size.y * 1.5 - GAP


func _settings() -> float:
	var keys := [
		{"label": Words.say("voice") % (Words.narrator.capitalize() if Words.voice else Words.say("off")), "do": _toggle.bind("voice")},
		{"label": Words.say("music") % (Words.say("off") if Words.music == "off" else Words.music.capitalize()), "do": _toggle.bind("music")},
		{"label": Words.say("true_sizes" if Words.true_sizes else "compact_sizes"), "do": _toggle.bind("sizes")},
		{"label": Words.say("names_on" if Words.tour_names else "names_off"), "do": _toggle.bind("names")},
		{"label": Words.say("language"), "do": _toggle.bind("language")},
		{"label": Words.say("put_back"), "do": puts_back.emit},
		{"label": Words.say("licenses"), "do": shows_licenses.emit},
		{"label": Words.say("quit"), "do": func() -> void: get_tree().quit()},
	]
	for i in keys.size():
		Key.row(_content, [keys[i]], 0.29 - i * 0.075, 0.62)
	return 0.31 - keys.size() * 0.075


func _toggle(what: String) -> void:
	match what:
		"voice":
			Words.next_voice()
			revoices.emit()
		"music":
			Words.music = Music.TRACKS[(Music.TRACKS.find(Words.music) + 1) % Music.TRACKS.size()]
			plays.emit()
		"sizes":
			Words.true_sizes = not Words.true_sizes
			resizes.emit()
		"names":
			Words.tour_names = not Words.tour_names
		"language":
			Words.language = "en" if Words.language == "de" else "de"
	Words.keep_settings()
	if what == "language":
		speaks.emit()
	else:
		_fill()
