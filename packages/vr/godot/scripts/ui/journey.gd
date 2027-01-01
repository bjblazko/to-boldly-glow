class_name Journey
extends Node3D
# One way to live through Apollo 11, large: a model over what it is and how long it takes. The top of
# the model's pane is at y 0.

const WIDE := 0.52
const MODEL := 0.27
const GAP := 0.01
# What stands for each: the rocket, the landing, the ship one learns to know.
const MODELS := {"tour": "saturnV", "film": "eagle", "lesson": "columbia"}

signal leads(guide: String)

# How far down it reaches (m).
var low := 0.0
var _turning := Node3D.new()


func _init(about: Dictionary) -> void:
	var pane := Pane.new(Vector2(WIDE, MODEL), 0.02, 0.8)
	pane.position.y = -MODEL / 2.0
	add_child(pane)
	_turning.add_child(Miniature.of(MODELS[about.kind], MODEL * 0.84))
	_turning.position = Vector3(0, -MODEL / 2.0, 0.07)
	_turning.rotation.x = deg_to_rad(12.0)
	add_child(_turning)
	var way := Way.new(about, WIDE)
	way.position.y = -MODEL - GAP - way.high / 2.0
	way.chosen.connect(func() -> void: leads.emit(about.guide))
	add_child(way)
	low = -MODEL - GAP - way.high


func _process(delta: float) -> void:
	_turning.rotate_object_local(Vector3.UP, delta * 0.35)
