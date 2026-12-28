class_name Subtitles
extends Node3D
# The words on the radio as they are said, low before the eyes: they come softly along when one
# turns one's head.

const AT := Vector3(0, -0.5, -1.6)
const WIDE := 1.1
const TALL := 0.042
const EDGE := 0.025
const EASE := 2.5

var _player: Player
var _said := ""
var _pane: Pane
# One for all that is said: see Writing.running.
var _line: Writing
var _way := Vector3.FORWARD


func _init(player: Player) -> void:
	_player = player
	# Before whatever stands nearer: a cabin's walls, a rock.
	Pane.over = true
	_pane = Pane.new(Vector2.ONE, 0.02)
	_line = Pane.label("", TALL, false, WIDE)
	Pane.over = false
	_line.running = true
	_line.from_corner = true
	_pane.add_child(_line)
	add_child(_pane)
	visible = false


func say(words: String) -> void:
	if words == _said:
		return
	_said = words
	visible = words != ""
	if not visible:
		return
	_line.text = words
	_line.position = Vector3(-_line.size.x / 2.0, _line.size.y / 2.0, _line.position.z)
	_pane.resize(_line.size + Vector2.ONE * EDGE * 2.0)


func _process(delta: float) -> void:
	if not visible:
		_way = _player.ahead()
		return
	_way = _way.slerp(_player.ahead(), 1.0 - exp(-delta * EASE)).normalized()
	var eyes := _player.head.global_position
	global_position = eyes + Basis.looking_at(_way, Vector3.UP) * AT
	Handle.face(self, eyes)
