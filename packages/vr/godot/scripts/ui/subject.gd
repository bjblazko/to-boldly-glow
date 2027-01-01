class_name Subject
extends Node3D
# One subject of the menu: its model turning over its name, below it the ways into it, and the craft
# one can look at by themselves. Its upper edge is at y 0.

signal leads(guide: String)

const WIDE := 0.5
const MODEL := 0.185
const GAP := 0.01

# How far down it reaches (m).
var low := 0.0
var _turning := Node3D.new()


func _init(about: Dictionary) -> void:
	var title := Pane.label(about.title, 0.036, true, WIDE - 0.03)
	var high := MODEL + title.size.y + 0.016
	var pane := Pane.new(Vector2(WIDE, high), 0.02, 0.8)
	pane.position.y = -high / 2.0
	add_child(pane)
	title.position = Vector3(0, -MODEL - title.size.y / 2.0 - 0.004, 0.004)
	add_child(title)
	_turning.add_child(Miniature.of(about.model, MODEL * 0.84))
	_turning.position = Vector3(0, -MODEL / 2.0 - 0.004, 0.07)
	_turning.rotation.x = deg_to_rad(12.0)
	add_child(_turning)
	low = -high - GAP
	for one: Dictionary in about.ways:
		_add_way(one)
	_add_chips(about.models)


func _add_way(about: Dictionary) -> void:
	var way := Way.new(about, WIDE)
	way.position.y = low - way.high / 2.0
	low -= way.high + GAP
	_offer(way, about.guide)


# Two beside each other.
func _add_chips(models: Array) -> void:
	var wide := (WIDE - GAP) / 2.0 if models.size() > 1 else WIDE
	for i in models.size():
		var chip := Chip.new(models[i], wide)
		chip.position = Vector3(0.0 if models.size() == 1 else (wide + GAP) * (i % 2 - 0.5), low - Chip.HIGH / 2.0, 0)
		_offer(chip, models[i].guide)
		if i % 2 == 1 or i == models.size() - 1:
			low -= Chip.HIGH + GAP


func _offer(what: Touchable, guide: String) -> void:
	what.chosen.connect(func() -> void: leads.emit(guide))
	add_child(what)


func _process(delta: float) -> void:
	_turning.rotate_object_local(Vector3.UP, delta * 0.35)
