class_name Takes
extends Node
# A scene's film, on the mission's own clock: takes [{ "from", "to", "rate" }] (GET, s; how fast, if
# not in real time) one after the other.
# The first runs quietly under the narrator and ends when all is told; the others bring the radio of
# their very seconds. Between two takes the picture dips to black.

# The last take is over; one begins (the picture still dark, if there is a cut).
signal played
signal begun

const NEXT_TO := 0.2

var player: Player
var get_now := 0.0
var take := {}
var running := false
# Begun and not over: also while the picture dips to black between two takes.
var under_way := false
# One is on the way to another place: the veil is not this film's to lift.
var left := false
var held := false:
	set(on):
		held = on
		_radio.stream_paused = on
var _list: Array = []
var _at := 0
var _quiet := 0.0
var _looped := false
var _heard: Array = []
var _radio := AudioStreamPlayer.new()
# The recording on the air.
var _on_air := {}
# Counts the films begun: what one was about to do ends with it.
var _film := 0


func _ready() -> void:
	add_child(_radio)
	_heard = JSON.parse_string(FileAccess.get_file_as_string("res://assets/radio.json"))


# Begins; returns how long it goes on after the `quiet` seconds under the narrator.
func start(list: Array, quiet := 0.0, looped := false) -> float:
	stop()
	_list = list
	_quiet = quiet
	_looped = looped
	held = false
	_begin(0)
	if quiet > 0.0:
		get_now = take.from if take.get("opens") else maxf(take.from, take.to - quiet * _rate())
	running = true
	under_way = true
	var after := maxf(0.0, (take.to - get_now) / _rate() - quiet) if quiet > 0.0 else 0.0
	for one: Dictionary in list.slice(1 if quiet > 0.0 else 0):
		after += (one.to - one.from) / one.get("rate", 1.0)
	return after


# Whether the narrator still speaks over it.
func is_quiet() -> bool:
	return _quiet > 0.0


# How fast the film's camera glides now (m/s): softly off, then evenly.
func gliding() -> Vector3:
	if not running or held or not take.has("glide"):
		return Vector3.ZERO
	var way := Vector3(take.glide[0], take.glide[1], take.glide[2])
	var whole: float = (take.to - take.from) / _rate()
	return way / maxf(whole - 1.0, 1.0) * smoothstep(0.0, 2.0, (get_now - take.from) / _rate())


# A take's first moment, held.
func show_still(one: Dictionary) -> void:
	stop()
	_list = [one]
	_begin(0)


func stop() -> void:
	_film += 1
	running = false
	under_way = false
	_quiet = 0.0
	_radio.stop()


func _rate() -> float:
	return take.get("rate", 1.0)


# Poses a model as it is now in this take: its animation of it is named after the second it begins -
# or the whole take it is a part of ("within"). False: it has none.
func pose(model: Node3D) -> bool:
	var begun: float = take.get("within", take.from)
	return show_clip(model, "t%d" % roundi(begun), get_now - begun)


static func show_clip(model: Node3D, clip: String, seconds: float) -> bool:
	var animations := player_of(model)
	if not animations.has_animation(clip):
		return false
	if animations.current_animation != clip:
		animations.play(clip)
		animations.pause()
	animations.seek(minf(seconds, animations.get_animation(clip).length), true)
	return true


static func player_of(model: Node3D) -> AnimationPlayer:
	return model.find_children("*", "AnimationPlayer", true, false)[0]


# `going_on`: the same moment seen from elsewhere; what is on the air goes on.
func _begin(at: int, going_on := false) -> void:
	_at = at
	take = _list[at]
	get_now = take.from
	if not going_on:
		_radio.stop()
	begun.emit()


func _process(delta: float) -> void:
	if not running or held:
		return
	var before := get_now
	get_now = minf(get_now + delta * _rate(), take.to)
	if _quiet > 0.0:
		_quiet -= delta
	elif not _looped and _rate() == 1.0:
		_hear(before)
	if get_now >= take.to and _quiet <= 0.0:
		_go_on()


# Turns the radio on at its second - or in the middle of its words, if the take begins there.
func _hear(before: float) -> void:
	if _radio.playing:
		return
	for one: Dictionary in _heard:
		if get_now >= one.at and get_now < one.at + one.seconds - 1.0 and (before <= one.at or before <= take.from):
			_on_air = one
			_radio.stream = load("res://assets/audio/%s.mp3" % one.name)
			_radio.play(maxf(0.0, get_now - one.at))


func on_the_air() -> bool:
	return _radio.playing


# The words on the radio at this moment.
func said_now() -> String:
	if not _radio.playing:
		return ""
	var at: float = get_now - _on_air.at
	for line: Dictionary in _on_air.lines:
		if at >= line.from and at < line.to:
			return line[Words.language]
	return ""


func _go_on() -> void:
	var next := _at + 1
	if next >= _list.size():
		if not _looped:
			running = false
			under_way = false
			played.emit()
			return
		next = 0
	if absf(_list[next].from - get_now) < NEXT_TO and _list[next].get("inside") == take.get("inside"):
		_begin(next, true)
		return
	var film := _film
	running = false
	await player.veil(1.0)
	if film == _film:
		_begin(next)
		running = true
	if not left:
		await player.veil(0.0)
