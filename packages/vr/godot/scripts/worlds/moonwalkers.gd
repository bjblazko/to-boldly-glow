class_name Moonwalkers
extends Node3D
# Armstrong and Aldrin and the things they set up, as they were at a second of the mission: each
# take of theirs (src/takes.ts) is an animation of the models, named after the second it begins.

# From here on both are back inside Eagle; the wind collector went with them.
const BACK_INSIDE := 401888.0

# Where the two are (for one not to walk through them); empty: inside.
var stand: Array[Vector3] = []
var _figures: Array[Node3D] = []
var _items: Node3D
var _last := ""


func add(figures: Array[Node3D], items: Node3D) -> void:
	_figures = figures
	_items = items
	for one: Node3D in figures + [items]:
		add_child(one)
	for clip in Takes.player_of(items).get_animation_list():
		if _last == "" or clip.trim_prefix("t").to_int() > _last.trim_prefix("t").to_int():
			_last = clip


func show_at(takes: Takes) -> void:
	var out := takes.pose(_items)
	var later := takes.get_now > BACK_INSIDE
	if later:
		Takes.show_clip(_items, _last, INF)
	_items.visible = out or later
	for part: String in ["swc", "swcFoil"]:
		_items.get_node(part).visible = not later
	stand.clear()
	for figure in _figures:
		figure.visible = takes.pose(figure)
		if figure.visible:
			stand.append((figure.get_node("body") as Node3D).position)


# Eagle's exhaust blew the flag over, as Aldrin saw: `fallen` 0 to 1.
func topple(fallen: float) -> void:
	for part: String in ["flag", "flagCloth"]:
		(_items.get_node(part) as Node3D).rotate_object_local(Vector3.RIGHT, -fallen * deg_to_rad(84.0))
