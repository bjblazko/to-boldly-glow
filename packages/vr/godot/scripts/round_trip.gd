class_name RoundTrip
# Goes to every place of every world, every station of every tour and lesson by itself, a few seconds
# each, if user://round is there on starting (see scripts/round.sh): shows on the headset that all of them load, how long that takes, and - worn - how fast they run.

const STAY := 7.0
const LAUNCH := 32.0
const WATCHED := 12.0
const ASKED := "user://round"

var _main: Node
# The worlds the file names; none: all.
static var _only: PackedStringArray = []


func _init(main: Node) -> void:
	_main = main


# Once: the file is taken away again.
static func asked_for() -> bool:
	if not FileAccess.file_exists(ASKED):
		return false
	_only = FileAccess.get_file_as_string(ASKED).strip_edges().split(",", false)
	DirAccess.remove_absolute(ASKED)
	return true


func go() -> void:
	while _main._busy:
		await _main.get_tree().process_frame
	Words.voice = false
	for trial: Array in [["coarse", _coarsen], ["paint", _paint], ["trim", _trim], ["watch", _watch], ["launch", _launch], ["warp", _warp], ["edges", _edges], ["menus", _menus], ["voices", _voices], ["shadows", _shadows]]:
		if trial[0] in _only:
			await trial[1].call()
			print("TBG round done")
			return
	for id: String in Worlds.ALL:
		if not _only.is_empty() and id not in _only:
			continue
		var count := 1
		var i := 0
		while i < count:
			var from := Time.get_ticks_msec()
			await _main.enter(id, i)
			count = _main._world.places.size()
			print("TBG round %s %d of %d in %d ms" % [id, i + 1, count, Time.get_ticks_msec() - from])
			await _look("%s %d" % [id, i])
			# The heaviest view there is: the launch, from the deck beside it and from the meadow.
			if id == "pad" and i in [1, 3]:
				print("TBG round launch from place %d" % i)
				_main._act("launch")
				await _main.get_tree().create_timer(LAUNCH if _worn() else 0.3).timeout
			i += 1
	for guide: Dictionary in Guides.all():
		if _only.is_empty() or guide.id in _only:
			await _follow(guide, range(guide.stations.size()))
	# One station alone: "planetSizes:6".
	for asked: String in _only:
		if ":" in asked:
			await _follow(Guides.find(asked.get_slice(":", 0)), [asked.get_slice(":", 1).to_int()])
	print("TBG round done")


# What happens when the picture is drawn at another size while the app runs.
func _coarsen() -> void:
	await _main.enter("observatory", 0)
	for size: float in [1.2, 1.05, 0.9, 1.2]:
		_main._headset.draw_at(size)
		await _look("size %s" % size)


# What drawing the edges of the view coarser saves, step by step, and left to the headset.
func _edges() -> void:
	await _main.enter("tranquility", 2)
	var device: OpenXRInterface = XRServer.find_interface("OpenXR")
	print("TBG edges can be drawn coarser: ", device.is_foveation_supported())
	for set_to: Array in [[0, false], [1, false], [2, false], [3, false], [2, true], [0, false], [2, false]]:
		device.foveation_level = set_to[0]
		device.foveation_dynamic = set_to[1]
		await _cost("edges %d %s" % set_to)
		await _look("edges %d %s" % set_to)


# What finer shadows cost where there are most of them.
func _shadows() -> void:
	for spot: Array in [["tranquility", 2], ["pad", 1], ["pad", 3]]:
		await _main.enter(spot[0], spot[1])
		await _level()
		var sun: DirectionalLight3D = _main._world.find_children("*", "DirectionalLight3D", true, false).filter(func(one: DirectionalLight3D) -> bool: return one.shadow_enabled)[0]
		for split: bool in [false, true, false, true]:
			sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if split else DirectionalLight3D.SHADOW_ORTHOGONAL
			var what := "shadows %s %d split %s" % [spot[0], spot[1], split]
			await _cost(what)
			await _look(what)


# The headset may lie there on its face: then where it looks is taken for ahead all the same.
func _level() -> void:
	if not _worn() or absf(_main._player.head.global_basis.z.y) < 0.5:
		return
	XRServer.center_on_hmd(XRServer.RESET_FULL_ROTATION, true)
	await _main.get_tree().process_frame
	await _main.get_tree().process_frame
	_main._stand_anew()


# What happens when a lot is written.
func _paint() -> void:
	await _main.enter("planets", 4)
	await _look("written 0")
	for turn in 5:
		for i in 60:
			var line := Pane.label("Trial %d %d" % [turn, i], 0.05)
			_main._world.add_child(line)
			await _main.get_tree().process_frame
			await _main.get_tree().process_frame
			line.queue_free()
		await _look("written %d" % ((turn + 1) * 60))


# The launch from the meadow at a few seconds after liftoff.
func _launch() -> void:
	await _main.enter("pad", 3)
	for at: float in [-3.0, 5.0, 12.0, 25.0]:
		_main._world.takes.start([{"from": at, "to": at + 9.0}])
		await _look("launch %d" % int(at))


