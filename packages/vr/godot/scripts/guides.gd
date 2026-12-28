class_name Guides
# The guided tours and the lessons, station by station (guides-<language>.json, ../src/exportGuides.ts).

static var _lists: Dictionary[String, Array] = {}


static func all() -> Array:
	if not _lists.has(Words.language):
		_lists[Words.language] = JSON.parse_string(FileAccess.get_file_as_string("res://assets/guides-%s.json" % Words.language))
	return _lists[Words.language]


static func of_kind(kind: String) -> Array:
	return all().filter(func(one: Dictionary) -> bool: return one.kind == kind)


static func find(id: String) -> Dictionary:
	for one: Dictionary in all():
		if one.id == id:
			return one
	return {}
