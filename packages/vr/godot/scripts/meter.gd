class_name Meter
extends Node
# How fast the app runs: a line every five seconds, in the log and in user://speed.log.

# Three slow stretches in a row in the same world, not counting those with a jolt (something loading,
# the headset put on).
signal too_slow

const SLOW := 65.0
const JOLT := 0.06

var world := ""
var place := 0
var _since := 0.0
var _frames := 0
var _slowest := 0.0
var _slow_times := 0
var _slow_in := ""
var _file := FileAccess.open("user://speed.log", FileAccess.WRITE)


func _ready() -> void:
	RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true)


func _process(delta: float) -> void:
	_since += delta
	_frames += 1
	_slowest = maxf(_slowest, delta)
	if _since < 5.0:
		return
	var gpu := RenderingServer.viewport_get_measured_render_time_gpu(get_viewport().get_viewport_rid())
	var draws := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
	var triangles := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
	var line := "TBG %s %d fps %.1f slowest %.1f ms gpu %.1f ms draws %d triangles %d video %d MB nodes %d alone %d" % [world, place, _frames / _since, _slowest * 1000.0, gpu, draws, triangles, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED) / 1048576, Performance.get_monitor(Performance.OBJECT_NODE_COUNT), Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)]
	print(line)
	_file.store_line(line)
	_file.flush()
	_judge(_frames / _since)
	_since = 0.0
	_frames = 0
	_slowest = 0.0


func _judge(fps: float) -> void:
	if _slowest > JOLT:
		return
	if fps > SLOW or _slow_in != world:
		_slow_times = 0
	_slow_in = world
	if fps <= SLOW:
		_slow_times += 1
	if _slow_times == 3:
		_slow_times = 0
		too_slow.emit()
