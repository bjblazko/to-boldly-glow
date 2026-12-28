class_name Hangar
extends World
# The craft as large models on a glass deck, to walk round: taken apart, cut open, a part picked out
# and named (../src/exportCraft.ts, vehicles.json).

# How many times smaller than the real one.
const SMALLER := {"saturnV": 44, "columbia": 4, "eagle": 3, "launcher": 56, "voyager": 5}
const EASE := 1.4

var _about: Dictionary
var _vehicles: Dictionary[String, Node3D] = {}
var _now := ""
# Of the vehicle shown: how far apart, cut and folded, eased from one chapter to the next.
var _state := {"explode": 0.0, "cut": 0.0, "fold": 0.0}
var _parts: Dictionary[String, Dictionary] = {}
var _marks := Node3D.new()
var _pointed: Array[Dictionary] = []
var _time := 0.0
var _facing := 0.5
var _fresh := true


func _init() -> void:
	super()
	ceiling = 3.0
	_about = JSON.parse_string(FileAccess.get_file_as_string("res://assets/vehicles.json"))
	places = [{"at": Vector3(0, 0, 3.9), "facing": 0.0, "text": "saturnV-whole"}]


func _ready() -> void:
	var to_sun := Vector3(-0.55, 0.6, 0.6).normalized()
	add_child(Skies.environment(to_sun, 1.3, Color(0.12, 0.14, 0.18), Basis.IDENTITY, Color(0.07, 0.08, 0.1)))
	add_child(Skies.sunlight(to_sun, 2.0, 12.0))
	add_child(Skies.sunlight(Vector3(0.8, 0.25, 0.4).normalized(), 0.7))
	heavens.add_child(Skies.stars())
	add_child(Observatory.deck_plate(4.8))
	add_child(_marks)


func allowed(_from: Vector3, to: Vector3) -> Vector3:
	var flat := Vector2(to.x, to.z).limit_length(4.4)
	return Vector3(flat.x, to.y, flat.y)


# From chapter to chapter the same craft is opened, taken apart and closed before one's eyes.
func flies_to(_index: int, then: Dictionary) -> bool:
	return not then.is_empty() and then.stage.get("vehicle", "") == _now


func fly(index: int) -> void:
	arrive(index)
	landed.emit()


func _load_vehicle(id: String) -> Node3D:
	var whole := Node3D.new()
	whole.scale = Vector3.ONE / SMALLER[id]
	var parts := {}
	for file: String in [id, "crawler"] if id == "launcher" else [id]:
		var scene: Node3D = load("res://assets/parts-%s.glb" % file).instantiate()
		whole.add_child(scene)
		for about: Dictionary in _about[file].parts:
			var node := scene.get_node_or_null(about.id) as MeshInstance3D
			if node:
				# So many fine beams once more for their shadows are too much.
				if id == "launcher" and about.id not in ["rocket", "launcher"]:
					node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				parts[about.id] = {"node": node, "about": about, "looks": Materials.part(node, id == "launcher")}
	add_child(whole)
	_parts[id] = parts
	return whole


func arrive(_index: int) -> void:
	var told := stage()
	var id: String = told.get("vehicle", "saturnV")
	if not _vehicles.has(id):
		_vehicles[id] = _load_vehicle(id)
	for name_of: String in _vehicles:
		_vehicles[name_of].visible = name_of == id
	if id != _now:
		_state = {"explode": 0.0, "cut": 0.0, "fold": 0.0}
		_time = 0.0
		_facing = 0.5
		_fresh = true
	_now = id
	var gone: Array = told["gone"] if told.get("gone") else []
	for part: String in _parts[id]:
		var one: Dictionary = _parts[id][part]
		one.node.visible = part not in gone and (one.about.kind != "inside" or told.get("cut", 0.0) > 0.0)
	_settle(1.0 if _fresh else 0.0)
	_fresh = false
	_name_parts(told["labels"] if told.get("labels") else [])


