class_name Reader
extends Node
# What there is to read and hear where one is, and the keys under it.

signal goes_on(by: int)
signal pauses
signal tells
signal acts(id: String)

var clips: Array[AudioStream] = []
var _said := {}
var _world: World
var _desk: Desk
var _guide: Guide


func _init(desk: Desk, guide: Guide) -> void:
	_desk = desk
	_guide = guide


# At a place, or a guide's station there.
func know(world: World, place: int, station: Dictionary) -> void:
	_world = world
	if station.is_empty():
		read(Words.text(world.places[place].text), world.clips_before(place))
	else:
		_said = Told.words(station, _guide)
		clips = Told.of_station(station)


func read(text: Dictionary, clips_before := []) -> void:
	_said = text
	clips = Told.of_place(text, clips_before)


# `more`: keys that belong to what is told just now.
func show_panel(more := []) -> void:
	if _guide.is_film():
		_desk.clear()
		return
	var own := more.duplicate()
	for one in _world.actions():
		own.append({"label": one.label, "do": acts.emit.bind(one.id)})
	# Under the voice the words need not stand in the view.
	var told := Words.voice and not clips.is_empty()
	if told:
		own.append({"label": Words.say("less" if Words.full_text else "more"), "do": _toggle_text})
	_desk.show_text(_said.merged({"told": told and not Words.full_text}, true), [own, _ways_on()])


func _ways_on() -> Array:
	var keys := []
	if _guide.leads() or _world.places.size() > 1:
		keys = [{"label": Words.say("back"), "do": goes_on.emit.bind(-1)}, {"label": Words.say("next"), "do": goes_on.emit.bind(1)}]
	if _guide.leads():
		keys.insert(1, {"label": Words.say("go_on" if _guide.paused else "pause"), "do": pauses.emit})
	elif not clips.is_empty():
		keys.append({"label": Words.say("tell"), "do": tells.emit})
	keys.append({"label": Words.say("menu"), "do": _desk.toggle_menu})
	return keys


func _toggle_text() -> void:
	Words.full_text = not Words.full_text
	Words.keep_settings()
	show_panel()
