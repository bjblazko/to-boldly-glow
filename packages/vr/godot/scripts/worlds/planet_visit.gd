class_name PlanetVisit
extends World
# Before the Sun and each planet in turn, as the web app's grand tour: one glides up to the first and
# is taken all round it, over its day, along the edge of night and past the Sun behind it; then on to
# the next: past the planet one was at and out, till a point of light ahead grows into another
# world. Without a guide one flies oneself (through Saturn's rings, too).

const PLANETS := ["sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]
# Moons are visited from their planet; those who go on from planet to planet pass them by.
const MOONS := ["moon", "io", "europa", "ganymede", "callisto", "titan", "titania", "oberon", "triton"]
const IDS := PLANETS + MOONS
# How far off a moon's planet is drawn (m).
const PARENT_FAR := 2800.0
# How big Earth is here (m), the others as they are to her - or, drawn together, all alike. The Sun
# is always shown smaller than she is.
const EARTH := 30.0
const ALIKE := 100.0
const SUN := 520.0
const GLIDE_SECONDS := 13.0
# Once round a planet while it is told about, as in the web app, but no slower or faster than this
# (degrees a second); how far up (degrees) and how much nearer one goes meanwhile.
const SLOWEST := 6.0
const FASTEST := 10.0
const UP := 14.0
const NEARER := 0.16
# From one planet to the next: how far (m), how long (s).
const BETWEEN := 4300.0
const FLIGHT_SECONDS := 12.0
# Seen from before a planet the Sun stands behind one's left shoulder: most of the day side shows, and
# the edge of night.
const OVER_SHOULDER := Vector3(-0.82, 0.2, 0.53)
# The Sun as it stands in the sky (m; it is 3500 m off).
const SUN_FAR := 3500.0
const SUN_SEEN := 62.0

var _here: Node3D
var _next: Node3D
var _id := "sun"
var _next_id := ""
var _warp := Warp.new()
var _day := 0.0
# How long one has been before this planet (s; below 0: not yet), and how fast one goes round (degrees/s).
var _stayed := -1.0
var _pace := 0.0
var _full_pace := SLOWEST
var _flying := -1.0
var _from := Vector3.ZERO
var _way := Vector3.FORWARD
var _long := 0.0
var _to_sun := OVER_SHOULDER.normalized()
var _sun_there: Vector3
var _sun: MeshInstance3D
var _corona: MeshInstance3D


static func index_of(id: String) -> int:
	return IDS.find(id)


static func radius_of(id: String) -> float:
	if id == "sun":
		return SUN
	if Words.true_sizes:
		return EARTH * Bodies.about(id).radiusKm / Bodies.about("earth").radiusKm
	return ALIKE


# How far from its middle one stops: a large planet fills more of the view than a small one; before
# Saturn one stays clear of the rings.
static func stop_at(id: String) -> float:
	var radii := 2.9 * pow(radius_of(id) / 100.0, -0.2)
	return radius_of(id) * (maxf(radii, 3.5) if id == "saturn" else clampf(radii, 2.3, 4.5))


func _init() -> void:
	super()
	moves = Moves.FLY
	for id: String in IDS:
		var is_moon := id in MOONS
		places.append({"at": Vector3(0, 0, stop_at(id) * 2.2), "facing": 0.0, "text": ("moon-" if is_moon else "planet-") + id, "pace": radius_of(id) * 0.45, "guided": is_moon})


func _ready() -> void:
	add_child(Skies.environment(Vector3.UP, 0.5, Color.BLACK))
	heavens.add_child(Skies.stars())
	_sun = Skies.glow(Color(1.0, 0.93, 0.8), 420.0, 1.6, 7.0)
	heavens.add_child(_sun)
	_corona = Bodies.corona(SUN_SEEN)
	heavens.add_child(_corona)
	heavens.add_child(_warp)


func _set_sun(way: Vector3) -> void:
	_to_sun = way
	for one: Node3D in [_sun, _corona]:
		one.position = way * SUN_FAR


func _show_sun(on: bool) -> void:
	_sun.visible = on
	_corona.visible = on


func flares_from() -> Vector3:
	# Before the Sun itself it shines from there.
	return _to_sun if _sun.visible else -player.head.global_position


func covers() -> Array[Vector4]:
	var balls: Array[Vector4] = []
	for one: Node3D in [_here, _next]:
		if one and _sun.visible:
			balls.append(Vector4(one.position.x, one.position.y, one.position.z, one.get_meta("radius")))
	return balls


func _make(id: String, to_sun: Vector3) -> Node3D:
	var toward := Basis(Vector3.UP, atan2(to_sun.x, to_sun.z) - atan2(OVER_SHOULDER.x, OVER_SHOULDER.z))
	_day = PlanetSystem.day_with_parent(Bodies.about(id), toward) if id in MOONS else PlanetSystem.clear_day(id, toward.z)
	var whole := PlanetSystem.make(id, radius_of(id), to_sun, _day)
	if id in MOONS:
		whole.add_child(PlanetSystem.parent_of(Bodies.about(id), PARENT_FAR, to_sun, _day))
	elif Words.true_sizes and radius_of(id) > EARTH * 1.5 and id != "sun":
		whole.add_child(PlanetSystem.earth_beside(radius_of(id), EARTH, toward, to_sun, _day))
	add_child(whole)
	return whole


# From a planet to its moons, and back.
func actions() -> Array[Dictionary]:
	if not station.is_empty():
		return []
	var ids: Array = [Bodies.about(_id).parent] if _id in MOONS else Bodies.moons_of(_id).map(func(moon: Dictionary) -> String: return moon.id)
	var keys: Array[Dictionary] = []
	for id: String in ids:
		keys.append({"id": id, "label": Words.body(id)})
	return keys


func act(id: String) -> void:
	wants.emit("planets", index_of(id))


# --- Coming, and being taken round


func arrive(index: int) -> void:
	for one: Node3D in [_here, _next]:
		if one:
			one.queue_free()
	_next = null
	_flying = -1.0
	_warp.visible = false
	_id = IDS[index]
	_set_sun(OVER_SHOULDER.normalized())
	_here = _make(_id, _to_sun)
	_show_sun(index != 0)
	_stayed = -1.0


func ready_at(_index: int) -> void:
	_stayed = 0.0
	_pace = 0.0


func begin(told: float) -> float:
	_full_pace = clampf(360.0 / maxf(told - FLIGHT_SECONDS, 1.0), SLOWEST, FASTEST)
	return super(told)


# How far from the planet's middle and how high (degrees) one is after so many seconds.
func _aim(seconds: float) -> Vector2:
	var stop := stop_at(_id)
	if seconds < GLIDE_SECONDS:
		return Vector2(stop * lerpf(2.2, 1.0, 1.0 - pow(1.0 - seconds / GLIDE_SECONDS, 3.0)), 0.0)
	if station.is_empty():
		return Vector2(stop, 0.0)
	var on := pow(sin((seconds - GLIDE_SECONDS) * 0.055), 2.0)
	return Vector2(stop * (1.0 - (0.0 if _id == "saturn" else NEARER) * on), deg_to_rad(UP) * on)


func _go_round(delta: float) -> void:
	var before := _aim(_stayed)
	_stayed += delta
	var now := _aim(_stayed)
	if not station.is_empty():
		_pace = lerpf(_pace, _full_pace, 1.0 - exp(-delta * 0.35))
		player.turn_round(Vector3.ZERO, deg_to_rad(_pace) * delta)
	var out := player.head.global_position
	out.y = 0.0
	player.global_position += out.normalized() * (now.x * cos(now.y) - before.x * cos(before.y)) + Vector3.UP * (now.x * sin(now.y) - before.x * sin(before.y))


# --- On to the next


# What is said on the way to a planet, before what is told about it.
func clips_before(index: int) -> Array:
	return [] if IDS[index] in MOONS else ["tours/grand/%s-approach" % IDS[index]]


# One flies on if the planet left behind is about where one looks; else one is moved in the dark.
func flies_to(index: int, _then: Dictionary) -> bool:
	if _id in MOONS or IDS[index] in MOONS:
		return false
	var ahead := -player.head.global_position
	ahead.y = 0.0
	return _flying < 0.0 and index != place and ahead.length() > radius_of(_id) and ahead.normalized().dot(player.ahead()) > 0.5


func fly(index: int) -> void:
	_stayed = -1.0
	_from = player.head.global_position
	_way = Vector3(-_from.x, 0, -_from.z).normalized()
	_next_id = IDS[index]
	# One comes to its day side: on the way the Sun is seen to have moved.
	_sun_there = Basis(Vector3.UP, atan2(-_way.x, -_way.z)) * OVER_SHOULDER.normalized()
	_next = _make(_next_id, _sun_there)
	_next.position = _way * BETWEEN
	_long = (_next.position - _way * stop_at(_next_id) - _from).dot(_way)
	_warp.basis = Basis.looking_at(_way, Vector3.UP)
	_flying = 0.0


func _process(delta: float) -> void:
	_day += delta / 86400.0
	_show_names(station.is_empty() or Words.tour_names)
	# Behind a planet the Sun's corona shows in full.
	Bodies.open_corona(_corona, 1.0 - player.flare.clear_of)
	if _here:
		Bodies.turn(_here.get_node("body"), _day)
	if _flying >= 0.0:
		_fly_on(delta)
	elif _stayed >= 0.0 and not player.taken_over:
		_go_round(delta)


func _show_names(on: bool) -> void:
	for one: Node3D in get_tree().get_nodes_in_group(PlanetSystem.NAMES):
		one.visible = on


# Where one is once `gone` (0 to 1) of the way is behind one: off to the side while passing the planet
# left behind, and down to the next one's middle.
func _on_way(gone: float) -> Vector3:
	var along := gone * _long
	var passing := pow(sin(PI * clampf(along / (_from.dot(-_way) * 2.0), 0.0, 1.0)), 2.0)
	var wide := radius_of(_id) * (2.7 if _id == "saturn" else 1.75)
	var line := _from + _way * along + _way.cross(Vector3.UP) * wide * passing
	line.y = lerpf(_from.y, 0.0, smoothstep(0.0, 1.0, gone))
	return line


# Slow past the planet, fast between the two, and softly up to the next.
static func _eased(u: float) -> float:
	return smoothstep(0.0, 1.0, u) * smoothstep(0.0, 1.0, u) if u < 0.5 else 1.0 - 0.75 * pow(2.0 - 2.0 * u, 3.0)


func _fly_on(delta: float) -> void:
	var before := _on_way(_eased(_flying))
	var was := _flying
	_flying = minf(1.0, _flying + delta / FLIGHT_SECONDS)
	var now := _on_way(_eased(_flying))
	player.global_position += now - before
	_warp.fly((now - before).length() / maxf(delta, 0.001), delta)
	# The Sun is left behind, or come home to.
	if was <= 0.5 and _flying > 0.5:
		_set_sun(_sun_there)
		_show_sun(_next_id != "sun")
	if _flying >= 1.0:
		_land()


# The next planet becomes the middle of things; nothing is seen to move.
func _land() -> void:
	_flying = -1.0
	player.global_position -= _next.position
	_next.position = Vector3.ZERO
	_here.queue_free()
	_here = _next
	_id = _next_id
	_next = null
	_warp.visible = false
	_stayed = GLIDE_SECONDS
	_pace = 0.0
	landed.emit()


func allowed(from: Vector3, to: Vector3) -> Vector3:
	if _flying >= 0.0:
		return from
	var r := to.length()
	return to if r < 0.01 else to / r * clampf(r, radius_of(_id) * 1.12, radius_of(_id) * 13.0)
