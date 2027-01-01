class_name Music
extends Node
# What sounds under everything: the quiet pad of space, or - if one wants it - one of the web app's
# three tracks, which steps back while the narrator or the radio speaks.

const TRACKS := ["off", "drift", "nova", "pixel"]
const PAD_DB := -14.0
const TRACK_DB := -13.0
# How far it steps back, and how fast (dB, dB a second).
const DUCKED_DB := -8.0
const DUCK_PACE := 24.0

# What the place itself sounds like ("": nothing).
var ambience := "":
	set(name):
		ambience = name
		choose()
var ducked := false
# In a film no track of ours sounds.
var only_place := false:
	set(on):
		only_place = on
		choose()
var _voice := AudioStreamPlayer.new()
var _playing := ""
var _back := 0.0


func _ready() -> void:
	add_child(_voice)


# Plays what is wanted now: the chosen track everywhere, else what the place sounds like.
func choose() -> void:
	var wanted := ambience if Words.music == "off" or only_place else "music-" + Words.music
	if wanted == _playing:
		return
	_playing = wanted
	if wanted == "":
		_voice.stop()
		return
	_voice.stream = load("res://assets/audio/%s.wav" % wanted)
	_voice.play()


func _process(delta: float) -> void:
	_back = move_toward(_back, DUCKED_DB if ducked and Words.music != "off" else 0.0, DUCK_PACE * delta)
	_voice.volume_db = (PAD_DB if Words.music == "off" else TRACK_DB) + _back
