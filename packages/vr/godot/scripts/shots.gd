class_name Shots
# Pictures of the places, on a computer: every world's (or, `-- --only=pad,orbit`, some worlds').

var _main: Node
var _folder: String


func _init(main: Node, folder: String) -> void:
	_main = main
	_folder = folder


func take() -> void:
	var only: PackedStringArray = []
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--only="):
			only = argument.trim_prefix("--only=").split(",")
	Words.voice = false
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--film="):
			await _film(argument.trim_prefix("--film="))
			_main.get_tree().quit()
			return
	for id: String in Worlds.ALL:
		if id in only or only.is_empty() and id not in ["lab", "hangar", "route", "flightpath"]:
			await _world(id)
	if "menu" in only:
		await _menu()
	if "around" in only:
		await _around()
	if "below" in only:
		await _below()
	if "licenses" in only:
		await _licenses()
	for one in only:
		if one.begins_with("takes:"):
			await _takes(one.trim_prefix("takes:"))
	for guide: Dictionary in Guides.all():
		if guide.id in only:
			await _guide(guide)
	_main.get_tree().quit()


func _world(id: String) -> void:
	await _main.enter(id)
	var count: int = _main._world.places.size()
	for i in count:
		if i > 0:
			_main._name = ""
			await _main.enter(id, i)
		if id == "planets":
			await _seconds(1.2)
			_main._world._stayed = PlanetVisit.GLIDE_SECONDS
			_main._player.global_position.z -= _main._player.head.global_position.z - PlanetVisit.stop_at(PlanetVisit.IDS[i])
		await _picture("%s-%d" % [id, i])
	if id == "pad":
		await _launch()
	if id == "observatory":
		_main._world._planets.picked_small.emit("halley")
		await _picture("observatory-halley")
		for from: Array in [["risen", Vector3(0, 6, 4), -0.95], ["above", Vector3(0, 17, 3), -1.35], ["beneath", Vector3(0, -3, 3), 0.8]]:
			_main._player.global_position += from[1] - _main._player.head.global_position
			_main._player.head.rotation.x = from[2]
			await _picture("observatory-" + from[0])
		_main._player.head.rotation.x = 0.0
		await _menu()


# The menu's pages (`--only=menu`), the start page some seconds on: its planets move.
func _menu() -> void:
	if _main._name != "observatory":
		await _main.enter("observatory")
	for page: String in Menu.PAGES:
		_main._desk.open_menu(page)
		# As on the headset.
		var grip := Handle.new(_main._desk.menu)
		_main._desk.menu.add_child(grip)
		_main._desk.menu.grip = grip
		await _seconds(2.0)
		await _picture("menu-" + page)
	await _seconds(4.0)
	_main._desk.open_menu("start")
	await _seconds(6.0)
	await _picture("menu-start-later")


func _launch() -> void:
	await _main.enter("pad", 1)
	_main._act("launch")
	while _main._world.takes.get_now < 1.5:
		await _main.get_tree().process_frame
	await _picture("pad-launch-deck")
	await _main.enter("pad", 3)
	_main._act("launch")
	for at: float in [3.0, 9.0, 20.0]:
		while _main._world.takes.get_now < at:
			await _main.get_tree().process_frame
		await _picture("pad-launch-%d" % int(at))


func _seconds(count: float) -> void:
	await _main.get_tree().create_timer(count).timeout


func _picture(name: String) -> void:
	await _seconds(0.25)
	# For showing them (`-- --clean`): without the touch controls and the panels.
	if "--clean" in OS.get_cmdline_user_args():
		_main._flat.visible = false
		_main._desk.clear()
		await _seconds(0.1)
	await RenderingServer.frame_post_draw
	_main.get_viewport().get_texture().get_image().save_png("%s/%s.png" % [_folder, name])


# Every station of a tour or lesson, some seconds after one has come there.
func _guide(guide: Dictionary) -> void:
	for i in guide.stations.size():
		# While it comes to a place it takes no other orders.
		while _main._busy:
			await _main.get_tree().process_frame
		_main.lead(guide.id, i)
		while _main._busy or _main._guide.step != i:
			await _main.get_tree().process_frame
		_main._guide.paused = true
		await _seconds(2.6)
		await _picture("%s-%02d" % [guide.id, i])


