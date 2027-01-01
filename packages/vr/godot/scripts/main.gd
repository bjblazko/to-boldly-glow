extends Node3D
# Starts the headset (or, without one, a plain window) and takes one from world to world: the veil,
# the panel with what there is to read, the voice, the menu. Logs how fast it runs, also into
# user://speed.log, to be read later. With `-- --shots=<folder>` it takes a picture of every place.

var _player := Player.new()
var _world: World
var _name := ""
var _desk := Desk.new(_player)
var _guide := Guide.new()
var _reader := Reader.new(_desk, _guide)
var _flat: Flat
var _teller := Teller.new()
var _subtitles := Subtitles.new(_player)
var _music := Music.new()
var _meter := Meter.new()
var _busy := false
# The tour waits only because the menu is open.
var _held_by_menu := false
# Another voice was chosen in the menu: what is told here is to be told anew.
var _retell := false
# Counts the places gone to: what was begun for one of them ends with it.
var _visit := 0
var _landing := Callable()
var _shots: Shots
var _round: RoundTrip
var _headset := Headset.new()


func _ready() -> void:
	Words.read_settings()
	add_child(_player)
	for one: Node in [_headset, _teller, _desk, _guide, _reader, _subtitles]:
		add_child(one)
	add_child(_music)
	add_child(_meter)
	_meter.too_slow.connect(func() -> void: _headset.draw_coarser(_name))
	_player.menu_wanted.connect(func() -> void: if _world and not _busy: _desk.toggle_menu())
	_player.next_wanted.connect(func() -> void: _go_on(1))
	_player.tale_wanted.connect(_toggle_tale)
	_desk.goes.connect(_go_to_world)
	_desk.leads.connect(lead)
	_desk.opened.connect(_menu_opened)
	_desk.speaks.connect(_enter_again)
	_desk.revoices.connect(_revoice)
	_desk.resizes.connect(_resize)
	_desk.plays.connect(_music.choose)
	_desk.shows_licenses.connect(func() -> void: Licenses.show_page(_desk, _reader.show_panel))
	_reader.goes_on.connect(_go_on)
	_reader.pauses.connect(_pause)
	_reader.tells.connect(_toggle_tale)
	_reader.acts.connect(_act)
	_guide.goes.connect(func(station: Dictionary) -> void: enter(station.world, int(station.place), station))
	_guide.ends.connect(_go_home)
	_teller.told.connect(_all_told)
	_headset.put_on.connect(func() -> void: if not _world and not _busy: _go_home())
	_headset.recentered.connect(_stand_anew)
	if not _headset.start():
		_start_window()
	if RoundTrip.asked_for():
		_round = RoundTrip.new(self)
		_round.go()


func _stand_anew() -> void:
	if _world and not _busy:
		_player.stand_at(_world.places[_world.place])
		_desk.place_all()


func _start_window() -> void:
	_flat = Flat.new(_player)
	_desk.flat = true
	add_child(_flat)
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--shots="):
			_shots = Shots.new(self, argument.trim_prefix("--shots="))
			_shots.take()
			return
	_go_home()


func _process(_delta: float) -> void:
	_desk.show_share(_guide.share() if _guide.leads() else 0.0)
	_player.watching = _guide.is_film() and not _guide.paused
	_music.ducked = _teller.telling() or (_world != null and _world.takes.on_the_air())
	var said: String = _world.takes.said_now() if _world else ""
	if said == "" or _guide.paused:
		said = _guide.title_card()
	_subtitles.say(said if said != "" or not _world else _world.caption())


# Leads through a tour or a lesson.
func lead(guide: String, step := 0) -> void:
	if not _busy:
		_guide.start(guide, step)


# To a world by oneself: whatever tour one was on is over.
func _go_to_world(id: String, place := 0) -> void:
	if _busy:
		return
	_guide.stop()
	enter(id, place)


# Where one starts and every tour ends: the observatory, the menu open.
func _go_home() -> void:
	_guide.stop()
	await enter("observatory")
	# Unless a tour has begun meanwhile: the menu would hold it.
	if not _guide.leads():
		_desk.open_menu()


func enter(id: String, place := 0, station := {}) -> void:
	if _busy:
		return
	_visit += 1
	_retell = false
	_desk.close_menu()
	_hush()
	if _world:
		_world.takes.held = false
	if _name == id and _world and _world.flies_to(place, station):
		_fly_to(place, station)
		return
	_busy = true
	if _world:
		_world.takes.left = true
	await _player.veil(1.0)
	var from := Time.get_ticks_msec()
	if _name != id or not _world:
		_change_world(id)
	_headset.draw_as_fits(id, _shown_from(place, station))
	_come_to(place, station)
	var made := Time.get_ticks_msec()
	await get_tree().process_frame
	await get_tree().process_frame
	print("TBG came to %s %d: made in %d ms, first drawn in %d ms" % [id, place, made - from, Time.get_ticks_msec() - made])
	_busy = false
	_world.takes.left = false
	_world.ready_at(place)
	var act: String = _world.stage().get("act", "")
	if act != "":
		_world.act(act)
	_begin_telling()
	await _player.veil(0.0)


