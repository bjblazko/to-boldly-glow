class_name Lab
extends World
# Where the sky explains itself: Earth leaning on her way round the Sun, the Moon's phases, a solar
# eclipse - as models on a glass deck, and as they look from the ground.

# The Sun shines from the right: the panel hangs on the left.
const TO_SUN := Vector3(1, 0, 0)
const TILT := deg_to_rad(23.44)
const MIDDLE := Vector3(0, 1.25, 0)
const YEAR := 48.0
const MONTH := 40.0
const SWING_SECONDS := 2.6
# The Moon's orbit leans 5.1 degrees; drawn five times as much, as in the web app.
const MOON_TILT := deg_to_rad(25.0)

var _kind := ""
var _made := Node3D.new()
var _around: WorldEnvironment
var _ground := GroundSky.new()
var _deck: Node3D
var _stars: Node3D
var _earth: Node3D
var _moon: Node3D
var _seen: Node3D
var _time := 0.0
var _marks: SeasonMarks
# Where in the year Earth's axis stands now (degrees, see `axis`), on its way to what is told.
var _season := 0.0
var _swing: Tween
# Beside the Moon as seen from Earth: her phase.
var _phase: Writing


func _init() -> void:
	super()
	ceiling = 2.5
	places = [{"at": Vector3(0, 0, 3.1), "facing": 0.0, "text": "sizes"}]


func _ready() -> void:
	_around = Skies.environment(TO_SUN, 0.6, Color(0.08, 0.1, 0.16), Basis.IDENTITY, Color(0.04, 0.05, 0.07))
	_deck = Observatory.deck_plate(4.6)
	_stars = Skies.stars()
	heavens.add_child(_stars)
	add_child(_deck)
	add_child(_made)
	add_child(_ground)


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	var flat := Vector2(to.x, to.z).limit_length(4.2)
	return Vector3(flat.x, to.y, flat.y)


func arrive(_index: int) -> void:
	if _swing:
		_swing.kill()
	for child in _made.get_children():
		child.queue_free()
	_earth = null
	_moon = null
	_seen = null
	_marks = null
	_time = 0.0
	_kind = stage().get("kind", "orbit")
	var on_ground := _kind in ["phasesSky", "eclipseSky"]
	_ground.clear()
	for one: WorldEnvironment in [_around, _ground.around]:
		if one.is_inside_tree():
			remove_child(one)
	add_child(_ground.around if on_ground else _around)
	_deck.visible = not on_ground
	_stars.visible = not on_ground or _kind == "phasesSky"
	match _kind:
		"orbit":
			_year()
		"staged":
			_leaning(0.72, MIDDLE + Vector3(0, 0.1, 0.4))
		"polar":
			_leaning(1.25, Vector3(0, 0.2, 0.6))
		"phasesOrbit", "phasesShadow":
			_month()
		"phasesSky":
			_ground.show_evening(stage())
		"eclipseOrbit", "eclipseShadow":
			_made.add_child(Eclipse.new(_kind == "eclipseShadow", stage().get("nodeDegrees", 0.0)))
		"eclipseSky":
			_ground.show_eclipse(stage())


func _exit_tree() -> void:
	# Only one of the two skies is in the tree at a time.
	for one: WorldEnvironment in [_around, _ground.around]:
		if not one.is_inside_tree():
			one.queue_free()


# On the ground an eclipse goes on from chapter to chapter, and from season to season the axis swings
# round; the other scenes are built anew.
func flies_to(_index: int, then: Dictionary) -> bool:
	return _kind in ["eclipseSky", "staged", "polar"] and not then.is_empty() and then.stage.get("kind", "") == _kind


func fly(_index: int) -> void:
	if _kind != "eclipseSky":
		_swing_round()
		return
	_ground.go_on()
	landed.emit()


# The axis on to where it stands at another time of the year; its marks go along, then are drawn anew.
func _swing_round() -> void:
	if _swing:
		_swing.kill()
	var from := _season
	var way := wrapf(stage().season - from, -179.9, 180.1)
	_swing = create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_swing.tween_method(_lean_to, from, from + way, SWING_SECONDS)
	_swing.tween_callback(_mark_anew)


