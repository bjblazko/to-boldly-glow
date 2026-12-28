class_name Guide
extends Node
# Leads through a tour or a lesson: which station one is at, and when to go on by itself: some seconds after the voice has ended, or without it once the text could be read.

const PAUSE := 3.5
# Between two scenes of a film.
const CUT := 0.2
const LETTERS_A_SECOND := 15.0
# How long a film's scene shows its title.
const TITLED := 5.0

signal goes(station: Dictionary)
signal ends

var about: Dictionary = {}
var step := 0
var paused := false
var _left := -1.0
# How long one stays here in all, and has stayed (s).
var _whole := 1.0
var _been := 0.0


func leads() -> bool:
	return not about.is_empty()


func start(id: String, at := 0) -> void:
	about = Guides.find(id)
	go_to(at)


# Nothing but the picture and the sound.
func is_film() -> bool:
	return about.get("kind", "") == "film"


# What a film's new scene is called: without it one does not know where one has come. Held, it says so:
# no panel shows it.
func title_card() -> String:
	if is_film() and paused:
		return Words.say("film_held")
	return station().title if is_film() and _been > 0.0 and _been < TITLED else ""


func stop() -> void:
	about = {}
	_left = -1.0


func station() -> Dictionary:
	return about.stations[step] if leads() else {}


func count() -> int:
	return about.stations.size()


# Whoever asks for another station wants it to go on.
func go_to(at: int) -> void:
	paused = false
	_left = -1.0
	if at >= count():
		ends.emit()
		return
	step = maxi(at, 0)
	goes.emit(station())


# How long it takes to read what is told here.
func reading() -> float:
	if station().get("stay"):
		return station().stay
	return 4.0 + station().text.length() / LETTERS_A_SECOND


# One comes there; what there is to hear or see takes `seconds` and ends with `told` (0: one only
# reads).
func arrived(seconds: float) -> void:
	_left = -1.0 if seconds > 0.0 else reading()
	_whole = seconds + _pause() if seconds > 0.0 else _left
	_been = 0.0


# How much of the stay is over (0 to 1).
func share() -> float:
	return clampf(_been / _whole, 0.0, 1.0)


func _pause() -> float:
	return CUT if is_film() else PAUSE


func told() -> void:
	_left = _pause()


func _process(delta: float) -> void:
	if not leads() or paused:
		return
	_been += delta
	if _left < 0.0:
		return
	_left -= delta
	if _left < 0.0:
		go_to(step + 1)