# Goes there without the veil. The voice begins on the way; what there is to read hangs before one
# on arriving - unless one has long gone elsewhere.
func _fly_to(place: int, station: Dictionary) -> void:
	var visit := _visit
	var world := _world
	_world.station = station
	_reader.know(_world, place, station)
	_desk.clear()
	_begin_telling(1.0)
	_landing = func() -> void:
		if visit == _visit and world == _world:
			_world.place = place
			_meter.place = place
			_reader.show_panel()
			_desk.show_photo(station.get("photo"))
	_world.landed.connect(_landing, CONNECT_ONE_SHOT)
	_world.fly(place)


# All the places a station is seen from: a film's takes have their own.
func _shown_from(place: int, station: Dictionary) -> Array:
	var stage: Variant = station.get("stage")
	var list: Array = stage.get("takes", []) if stage else []
	return [place] + list.map(func(one: Dictionary) -> int: return int(one.get("place", place)))


func _change_world(id: String) -> void:
	_leave()
	_name = id
	_world = Worlds.ALL[id].new()
	_world.player = _player
	add_child(_world)
	_world.wants.connect(_go_to_world)
	_world.says.connect(_say_more)
	_world.placed.connect(_stand_there)
	_world.takes.played.connect(_film_over)
	_player.world = _world
	_player.flare.world = _world
	_meter.world = id
	_music.ambience = _world.ambience


func _leave() -> void:
	for hand in _player.hands:
		hand.let_go()
	if _world:
		_player.world = null
		_player.flare.world = null
		remove_child(_world)
		_world.free()
		_world = null


func _come_to(place: int, station: Dictionary) -> void:
	if _landing.is_valid() and _world.landed.is_connected(_landing):
		_world.landed.disconnect(_landing)
	_world.place = place
	_world.station = station
	_world.carried_round = null
	_world.arrive(place)
	_stand()
	_reader.know(_world, place, station)
	_music.only_place = _guide.is_film()
	_reader.show_panel()
	_desk.show_photo(station.get("photo"))


func _stand() -> void:
	var spot := _world.places[_world.place]
	_player.stand_at(spot)
	if _flat:
		_flat.level()
	_meter.place = _world.place
	_desk.close_by = spot.get("moves", -1) == World.Moves.FLOAT


func _stand_there() -> void:
	_stand()
	_desk.place_all()


func _go_on(by: int) -> void:
	if not _world or _busy:
		return
	if _guide.leads():
		_guide.go_to(_guide.step + by)
		return
	# Places only a guide leads to are passed over.
	var next := _world.place
	for tries in _world.places.size():
		next = posmod(next + by, _world.places.size())
		if not _world.places[next].get("guided", false):
			break
	enter(_name, next)


# --- What there is to read and hear


func _say_more(more: Dictionary) -> void:
	_reader.read(Words.text(more.key))
	_reader.show_panel(more["do"])
	_hush()
	if Words.voice:
		_teller.tell(_reader.clips)


# A tour waits while one looks at the menu - else its next station would take the menu away.
func _menu_opened(on: bool) -> void:
	if _world:
		_world.menu_open(on)
	if on and _guide.leads() and not _guide.paused:
		_held_by_menu = true
		_pause()
	elif not on and _held_by_menu:
		_held_by_menu = false
		if _guide.paused:
			_pause()
	if not on and _retell:
		_tell_anew()


func _pause() -> void:
	_guide.paused = not _guide.paused
	_teller.paused = _guide.paused
	_world.takes.held = _guide.paused
	_reader.show_panel()


# The one who spoke is quiet at once; once the menu is closed the other begins.
func _revoice() -> void:
	_retell = _retell or (_guide.leads() and not _guide.is_film()) or _teller.telling()
	_hush()


func _tell_anew() -> void:
	_retell = false
	_guide.paused = false
	_world.takes.held = false
	_reader.know(_world, _world.place, _world.station)
	_reader.show_panel()
	_begin_telling()


func _act(id: String) -> void:
	_hush()
	_world.act(id)
	_reader.show_panel()


func _begin_telling(after := 0.9) -> void:
	var told := Words.voice and not _reader.clips.is_empty()
	if told:
		_teller.tell(_reader.clips, after)
	if _guide.leads():
		var needed := _teller.length if told else (0.0 if _guide.is_film() else _guide.reading())
		var more := _world.begin(needed)
		_guide.arrived(needed + more if told or more > 0.0 else 0.0)


# What still goes on, in real time now, is not to be hidden behind a photo.
func _all_told() -> void:
	if _world.takes.under_way:
		_desk.show_photo(null)
	else:
		_guide.told()


# One that ends while one already leaves it says nothing about the station one is going to.
func _film_over() -> void:
	if not _busy:
		_guide.told()


func _hush() -> void:
	_teller.hush()


func _toggle_tale() -> void:
	if _guide.leads():
		_pause()
	elif _teller.telling():
		_hush()
	else:
		_teller.tell(_reader.clips)


# The planets at the other scale (Words.true_sizes).
func _resize() -> void:
	if _world is Observatory:
		_world.resize()
	else:
		_enter_again()


# What stands here is made anew: in the other language, at the other scale.
func _enter_again() -> void:
	if _busy or not _world:
		return
	var here := _name
	var place := _world.place
	_name = ""
	if _guide.leads():
		lead(_guide.about.id, _guide.step)
	else:
		enter(here, place)
