class_name Menu
extends Node3D
# What there is to do, as on the web app's start page: be taken on a tour, learn about something in
# a lesson, or look round by oneself. One page at a time; the settings are one of their own.

signal goes(world: String)
signal leads(guide: String)
signal closes
signal speaks
signal revoices
signal resizes
signal plays
signal shows_licenses
signal puts_back

const PAGES := ["start", "tours", "lessons", "explore", "settings"]
const WORLDS := ["observatory", "planets", "comets", "sizes", "pad", "orbit", "tranquility", "voyager"]
const RADIUS := 1.35
const GAP := 0.03
# The lessons' columns: what is in the sky, then the missions in two.
const COLUMN := 4

var page := "start"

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
		"tours":
			low = _tours()
		"lessons":
			low = _lessons()
		"explore":
			low = _explore()
		"settings":
			low = _settings()
	_title(Words.say("welcome" if page == "start" else page), Words.say(page + "_note"))
	_foot(low)


func _title(said: String, note: String) -> void:
	for one: Array in [[said, 0.062, 0.47, Color(0.95, 0.98, 1.0)], [note, 0.032, 0.41, Color(0.66, 0.8, 0.96)]]:
		var line := Pane.label(one[0], one[1], one[1] > 0.05)
		line.position.y = one[2]
		line.modulate = one[3]
		_content.add_child(line)


# Back to the start page or to the settings, and away with the menu.
func _foot(low: float) -> void:
	var keys := [{"label": Words.say("settings"), "do": turn_to.bind("settings")}]
	if page != "start":
		keys = [{"label": "‹  " + Words.say("start"), "do": turn_to.bind("start")}]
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


func _start() -> float:
	var size := Vector2(0.52, 0.56)
	var ways := ["tours", "lessons", "explore"].map(func(id: String) -> Choice:
		var way := Choice.new(id, Words.say(id), Words.say(id + "_text"), size)
		way.chosen.connect(turn_to.bind(id))
		return way)
	_arc(ways, size.x, 0.08)
	return 0.08 - size.y / 2.0


func _tours() -> float:
	var size := Vector2(0.44, 0.52)
	var tours := Guides.of_kind("tour").map(func(about: Dictionary) -> Choice:
		var tour := Choice.new(about.id, about.title, about.note if about.note != "" else Words.say(about.id + "_note"), size)
		tour.chosen.connect(func() -> void: leads.emit(about.id))
		return tour)
	_arc(tours, size.x, 0.1)
	# Apollo 11 there is as a film, too: under its tour, the last one.
	var film := Guides.of_kind("film")[0] as Dictionary
	var card := Card.new(film.title, film.note, size.x)
	card.position = tours[-1].position + Vector3(0, -(size.y + Card.SIZE.y) / 2.0 - GAP, 0)
	card.rotation = tours[-1].rotation
	card.chosen.connect(func() -> void: leads.emit(film.id))
	_content.add_child(card)
	return 0.1 - size.y / 2.0 - GAP - Card.SIZE.y


func _explore() -> float:
	var size := Vector2(0.46, 0.33)
	var places := WORLDS.map(func(id: String) -> Choice:
		var place := Choice.new(id, Words.say(id), Words.say(id + "_note"), size)
		place.chosen.connect(func() -> void: goes.emit(id))
		return place)
	_arc(places.slice(0, 4), size.x, 0.2)
	_arc(places.slice(4), size.x, 0.2 - size.y - GAP)
	return 0.2 - size.y * 1.5 - GAP


func _lessons() -> float:
	var list := Guides.of_kind("lesson")
	var missions := list.filter(func(about: Dictionary) -> bool: return about.group == "missions")
	var sky := list.filter(func(about: Dictionary) -> bool: return about.group != "missions")
	var columns := [_column(sky, Words.say("sky")), _column(missions.slice(0, COLUMN), Words.say("missions")), _column(missions.slice(COLUMN), "")]
	_arc(columns, Card.SIZE.x, 0.3)
	return 0.3 - (COLUMN + 0.35) * (Card.SIZE.y + 0.02)


func _column(list: Array, title: String) -> Node3D:
	var column := Node3D.new()
	var head := Pane.label(title, 0.032, true)
	head.modulate = Color(1.0, 0.83, 0.5)
	column.add_child(head)
	for i in list.size():
		var about: Dictionary = list[i]
		var card := Card.new(about.title, Words.say("chapters") % about.stations.size())
		card.position.y = -0.12 - i * (Card.SIZE.y + 0.02)
		card.chosen.connect(func() -> void: leads.emit(about.id))
		column.add_child(card)
	return column


func _settings() -> float:
	var keys := [
		{"label": Words.say("voice") % (Words.narrator.capitalize() if Words.voice else Words.say("off")), "do": _toggle.bind("voice")},
		{"label": Words.say("music") % (Words.say("off") if Words.music == "off" else Words.music.capitalize()), "do": _toggle.bind("music")},
		{"label": Words.say("true_sizes" if Words.true_sizes else "compact_sizes"), "do": _toggle.bind("sizes")},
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
		"language":
			Words.language = "en" if Words.language == "de" else "de"
	Words.keep_settings()
	if what == "language":
		speaks.emit()
	else:
		_fill()