func _lean_to(season: float) -> void:
	_season = season
	var pole := axis(season)
	_earth.set_meta("pole", pole)
	_marks.basis = Basis(Quaternion(_marks.pole, pole))


func _mark_anew() -> void:
	_marks.queue_free()
	_marks = SeasonMarks.new(_earth.get_meta("pole"), _earth.get_node("ball").scale.x, _kind == "polar")
	_earth.add_child(_marks)
	landed.emit()


# --- Pieces


func _body(id: String, radius: float, at: Vector3) -> Node3D:
	var body := Bodies.make(id, radius, TO_SUN)
	body.position = at
	_made.add_child(body)
	return body


func _say(said: String, at: Vector3, tall := 0.05, color := Color(0.85, 0.93, 1.0)) -> Writing:
	var line := Pane.label(said, tall * 1.4, true)
	line.turned = Writing.Turned.WHOLLY
	line.modulate = color
	line.position = at
	_made.add_child(line)
	return line


# Sunlight as arrows of light coming in from the right.
func _sunlight(reach: float, height: float) -> void:
	for i in 5:
		var y := height + (i - 2) * 0.24
		var points := PackedVector3Array([Vector3(reach + 0.9, y, 0), Vector3(reach, y, 0), Vector3(reach + 0.09, y + 0.045, 0), Vector3(reach, y, 0), Vector3(reach + 0.09, y - 0.045, 0)])
		_made.add_child(Ways.band(points, Color(1.0, 0.8, 0.4), 0.7, 0.008))
	_say(Words.say("sunlight"), Vector3(reach + 0.45, height + 0.68, 0), 0.05, Color(1.0, 0.85, 0.55))


# --- The seasons


# Which way Earth's axis points when she leans toward the Sun as at `phase` (0: June, 90: September).
static func axis(phase: float) -> Vector3:
	var lean := TO_SUN.rotated(Vector3.UP, -deg_to_rad(phase))
	return (Vector3.UP * cos(TILT) + lean * sin(TILT)).normalized()


func _year() -> void:
	_body("sun", 0.3, MIDDLE)
	var way := Ways.band(Ways.circle(1.75), Color(0.4, 0.65, 1.0))
	way.position = MIDDLE
	_made.add_child(way)
	var pole := (Vector3.UP * cos(TILT) + Vector3.LEFT * sin(TILT)).normalized()
	_earth = _body("earth", 0.2, MIDDLE)
	Globe.add_axis(_earth, pole, 0.2)
	_earth.set_meta("pole", pole)
	var lesson := Guides.find("seasons")
	for one: Array in [["june-solstice", Vector3.RIGHT], ["september-equinox", Vector3.FORWARD], ["december-solstice", Vector3.LEFT], ["march-equinox", Vector3.BACK]]:
		for chapter: Dictionary in lesson.stations:
			if chapter.id == one[0]:
				_say(chapter.title, MIDDLE + one[1] * 1.75 + Vector3(0, -0.36, 0), 0.045)


func _leaning(radius: float, at: Vector3) -> void:
	_season = stage().get("season", 0.0)
	var pole := axis(_season)
	_earth = _body("earth", radius, at)
	_earth.set_meta("pole", pole)
	_marks = SeasonMarks.new(pole, radius, _kind == "polar")
	_earth.add_child(_marks)
	_sunlight(radius + 0.35, at.y + (0.0 if _kind == "staged" else 0.9))


# --- The Moon


func _moon_at(age: float, lean := 0.0, out := 1.55) -> Vector3:
	# From new moon - toward the Sun - counterclockwise as seen from the north.
	var way := TO_SUN.rotated(Vector3.UP, deg_to_rad(age))
	return MIDDLE + (way * cos(lean) + Vector3.UP * sin(lean)) * out


