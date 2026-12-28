class_name Headset
extends Node
# The headset itself: how fast and how finely it draws, whether it is worn.

signal put_on
signal recentered

const RATE := 72.0
# How finely it is drawn: the headset asks for 1440 x 1584 an eye but its display has 1832 x 1920. A
# world found too slow is drawn a step coarser from the next veil on.
const SHARPNESS := [1.2, 1.05, 0.9]
# Places where there is more to draw than elsewhere in their world: a step coarser still.
const DEAREST := {"pad": [0, 1, 4, 5, 6, 8], "tranquility": [1, 2, 3, 4, 5, 7, 8, 9], "orbit": [3]}

var worn := false
var _device: OpenXRInterface
# How many steps coarser each world is drawn: from the start those with a landscape, fine models, a
# planet that fills the view or - the observatory - many layers of glass.
var _coarser: Dictionary[String, int] = {"tranquility": 1, "pad": 1, "hangar": 1, "route": 1, "sizes": 1, "orbit": 1, "observatory": 1}


# False: there is none.
func start() -> bool:
	_device = XRServer.find_interface("OpenXR") as OpenXRInterface
	if not _device or not _device.is_initialized():
		_device = null
		return false
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	draw_at(SHARPNESS[0])
	get_viewport().msaa_3d = Viewport.MSAA_4X
	# Coarser toward the edges of the view, where the lenses blur anyway.
	get_viewport().vrs_mode = Viewport.VRS_XR
	get_viewport().use_xr = true
	_device.session_begun.connect(_begin)
	_device.session_focussed.connect(_be_worn)
	_device.pose_recentered.connect(recentered.emit)
	return true


func _begin() -> void:
	print("TBG rates ", _device.get_available_display_refresh_rates(), " size ", _device.get_render_target_size())
	_device.display_refresh_rate = RATE
	Engine.physics_ticks_per_second = int(RATE)


func _be_worn() -> void:
	worn = true
	# A moment for the head's place to be known.
	await get_tree().create_timer(0.5).timeout
	put_on.emit()


func draw_at(size: float) -> void:
	if _device and _device.render_target_size_multiplier != size:
		_device.render_target_size_multiplier = size


func draw_coarser(world: String) -> void:
	_coarser[world] = mini(_coarser.get(world, 0) + 1, SHARPNESS.size() - 1)


# As the dearest of these places needs it: another size in the middle of a film would be seen.
func draw_as_fits(world: String, places: Array) -> void:
	var dear := places.any(func(place: int) -> bool: return place in DEAREST.get(world, []))
	var steps: int = _coarser.get(world, 0) + (1 if dear else 0)
	draw_at(SHARPNESS[mini(steps, SHARPNESS.size() - 1)])
