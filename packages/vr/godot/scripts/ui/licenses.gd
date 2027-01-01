class_name Licenses
# The works this app is made with and their licenses, page by page on the panel; from there the
# licenses' own texts.

const A_PAGE := 5


static func show_page(desk: Desk, close: Callable, page := 0) -> void:
	desk.close_menu()
	desk.show_photo(null)
	var list := LicenseTexts.credits()
	var pages := ceili(list.size() / float(A_PAGE))
	var lines: Array[String] = []
	for one: Dictionary in list.slice(page * A_PAGE, (page + 1) * A_PAGE):
		lines.append("%s – %s\n%s" % [one.name, one.license, one.home])
	var said := {"title": "%s  %d / %d" % [Words.say("licenses"), page + 1, pages], "text": "\n\n".join(lines)}
	desk.show_text(said, [
		_turning("back", "next", func(to: int) -> void: show_page(desk, close, posmod(to, pages)), page),
		[{"label": Words.say("license_texts"), "do": show_text.bind(desk, close)}, {"label": Words.say("close"), "do": close}],
	])


static func show_text(desk: Desk, close: Callable, which := 0, page := 0) -> void:
	var texts := LicenseTexts.all()
	var pages: Array[String] = texts[which].pages
	var said := {"over": "%s  %d / %d" % [Words.say("license_texts"), which + 1, texts.size()], "title": texts[which].title, "text": "", "note": pages[page]}
	if pages.size() > 1:
		said.over += "   ·   %d / %d" % [page + 1, pages.size()]
	desk.show_text(said, [
		_turning("back", "next", func(to: int) -> void: show_text(desk, close, which, posmod(to, pages.size())), page),
		_turning("text_before", "text_after", func(to: int) -> void: show_text(desk, close, posmod(to, texts.size())), which),
		[{"label": Words.say("list"), "do": show_page.bind(desk, close)}, {"label": Words.say("close"), "do": close}],
	])


# Two keys, one back and one on from `at`.
static func _turning(back: String, on: String, turn: Callable, at: int) -> Array:
	return [{"label": Words.say(back), "do": turn.bind(at - 1)}, {"label": Words.say(on), "do": turn.bind(at + 1)}]