func _month() -> void:
	_earth = _body("earth", 0.32, MIDDLE)
	_earth.set_meta("pole", axis(90.0))
	_moon = _body("moon", 0.087 * 1.35, _moon_at(stage().moonAgeDegrees))
	_sunlight(2.0, MIDDLE.y)
	if _kind == "phasesShadow":
		_moon.position = _moon_at(180.0, MOON_TILT, 1.55)
		_made.add_child(Eclipse.shade(MIDDLE, TO_SUN, 0.32, 2.2))
		var way := Ways.band(Ways.circle(1.55, Basis(Vector3.BACK, -MOON_TILT)), Color(0.6, 0.7, 0.85), 0.4)
		way.position = MIDDLE
		_made.add_child(way)
		_made.add_child(MoonMarks.line("earthShadow", MIDDLE + Vector3(-1.75, -0.4, 0)))
		_made.add_child(MoonMarks.line("moonOrbit", _moon_at(0.0, -MOON_TILT) + Vector3(0, -0.1, 0)))
		return
	var flat := Ways.band(Ways.circle(1.55), Color(0.6, 0.7, 0.85), 0.4)
	flat.position = MIDDLE
	_made.add_child(flat)
	for i in 4:
		_made.add_child(MoonMarks.line(MoonMarks.NAMES[i * 2], _moon_at(i * 90.0, 0.0, 1.8) + Vector3(0, -0.14, 0), 0.05))
	# As it looks from Earth at the same moment, large over the scene.
	_seen = _body("moon", 0.46, MIDDLE + Vector3(0, 1.2, -0.8))
	_say(Words.say("from_earth"), MIDDLE + Vector3(0, 0.64, -0.6), 0.042)
	_phase = _say("", MIDDLE + Vector3(0.95, 1.2, -0.7), 0.06)
	if stage().get("showNearSide", false):
		var mark := Skies.glow(Color(1.0, 0.45, 0.3), 0.12, 1.6, 6.0)
		mark.name = "mark"
		_moon.add_child(mark)
		var name_line := MoonMarks.line("nearSide", Vector3.ZERO, 0.036, Color(1.0, 0.7, 0.6))
		name_line.name = "near"
		_moon.add_child(name_line)


# --- Moving on


func _process(delta: float) -> void:
	_time += delta
	match _kind:
		"orbit":
			var a := _time * TAU / YEAR
			var way := Vector3(cos(a), 0, -sin(a))
			_earth.position = MIDDLE + way * 1.75
			Bodies.light(_earth, -way)
		"phasesOrbit":
			_go_round()
		"eclipseSky":
			_ground.move_on(stage(), delta)
	if _earth:
		if _marks:
			_marks.turn(_time * 0.35)
		_earth.get_node("ball").basis = Globe.standing(_earth.get_meta("pole"), _time * 0.35, _earth.get_node("ball").scale.x)


func _go_round() -> void:
	var age: float = stage().moonAgeDegrees + _time * 360.0 / MONTH
	_moon.position = _moon_at(age)
	var told := MoonMarks.told(age)
	if _phase.text != told:
		_phase.text = told
	var toward := (MIDDLE - _moon.position).normalized()
	var ball: MeshInstance3D = _moon.get_node("ball")
	ball.basis = Basis(toward, Vector3.UP.cross(toward), Vector3.UP).scaled(Vector3.ONE * ball.scale.x)
	if _moon.has_node("mark"):
		_moon.get_node("mark").position = toward * ball.scale.x * 1.02
		_moon.get_node("near").position = toward * ball.scale.x * 2.6
	# The same Moon turned so that one looks at it from Earth: its near side to the player, the Sun
	# where it then is.
	var eye := (player.head.global_position - _seen.global_position).normalized()
	var turned := Basis(Quaternion(toward, Vector3(eye.x, 0, eye.z).normalized()))
	var seen_ball: MeshInstance3D = _seen.get_node("ball")
	var face := turned * toward
	seen_ball.basis = Basis(face, Vector3.UP.cross(face), Vector3.UP).scaled(Vector3.ONE * seen_ball.scale.x)
	Bodies.light(_seen, turned * TO_SUN)
