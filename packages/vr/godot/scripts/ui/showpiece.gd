class_name Showpiece
extends Node3D
# The solar system as the start page shows it, like the web app's (start/startSystem.ts): from today
# on but fast enough to see the planets move, much too large and too close together. Nowhere else does
# time run so by itself.

const DAYS_A_SECOND := 12.0
# They turn at a pace of their own: at twelve days a second Earth would only flicker.
const TURNS_A_SECOND := 2.0 / 24.0
# The web app's compact scale (log1p), in metres: Neptune's orbit is a good 2 m across.
const SCALE := 0.0052
const LARGER := 3.4
const SUN := 9.0
const ORDER := ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]
# How far its near side is tipped down towards whoever looks.
const TIPPED := deg_to_rad(20.0)

var _day := Bodies.today()
var _turned := Bodies.today()
var _balls: Dictionary[String, Node3D] = {}


func _init() -> void:
	rotation.x = TIPPED


func _ready() -> void:
	add_child(Bodies.make("sun", SUN * SCALE, Vector3.UP, _day))
	for row: Dictionary in Skies.sky().orbits:
		if row.id in ORDER:
			_add_planet(row)
	_set_out()


func _add_planet(row: Dictionary) -> void:
	var radius: float = Bodies.about(row.id)["size"] * LARGER * SCALE
	var ball := Bodies.make(row.id, radius, Vector3.UP, _day)
	add_child(ball)
	_balls[row.id] = ball
	var called := Pane.label(Words.body(row.id), 0.036)
	called.turned = Writing.Turned.WHOLLY
	called.modulate.a = 0.8
	called.position = basis.inverse() * Vector3(0, -radius - 0.026, 0)
	ball.add_child(called)
	var round_it: Array[Vector3] = []
	for i in 73:
		round_it.append(_drawn_together(Bodies.place(row.id, i * row.step)))
	add_child(Orrery.line(round_it, Color(0.3, 0.6, 0.85), 0.5))


static func _drawn_together(place: Vector3) -> Vector3:
	return place.normalized() * 60.0 * log(1.0 + place.length()) * SCALE


func _process(delta: float) -> void:
	_day += delta * DAYS_A_SECOND
	_turned += delta * TURNS_A_SECOND
	_set_out()


func _set_out() -> void:
	for id in _balls:
		var at := _drawn_together(Bodies.place(id, _day))
		_balls[id].position = at
		Bodies.light(_balls[id], (global_basis * -at).normalized())
		Bodies.turn(_balls[id], _turned)