# A station of the Apollo tour that shows takes on the mission's clock: each at its beginning, its
# middle and its end (`--only=takes:landing`).
func _takes(id: String) -> void:
	var stations: Array = Guides.find("apollo11Tour").stations
	_main.lead("apollo11Tour", stations.find_custom(func(one: Dictionary) -> bool: return one.id == id))
	while _main._busy:
		await _main.get_tree().process_frame
	_main._guide.paused = true
	var takes: Takes = _main._world.takes
	takes.stop()
	for i in takes._list.size():
		takes._begin(i)
		for share: float in [0.1, 0.5, 0.95]:
			takes.get_now = lerpf(takes.take.from, takes.take.to, share)
			await _picture("take-%s-%d-%02d" % [id, i, int(share * 100)])
			if takes.take.get("inside"):
				_main._player.head.rotation.x = deg_to_rad(-40.0)
				await _picture("take-%s-%d-%02d-down" % [id, i, int(share * 100)])
				_main._player.head.rotation.x = 0.0


# Straight down on Earth from low orbit: ice, sea, land.
func _below() -> void:
	_main.lead("apollo11Tour", 2)
	while _main._busy:
		await _main.get_tree().process_frame
	_main._guide.paused = true
	_main._desk.clear()
	for angle: float in [-30.0, -20.0, -10.0, 0.0, 10.0, 30.0, 160.0, 175.0, 190.0]:
		_main._world._low_earth.rotation.x = deg_to_rad(angle)
		_main._player.head.global_basis = Basis(Vector3.RIGHT, -PI / 2.0)
		await _picture("below-%03d" % int(angle))


# How a tour goes on by itself: from a station on, a picture every two seconds, with the voice
# (`-- --film=grand:3:12`: the tour, the station, how many pictures). It is told to go on after five.
func _film(asked: String) -> void:
	var parts := asked.split(":")
	Words.voice = true
	while _main._busy:
		await _main.get_tree().process_frame
	_main.lead(parts[0], int(parts[1]))
	for i in int(parts[2]):
		await _seconds(1.75)
		await _picture("film-%02d" % i)
		print("TBG film %d step %d share %.2f telling %s" % [i, _main._guide.step, _main._guide.share(), _main._teller.telling()])
		if i == 4 and parts.size() > 3:
			_main._go_on(1)


func _licenses() -> void:
	await _main.enter("observatory")
	var close := func() -> void: pass
	Licenses.show_page(_main._desk, close)
	await _picture("licenses-list")
	for at: Array in [[0, 0], [2, 1], [LicenseTexts.all().size() - 1, 0]]:
		Licenses.show_text(_main._desk, close, at[0], at[1])
		await _picture("licenses-text-%d-%d" % at)


# Planets from the day side to the night side: their surface, air, aurora, the covered Sun.
func _around() -> void:
	for asked: Array in [["earth", [-20.0]], ["mars", [20.0]], ["moon", []], ["jupiter", [30.0]], ["saturn", [40.0]], ["sun", [0.0]], ["venus", [60.0]]]:
		if asked[1].is_empty():
			continue
		while _main._busy:
			await _main.get_tree().process_frame
		_main._leave()
		await _main.enter("planets", PlanetVisit.index_of(asked[0]))
		_main._desk.clear()
		_main._world._stayed = -1.0
		for angle: float in asked[1]:
			var way := Vector3(0, 0.18, 1).normalized().rotated(Vector3.UP, deg_to_rad(angle))
			_main._player.rotation.y = 0.0
			_main._player.rotation.y = deg_to_rad(angle) - _main._player._head_yaw()
			_main._player.global_position += way * PlanetVisit.stop_at(asked[0]) - _main._player.head.global_position
			await _seconds(0.7)
			await _picture("around-%s-%d" % [asked[0], int(angle)])