func _name_parts(list: Array) -> void:
	for child in _marks.get_children():
		child.queue_free()
	_pointed.clear()
	var names: Dictionary = Words.labels(_now)
	var side := 1.0
	for part: String in list:
		if not _parts[_now].has(part) or not _parts[_now][part].node.visible:
			continue
		var line := Pane.label(names.get(part, part), 0.075, true)
		line.turned = Writing.Turned.WHOLLY
		var pin := Ways.band(PackedVector3Array([Vector3.ZERO, Vector3.RIGHT]), Color(0.55, 0.85, 1.0), 0.7, 0.005)
		_marks.add_child(line)
		_marks.add_child(pin)
		_pointed.append({"part": part, "line": line, "pin": pin, "side": side})
		side = -side
	var scale_line := Pane.label(Words.say("model") % SMALLER[_now], 0.07, true)
	scale_line.position = Vector3(0, 0.05, 1.5)
	scale_line.rotation.x = deg_to_rad(-50.0)
	scale_line.modulate = Color(0.6, 0.75, 0.9)
	_marks.add_child(scale_line)


func _process(delta: float) -> void:
	if _now == "":
		return
	_time += delta
	_settle(1.0 - exp(-delta * 3.0 / EASE))
	_point()


func _settle(share: float) -> void:
	var told := stage()
	for what: String in _state:
		_state[what] = lerpf(_state[what], told.get(what, 0.0) if told.get(what) else 0.0, share)
	var whole := _vehicles[_now]
	# Cut open, it holds still, the missing quarter toward one; else it turns.
	if told.get("cut"):
		_facing = lerp_angle(_facing, -PI / 4.0, share)
	else:
		_facing += share * 0.06
	whole.rotation.y = _facing
	whole.position.y = 0.25 if _now == "voyager" else 0.02
	if _now == "voyager":
		whole.position.y = 1.35
	var picked: String = told["highlight"] if told.get("highlight") else ""
	var top: float = _about[_now].bounds.max[1] * 1.2
	for part: String in _parts[_now]:
		var one: Dictionary = _parts[_now][part]
		_place(one)
		var cut_to: float = _state.cut * top if one.about.kind == "shell" and _state.cut > 0.01 else -1000.0
		for look: ShaderMaterial in one.looks:
			look.set_shader_parameter("cut_to", cut_to)
			look.set_shader_parameter("glow", 0.35 + 0.2 * sin(_time * 2.4) if part == picked else 0.0)


func _place(one: Dictionary) -> void:
	var off: Vector3 = Skies.vector(one.about.explode) * _state.explode
	var turned := Transform3D.IDENTITY
	if one.about.get("hinge") and _state.fold > 0.001:
		var hinge: Dictionary = one.about.hinge
		var turn := Basis(Skies.vector(hinge.axis).normalized(), hinge.angle * _state.fold)
		var pivot := Skies.vector(hinge.pivot)
		turned = Transform3D(turn, pivot - turn * pivot)
	one.node.transform = Transform3D(Basis.IDENTITY, off) * turned


# The height nearest to `wanted` where no name stands yet.
static func _free(used: PackedFloat32Array, wanted: float) -> float:
	for step in 24:
		var y := wanted + (step + 1) / 2 * 0.06 * (1.0 if step % 2 == 0 else -1.0)
		var clear := true
		for other in used:
			clear = clear and absf(other - y) > 0.095
		if clear:
			used.append(y)
			return y
	return wanted


# The names stand beside the model, to one's right and left in turn, a line from each to its part.
func _point() -> void:
	var here := player.head.global_position
	var right := Vector3(-here.z, 0, here.x).normalized() * -1.0
	var reach: float = {"saturnV": 0.38, "launcher": 0.75}.get(_now, 0.95)
	var used := {1.0: PackedFloat32Array(), -1.0: PackedFloat32Array()}
	for one in _pointed:
		var part: Dictionary = _parts[_now][one.part]
		var anchor := Skies.vector(part.about.anchor) if part.about.get("anchor") else Vector3.ZERO
		var at: Vector3 = _vehicles[_now].global_transform * (part.node.transform * anchor)
		var line: Writing = one.line
		var end: Vector3 = Vector3(0, _free(used[one.side], clampf(at.y, 0.15, 2.3)), 0) + right * reach * one.side
		line.global_position = end + right * one.side * (line.size.x / 2.0 + 0.03)
		var way := end - at
		if way.length() > 0.01:
			one.pin.global_transform = Transform3D(Basis(way, way.cross(Vector3.UP).normalized() * 1.0, Vector3.UP), at)
