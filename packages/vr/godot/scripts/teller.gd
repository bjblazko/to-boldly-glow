class_name Teller
extends Node
# The voice: tells clips one after the other, with a breath between them.

const BREATH := 0.7

signal told

var paused := false:
	set(on):
		paused = on
		_voice.stream_paused = on
var _voice := AudioStreamPlayer.new()
var _next: Array[AudioStream] = []
var _wait := -1.0
# How long all of it takes (s).
var length := 0.0


func _ready() -> void:
	add_child(_voice)
	_voice.finished.connect(_go_on)


func tell(clips: Array[AudioStream], after := 0.0) -> void:
	hush()
	_next = clips.duplicate()
	length = after
	for clip in clips:
		length += clip.get_length() + BREATH
	if not _next.is_empty():
		_wait = after


func hush() -> void:
	_next.clear()
	_wait = -1.0
	paused = false
	_voice.stop()


func telling() -> bool:
	return _voice.playing or _wait >= 0.0


func _process(delta: float) -> void:
	if _wait < 0.0 or paused:
		return
	_wait -= delta
	if _wait < 0.0:
		_wait = -1.0
		_voice.stream = _next.pop_front()
		_voice.play()


func _go_on() -> void:
	if _next.is_empty():
		told.emit()
	else:
		_wait = BREATH
