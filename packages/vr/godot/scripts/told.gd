class_name Told
# What there is to read and hear at a place, or at a station of a tour or a lesson.


# The clips of a place's text, those named in `before` first.
static func of_place(text: Dictionary, before := []) -> Array[AudioStream]:
	return _found(before.map(Words.clip) + [Words.clip(text.clip) if text.clip != "" else null])


static func of_station(station: Dictionary) -> Array[AudioStream]:
	return _found(station.clips.map(Words.clip) + [Words.recording(station.original) if station.get("original") else null])


static func words(station: Dictionary, guide: Guide) -> Dictionary:
	var about := guide.about
	var note: String = about.note if about.kind == "lesson" and guide.step == 0 else ""
	return {"over": "%s  ·  %d / %d" % [about.title, guide.step + 1, guide.count()], "title": station.title, "text": station.text, "facts": station.get("facts"), "note": note}


static func _found(list: Array) -> Array[AudioStream]:
	var clips: Array[AudioStream] = []
	for one: AudioStream in list:
		if one:
			clips.append(one)
	return clips
