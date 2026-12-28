class_name World
extends Node3D
# A place to be in: what a world tells the player, the panel and the menu about itself. x east, y up,
# z south, in metres. Each world overrides what differs.

# How one moves: on foot, floating slowly in a cabin, or flying.
enum Moves { WALK, FLOAT, FLY }

# Where one can be taken. Each: "at" (Vector3; on foot x and z count, else where the eyes are),
# "facing" (degrees from north to east), "text" (the key in texts.json); if it differs from the
# world's: "moves", "pace" (m/s), "room" (AABB the eyes stay in), "floor" (height one stands at).
var places: Array[Dictionary] = []
var moves := Moves.WALK
var pace := 1.5
# How strongly things fall (m/s²); above 0 one can jump and pick up stones.
var gravity := 0.0
# On foot, but one can rise from the deck this high (m), to look at things from above.
var ceiling := 0.0
# A sound heard throughout, by its name in assets/audio.
var ambience := "space"
# The stars and all else that never comes nearer; kept round the head.
var heavens := Node3D.new()
# Told by the app: the one who is here.
var player: Player:
	set(one):
		player = one
		takes.player = one
# What goes on here on the mission's clock.
var takes := Takes.new()
var place := 0
# The tour's or lesson's station shown here ({}: one came by oneself), and what it says about the
# stage: how the world is to be set up for it.
var station := {}
# On a tour one is carried slowly round this point (null: not).
var carried_round: Variant = null
# On and on - or, where a planet stands behind it, only so far to either side (radians).
var carried_sway := 0.0

# After `fly`: one is there.
signal landed
signal wants(world: String, place: int)
signal says(text: Dictionary)
# One is to stand at `place` now: it has changed without leaving the station.
signal placed


func _init() -> void:
	add_child(heavens)
	add_child(takes)
	takes.begun.connect(_to_shot)


# A film's take may be seen from another place.
func _to_shot() -> void:
	var from := int(takes.take.get("place", place))
	if from == place:
		return
	place = from
	if carried_round != null:
		carried_round = places[place].get("round", carried_round)
	placed.emit()


# What stands low before the eyes while nobody speaks on the radio.
func caption() -> String:
	return ""


# The ground under a place (m).
func floor_at(_x: float, _z: float) -> float:
	return places[place].get("floor", 0.0)


# Where one may go from `from` when going to `to`.
func allowed(_from: Vector3, to: Vector3) -> Vector3:
	if places[place].has("room"):
		var room: AABB = places[place].room
		return to.clamp(room.position, room.end)
	return to


# What can be done here beside moving on: [{ "id", "label" }].
func actions() -> Array[Dictionary]:
	return []


func act(_id: String) -> void:
	pass


func stage() -> Dictionary:
	return station["stage"] if station.get("stage") else {}


# The menu hangs before one: what would stand behind its writing can step back.
func menu_open(_on: bool) -> void:
	pass


# One has come to a place (the veil still down), and the veil has lifted.
func arrive(_index: int) -> void:
	pass


func ready_at(_index: int) -> void:
	pass


# The narrator begins and needs so many seconds; returns how long the station's takes go on after.
func begin(told: float) -> float:
	var list: Array = stage().get("takes", [])
	return 0.0 if list.is_empty() else takes.start(list, told)


# What is told before the place's own clip (names under narration).
func clips_before(_index: int) -> Array:
	return []


# Whether one can go on to a place without the veil - by flying there, or since only what stands
# before one changes. `then`: the station that will be shown there.
func flies_to(_index: int, _then: Dictionary) -> bool:
	return false


# Goes there; `station` is already the new one, `place` still the old. Ends with `landed`.
func fly(_index: int) -> void:
	landed.emit()


# Where the Sun shines from into the picture (zero: it is not to be seen), and what may stand before
# it: balls (their middle, their radius).
func flares_from() -> Vector3:
	return Vector3.ZERO


func covers() -> Array[Vector4]:
	return []


# Takes a model out of the assets, dressed.
func model(file: String, suit := false) -> Node3D:
	var made: Node3D = load("res://assets/%s.glb" % file).instantiate()
	Materials.dress(made, suit)
	return made


static func without_shadow(node: Node) -> void:
	for mesh in node.find_children("*", "MeshInstance3D", true, false):
		mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
