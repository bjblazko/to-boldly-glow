class_name Licenses
# The works this app is made with and their licenses, page by page on the panel.

const A_PAGE := 5


static func show_page(desk: Desk, close: Callable, page := 0) -> void:
	desk.close_menu()
	desk.show_photo(null)
	var list: Array = JSON.parse_string(FileAccess.get_file_as_string("res://assets/credits.json"))
	var pages := ceili(list.size() / float(A_PAGE))
	var lines: Array[String] = []
	for one: Dictionary in list.slice(page * A_PAGE, (page + 1) * A_PAGE):
		lines.append("%s – %s\n%s" % [one.name, one.license, one.home])
	var turn := [
		{"label": Words.say("back"), "do": show_page.bind(desk, close, posmod(page - 1, pages))},
		{"label": Words.say("next"), "do": show_page.bind(desk, close, (page + 1) % pages)},
	]
	var said := {"title": "%s  %d / %d" % [Words.say("licenses"), page + 1, pages], "text": "\n\n".join(lines)}
	desk.show_text(said, [turn, [{"label": Words.say("close"), "do": close}]])
