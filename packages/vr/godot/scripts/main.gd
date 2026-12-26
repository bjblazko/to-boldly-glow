extends Node3D
# Starts the headset (or, on a computer, a plain window) and the scene; logs how fast it runs, also into a
# file of its own (user://speed.log), to be read later without a cable while it is worn.
# With `-- --shots=<folder>` it takes a picture at each place and quits.

const RATE := 72.0
# The headset asks for 1440 x 1584 an eye but its display has 1832 x 1920: drawn nearly as fine as that,
# or thin struts and far stones show as steps.
const SHARPER := 1.2

var _site := Site.new()
var _player := Player.new()
var _since := 0.0
var _frames := 0
var _slowest := 0.0
var _started := false
var _speed := FileAccess.open("user://speed.log", FileAccess.WRITE)


func _ready() -> void:
	RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true)
	add_child(_site)
	_player.site = _site
	add_child(_player)
	var headset := XRServer.find_interface("OpenXR") as OpenXRInterface
	if headset and headset.is_initialized():
		_start_headset(headset)
	else:
		_start_window()


func _start_headset(headset: OpenXRInterface) -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	headset.render_target_size_multiplier = SHARPER
	get_viewport().msaa_3d = Viewport.MSAA_4X
	# Coarser toward the edges of the view, where the lenses blur anyway.
	get_viewport().vrs_mode = Viewport.VRS_XR
	get_viewport().use_xr = true
	headset.session_begun.connect(func() -> void:
		print("TBG rates ", headset.get_available_display_refresh_rates(), " size ", headset.get_render_target_size(), " msaa ", get_viewport().msaa_3d)
		headset.display_refresh_rate = RATE
		Engine.physics_ticks_per_second = int(RATE))
	headset.session_focussed.connect(func() -> void:
		if not _started:
			_started = true
			# A moment for the head's place to be known.
			await get_tree().create_timer(0.5).timeout
			_player.go_to(0))
	headset.pose_recentered.connect(func() -> void: _player.go_to(_player.place, false))


func _start_window() -> void:
	_player.head.position.y = 1.65
	_player.head.fov = 80.0
	_player.go_to(0, false)
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--shots="):
			_shots(argument.trim_prefix("--shots="))


func _shots(folder: String) -> void:
	for i in Player.PLACES.size():
		_player.go_to(i, false)
		for frame in 12:
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/place%d.png" % [folder, i])
	get_tree().quit()


func _process(delta: float) -> void:
	_since += delta
	_frames += 1
	_slowest = maxf(_slowest, delta)
	if _since >= 5.0:
		var gpu := RenderingServer.viewport_get_measured_render_time_gpu(get_viewport().get_viewport_rid())
		var line := "TBG place %d fps %.1f slowest %.1f ms gpu %.1f ms draws %d triangles %d" % [_player.place, _frames / _since, _slowest * 1000.0, gpu, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)]
		print(line)
		_speed.store_line(line)
		_speed.flush()
		_since = 0.0
		_frames = 0
		_slowest = 0.0