# On the way from one planet to the next.
func _warp() -> void:
	_main.lead("grand", 3)
	await _main.get_tree().create_timer(16.0).timeout
	_main._guide.go_to(4)
	for i in 6:
		await _main.get_tree().create_timer(2.0).timeout
		print("TBG look warp %d" % i)
	await _main.get_tree().create_timer(3.0).timeout


# What each thing costs the graphics chip where it has most to do: the picture without it, one after
# the other.
func _trim() -> void:
	for spot: Array in [["pad", 1], ["tranquility", 2]]:
		await _main.enter(spot[0], spot[1])
		print("TBG trim ", spot)
		await _trim_world(_main._world)


# Every page of the menu; and Orion, the other narrator, by the length of what he is to say.
func _menus() -> void:
	await _main.enter("observatory", 0)
	for page: String in Menu.PAGES:
		_main._desk.open_menu(page)
		await _look("menu %s" % page)
	var usual := Words.narrator
	Words.narrator = "orion"
	Words.voice = true
	await _main.enter("planets", 3)
	print("TBG orion tells %.1f s: %s" % [_main._teller.length, _main._teller.telling()])
	await _look("orion")
	Words.narrator = usual


# Another voice, then none, chosen while a tour is told: the old one is quiet at once.
func _voices() -> void:
	var usual := Words.narrator
	Words.narrator = "lyra"
	Words.voice = true
	_main.lead("grand", 3)
	await _main.get_tree().create_timer(4.0).timeout
	for wanted: String in ["orion", "nobody"]:
		_main._desk.open_menu("settings")
		_main._desk.menu._toggle("voice")
		print("TBG voices: %s chosen, still telling: %s" % [wanted, _main._teller.telling()])
		_main._desk.close_menu()
		await _main.get_tree().create_timer(3.0).timeout
		print("TBG voices: menu closed, telling: %s, takes %.1f s, tour goes on: %s" % [_main._teller.telling(), _main._teller.length, _main._guide.leads() and not _main._guide.paused])
	Words.narrator = usual
	Words.voice = true
	Words.keep_settings()


# Whole tours as one who only watches has them: voice, films, going on by themselves ("watch,grand";
# from a station on: "watch,grand:3").
func _watch() -> void:
	Words.voice = true
	for asked in _only:
		var id := asked.get_slice(":", 0)
		if Guides.find(id).is_empty():
			continue
		# As one does it: out of the menu.
		_main._desk.open_menu("tours")
		await _main.get_tree().create_timer(1.0).timeout
		if ":" in asked:
			_main.lead(id, asked.get_slice(":", 1).to_int())
		else:
			_main._desk.leads.emit(id)
		var seconds := 0
		while _main._guide.leads() or _main._busy:
			await _main.get_tree().create_timer(WATCHED - 2.0).timeout
			await _level()
			await _main.get_tree().create_timer(2.0).timeout
			seconds += int(WATCHED)
			print("TBG look %s %d at %d s" % [id, _main._guide.step, seconds])


func _trim_world(world: World) -> void:
	await _cost("all")
	for sun: DirectionalLight3D in world.find_children("*", "DirectionalLight3D", true, false):
		sun.shadow_enabled = false
		await _cost("no shadows")
		sun.shadow_enabled = true
	for one in world.get_children():
		if one is Node3D and one.visible and not one is Light3D:
			one.visible = false
			await _cost("no %s" % one.name)
			one.visible = true
	await _cost("all")


func _cost(what: String) -> void:
	var tree: SceneTree = _main.get_tree()
	await tree.create_timer(0.7).timeout
	var of: RID = _main.get_viewport().get_viewport_rid()
	var sum := 0.0
	for i in 100:
		await tree.process_frame
		sum += RenderingServer.viewport_get_measured_render_time_gpu(of)
	print("TBG cost %s: %.1f ms" % [what, sum / 100.0])


# A stay, and in its last third the word that a picture can be taken (scripts/tour.sh).
func _look(what: String) -> void:
	var tree: SceneTree = _main.get_tree()
	await _level()
	await tree.create_timer(STAY * 0.6 if _worn() else 0.2).timeout
	print("TBG look ", what)
	await tree.create_timer(STAY * 0.4 if _worn() else 0.1).timeout


# Stations of a tour or lesson.
func _follow(guide: Dictionary, steps: Array) -> void:
	for step: int in steps:
		var from := Time.get_ticks_msec()
		# While it comes to a place it takes no other orders.
		while _main._busy:
			await _main.get_tree().process_frame
		_main.lead(guide.id, step)
		while _main._busy:
			await _main.get_tree().process_frame
		_main._guide.paused = true
		print("TBG round %s %d of %d in %d ms" % [guide.id, step + 1, guide.stations.size(), Time.get_ticks_msec() - from])
		await _look("%s %d" % [guide.id, step])


func _worn() -> bool:
	return _main.get_viewport().use_xr and _main._headset.worn
