class_name Guides
# The guided tours and the lessons, station by station (guides-<language>.json, ../src/exportGuides.ts).

static var _lists: Dictionary[String, Array] = {}
static var _menus: Dictionary[String, Dictionary] = {}


static func all() -> Array:
	if not _lists.has(Words.language):
		_lists[Words.language] = JSON.parse_string(FileAccess.get_file_as_string("res://assets/guides-%s.json" % Words.language))
	return _lists[Words.language]


# The start screen's words and the menu's subjects with their ways, the web app's own.
static func menu() -> Dictionary:
	if not _menus.has(Words.language):
		_menus[Words.language] = JSON.parse_string(FileAccess.get_file_as_string("res://assets/menu-%s.json" % Words.language))
	return _menus[Words.language]


static func find(id: String) -> Dictionary:
	for one: Dictionary in all():
		if one.id == id:
			return one
	return {}
