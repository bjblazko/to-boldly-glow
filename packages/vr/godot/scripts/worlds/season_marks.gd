class_name SeasonMarks
extends Node3D
# What the seasons lesson draws on Earth, as the web app does (seasons/stagedOverlay.ts): the equator
# and the axis; places A and B, north and south; how far the axis leans toward the Sun - or, at the
# poles, the polar circles with their day and night, and the places going round with the globe.

const TO_SUN := Vector3.RIGHT
# The places lie on the side of the Sun and of the one who looks.
const FACING := Vector3(0.574, 0, 0.819)
const POLAR_CIRCLE := deg_to_rad(66.6)
const POLAR_PLACE := deg_to_rad(78.0)
const PLACE := deg_to_rad(45.0)
const A := Color(0.37, 0.88, 0.63)
const B := Color(0.45, 0.68, 0.98)
const PALE := Color(0.75, 0.75, 0.8)

var pole: Vector3
var _radius: float
var _polar: bool
# Goes round with the globe.
var _turning := Node3D.new()


func _init(along: Vector3, radius: float, polar: bool) -> void:
	pole = along
	_radius = radius
	_polar = polar


func _ready() -> void:
	add_child(_turning)
	Globe.add_axis(self, pole, _radius)
	Globe.add_parallel(self, pole, _radius, 0.0, Color(0.5, 0.85, 1.0))
	_say("rotationAxis", pole * 1.56)
	_say("equator", _spot(0.0, Vector3(-0.5, 0, 0.87)) * 1.1)
	_place("locationA", PLACE, A)
	_place("locationB", -PLACE, B)
	if _polar:
		_circles()
	else:
		_protractor()


func turn(spin: float) -> void:
	if _polar:
		_turning.basis = Basis(pole, spin)


# A place on the globe (radius 1) at a latitude, on the side of `facing`.
func _spot(latitude: float, facing := FACING) -> Vector3:
	var out := (facing - pole * facing.dot(pole)).normalized()
	return pole * sin(latitude) + out * cos(latitude)


func _say(key: String, at: Vector3, to: Node3D = self, color := Color(0.85, 0.93, 1.0)) -> Writing:
	var line := Pane.label(Words.labels("sky")[key], 0.055 * sqrt(_radius), true)
	line.turned = Writing.Turned.WHOLLY
	line.modulate = color
	line.position = at * _radius
	to.add_child(line)
	return line


func _place(key: String, latitude: float, color: Color) -> void:
	var to := _turning if _polar else self
	var up := _spot(signf(latitude) * POLAR_PLACE if _polar else latitude)
	var ring := Ways.band(Ways.circle((0.1 if _polar else 0.07) * _radius, Basis(Quaternion(Vector3.UP, up)), 24), color, 1.0, _radius * 0.016)
	ring.position = up * _radius * 1.02
	to.add_child(ring)
	_say(key, up * 1.14, to, color)


func _circles() -> void:
	var north_lit := pole.dot(TO_SUN) > 0.0
	for side: float in [1.0, -1.0]:
		Globe.add_parallel(self, pole, _radius, side * POLAR_CIRCLE, Color(0.99, 0.78, 0.25))
		var day := (side > 0.0) == north_lit
		_say("polarDay" if day else "polarNight", _spot(side * POLAR_CIRCLE, Vector3(-0.35, 0, 1.0)) * 1.16, self, Color(0.99, 0.78, 0.25))


# Upright as seen from the Sun, and the arc from there to the axis: the angle the label names.
func _protractor() -> void:
	var toward := pole.dot(TO_SUN)
	var upright := (pole - TO_SUN * toward).normalized()
	add_child(Ways.band(PackedVector3Array([-upright * _radius * 1.3, upright * _radius * 1.3]), PALE, 0.35, _radius * 0.012))
	var lean := rad_to_deg(asin(toward))
	var key := "tiltSideways" if absf(lean) < 0.05 else "tiltTowardSun" if lean > 0.0 else "tiltAwayFromSun"
	var line := _say(key, upright * 1.3 + Vector3(-0.62 if lean > -0.05 else 0.62, 0, 0.2), self, Color(1.0, 0.85, 0.55))
	line.text = line.text.replace("{}", _number(absf(lean)))
	if absf(lean) < 0.05:
		return
	var arc := PackedVector3Array()
	for i in 25:
		arc.append(upright.slerp(pole, i / 24.0) * _radius * 1.15)
	add_child(Ways.band(arc, Color(1.0, 0.85, 0.55), 0.9, _radius * 0.014))


static func _number(degrees: float) -> String:
	var said := "%.1f" % degrees
	return said.replace(".", ",") if Words.language == "de" else said
