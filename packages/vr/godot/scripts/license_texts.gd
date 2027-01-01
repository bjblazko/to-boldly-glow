class_name LicenseTexts
# The license texts that come along with the app: those packed with it, and what the engine says of
# itself and the works within it. Each { title, pages }.

const LINES := 24
# So many letters fit on a line of the panel.
const LETTERS := 82

static var _all: Array[Dictionary] = []


static func credits() -> Array:
	return JSON.parse_string(FileAccess.get_file_as_string("res://assets/credits.json"))


static func all() -> Array[Dictionary]:
	if _all.is_empty():
		var seen: Array[String] = []
		for one: Dictionary in credits():
			if one.text == "engine":
				_add_engine()
			elif one.text != "" and one.text not in seen:
				seen.append(one.text)
				_add(one.name, FileAccess.get_file_as_string("res://assets/" + one.text))
	return _all


static func _add(title: String, text: String) -> void:
	_all.append({"title": title, "pages": _pages(text)})


static func _add_engine() -> void:
	_add("Godot Engine", Engine.get_license_text())
	_add("Godot Engine: third parties", "\n\n".join(Engine.get_copyright_info().map(_work)))
	var licenses := Engine.get_license_info()
	for id: String in licenses:
		_add("Godot Engine: " + id, licenses[id])


static func _work(work: Dictionary) -> String:
	var lines: Array[String] = [work.name]
	for part: Dictionary in work.parts:
		for holder: String in part.copyright:
			lines.append("© " + holder)
		lines.append(part.license)
	return "\n".join(lines)


static func _pages(text: String) -> Array[String]:
	var pages: Array[String] = []
	var page: Array[String] = []
	var used := 0
	for line in _flowing(text):
		var high := ceili(maxf(line.length(), 1.0) / LETTERS)
		if used + high > LINES and used > 0:
			pages.append("\n".join(page))
			page = []
			used = 0
		page.append(line)
		used += high
	pages.append("\n".join(page))
	return pages


# Lines broken anew where they are too long for the panel, between words.
static func _flowing(text: String) -> Array[String]:
	var lines: Array[String] = []
	for line in text.replace("\r", "").split("\n"):
		line = line.strip_edges()
		while line.length() > LETTERS:
			var cut := line.rfind(" ", LETTERS)
			if cut <= 0:
				break
			lines.append(line.left(cut))
			line = line.substr(cut + 1)
		if line != "" or not lines.is_empty() and lines[-1] != "":
			lines.append(line)
	return lines
