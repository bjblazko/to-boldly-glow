class_name Words
# The app's own words and settings, in German and English; the texts about the places come from the
# web app (texts.json).

const SAID := {
	"de": {
		"tranquility": "Meer der Ruhe", "tranquility_note": "Auf dem Mond, 20. Juli 1969",
		"pad": "Startrampe 39A", "pad_note": "110 Meter Saturn V – und ihr Start",
		"orbit": "Mondorbit", "orbit_note": "An Bord von Columbia",
		"voyager": "Voyager", "voyager_note": "Neben der Sonde, in voller Größe",
		"planets": "Zu den Planeten", "planets_note": "Von der Sonne bis Neptun, mit ihren Monden",
		"sizes": "Größenvergleich", "sizes_note": "Alle Planeten in einem Maßstab",
		"comets": "Zu den Kometen", "comets_note": "Halley, Hale-Bopp und fünf andere",
		"observatory": "Das Sonnensystem heute", "observatory_note": "Alle Planeten, wo sie gerade stehen",
		"next": "Weiter", "back": "Zurück", "quiet": "Ruhe", "tell": "Erzählen", "menu": "Menü", "close": "Schließen",
		"language": "English", "voice": "Stimme: %s", "music": "Musik: %s", "off": "aus",
		"true_sizes": "Maßstab: Realistisch", "compact_sizes": "Maßstab: Kompakt", "licenses": "Lizenzen", "license_texts": "Lizenztexte", "text_before": "Voriger Text", "text_after": "Nächster Text", "list": "Liste", "quit": "Beenden",
		"earlier": "Früher", "later": "Später", "now": "Heute", "launch": "Start!", "liftoff": "Eagle startet", "landing": "Eagle landet", "again": "Noch einmal",
		"radio": "Funk von 1969", "fly_there": "Hinfliegen",
		"help": "Strahl + Trigger: wählen\nLinker Stick: bewegen\nRechter Stick: drehen, hoch/runter\nB / Y: Menü\nX: nächster Ort\nA: Erzählung",
		"help_moon": "\nA: springen (Mond)\nGreifen: Stein nehmen, werfen",
		"welcome": "Willkommen an Bord",
		"welcome_text": "Du stehst in der Sternwarte. Vor dir kreist das Sonnensystem, so wie die Planeten heute wirklich stehen. Zeig mit dem Strahl auf einen Planeten und drück den Trigger, dann erfährst du mehr und kannst hinfliegen. Mit „Früher“ und „Später“ läuft die Zeit, bei jedem Druck schneller. Du fliegst frei: der linke Stick dorthin, wohin du schaust, der rechte hoch und runter.",
		"sun": "Die Sonne", "sun_text": "Ein Stern. In ihr stecken 99,8 Prozent der Masse des Sonnensystems; mehr als eine Million Erden hätten darin Platz. Ihr Licht braucht gut acht Minuten bis zu uns.",
		"liftoff_in": "Start in %d Sekunden", "film_held": "Pause - weiter mit A", "date": "Die Planeten am %s",
		"start": "Start", "start_note": "Was möchtest du tun?",
		"tours": "Touren", "tours_note": "Zurücklehnen: Du wirst geflogen, eine Stimme erzählt",
		"tours_text": "Eine Reise zum Zurücklehnen: Du wirst geflogen, eine Stimme erzählt, alles läuft von selbst.",
		"lessons": "Lektionen", "lessons_note": "Ein Thema verstehen, Kapitel für Kapitel",
		"lessons_text": "Ein Thema verstehen: Modelle zum Herumgehen, aufgeschnitten und erklärt, Kapitel für Kapitel.",
		"explore": "Selbst erkunden", "explore_note": "Ohne Führung: flieg, geh und schau, wohin du willst",
		"explore_text": "Ohne Führung: Du wählst einen Ort und fliegst oder gehst, wohin du willst.",
		"settings": "Einstellungen", "settings_note": "Stimme, Musik, Maßstab, Sprache",
		"sky": "Planeten, Erde und Mond", "missions": "Missionen und Raumfahrzeuge",
		"apollo11Tour_note": "Vom Start bis zur Landung im Pazifik, mit Funk und Fotos von 1969",
		"earth_beside": "Die Erde zum Vergleich",
		"put_back": "Tafeln zurücksetzen", "more": "Text zeigen", "less": "Text ausblenden",
		"stations": "Geführt · %d Stationen", "chapters": "%d Kapitel", "pause": "Pause", "go_on": "Weiterlaufen", "leave": "Tour verlassen",
		"model": "Modell 1 : %d", "sunlight": "Sonnenlicht", "from_earth": "So sieht man ihn von der Erde",
	},
	"en": {
		"tranquility": "Tranquility Base", "tranquility_note": "On the Moon, 20 July 1969",
		"pad": "Pad 39A", "pad_note": "110 metres of Saturn V – and its launch",
		"orbit": "Lunar orbit", "orbit_note": "On board Columbia",
		"voyager": "Voyager", "voyager_note": "Beside the probe, at full size",
		"planets": "To the planets", "planets_note": "From the Sun to Neptune, with their moons",
		"sizes": "Side by side", "sizes_note": "Every planet at one scale",
		"comets": "To the comets", "comets_note": "Halley, Hale-Bopp and five others",
		"observatory": "The solar system today", "observatory_note": "Every planet where it is right now",
		"next": "Next", "back": "Back", "quiet": "Quiet", "tell": "Tell me", "menu": "Menu", "close": "Close",
		"language": "Deutsch", "voice": "Voice: %s", "music": "Music: %s", "off": "off",
		"true_sizes": "Scale: Realistic", "compact_sizes": "Scale: Compact", "licenses": "Licenses", "license_texts": "License texts", "text_before": "Previous text", "text_after": "Next text", "list": "List", "quit": "Quit",
		"earlier": "◀ Earlier", "later": "Later ▶", "now": "Today", "launch": "Launch!", "liftoff": "Eagle lifts off", "landing": "Eagle lands", "again": "Once more",
		"radio": "Radio from 1969", "fly_there": "Fly there",
		"help": "Ray + trigger: choose\nLeft stick: move\nRight stick: turn, up/down\nB / Y: menu\nX: next place\nA: narration",
		"help_moon": "\nA: jump (Moon)\nGrip: pick up a stone, throw it",
		"welcome": "Welcome aboard",
		"welcome_text": "You are standing in the observatory. Before you the solar system turns, its planets where they really are today. Point the ray at a planet and pull the trigger to learn more and fly there. \"Earlier\" and \"Later\" let time run, faster with every press. You fly freely: the left stick takes you where you look, the right one up and down.",
		"sun": "The Sun", "sun_text": "A star. It holds 99.8 percent of the solar system's mass; more than a million Earths would fit inside. Its light takes a good eight minutes to reach us.",
		"liftoff_in": "Liftoff in %d seconds", "film_held": "Paused - go on with A", "date": "The planets on %s",
		"start": "Start", "start_note": "What would you like to do?",
		"tours": "Tours", "tours_note": "Sit back: you are flown, a voice tells the story",
		"tours_text": "A journey to sit back for: you are flown, a voice tells the story, all by itself.",
		"lessons": "Lessons", "lessons_note": "Understand one subject, chapter by chapter",
		"lessons_text": "Understand one subject: models to walk round, cut open and explained, chapter by chapter.",
		"explore": "Explore", "explore_note": "No guide: fly, walk and look wherever you like",
		"explore_text": "No guide: you choose a place and fly or walk wherever you like.",
		"settings": "Settings", "settings_note": "Voice, music, scale, language",
		"sky": "Planets, Earth and Moon", "missions": "Missions and spacecraft",
		"apollo11Tour_note": "From the launch to the Pacific, with radio and photos from 1969",
		"earth_beside": "Earth, to compare",
		"put_back": "Reset the panels", "more": "Show text", "less": "Hide text",
		"stations": "Guided · %d stations", "chapters": "%d chapters", "pause": "Pause", "go_on": "Carry on", "leave": "Leave the tour",
		"model": "Model 1 : %d", "sunlight": "Sunlight", "from_earth": "As seen from Earth",
	},
}
const FILE := "user://settings.cfg"

static var language := "de"
static var voice := true
# Who tells: the web app's two narrators.
const NARRATORS := ["lyra", "orion"]
static var narrator := "lyra"
# The track that plays (Music.TRACKS).
static var music := "off"
# The planets as large as they are to each other, or drawn together so that all are easily seen.
static var true_sizes := true
# Under the voice one sees only the title and the facts, unless one wants the words, too.
static var full_text := false
# Where the panes hang that have been moved: from the eyes, -z ahead (m), by their names (Desk).
static var moved: Dictionary = {}
static var _texts: Dictionary = {}
static var _names: Dictionary = {}
static var _labels: Dictionary = {}
static var _font: FontVariation
static var _bold: FontVariation


static func read_settings() -> void:
	language = "de" if OS.get_locale_language() == "de" else "en"
	var file := ConfigFile.new()
	if file.load(FILE) == OK:
		language = file.get_value("app", "language", language)
		voice = file.get_value("app", "voice", true)
		narrator = file.get_value("app", "narrator", "lyra")
		music = file.get_value("app", "music", "off")
		true_sizes = file.get_value("app", "true_sizes", true)
		full_text = file.get_value("app", "full_text", false)
		moved = file.get_value("app", "moved", {})
	_texts = JSON.parse_string(FileAccess.get_file_as_string("res://assets/texts.json"))
	_labels = JSON.parse_string(FileAccess.get_file_as_string("res://assets/labels.json"))
	_names = JSON.parse_string(FileAccess.get_file_as_string("res://assets/names.json"))


static func keep_settings() -> void:
	var file := ConfigFile.new()
	file.set_value("app", "language", language)
	file.set_value("app", "voice", voice)
	file.set_value("app", "narrator", narrator)
	file.set_value("app", "music", music)
	file.set_value("app", "true_sizes", true_sizes)
	file.set_value("app", "full_text", full_text)
	file.set_value("app", "moved", moved)
	file.save(FILE)


static func say(key: String) -> String:
	return SAID[language].get(key, key)


static func body(id: String) -> String:
	return _names[language].get(id, id)


# The names of a model's parts or a drawing's marks: labels("saturnV").sic.
static func labels(of: String) -> Variant:
	return _labels[language].get(of, {})


# Lyra, Orion, nobody, and so on.
static func next_voice() -> void:
	var at := NARRATORS.find(narrator) + 1 if voice else 0
	voice = at < NARRATORS.size()
	narrator = NARRATORS[at % NARRATORS.size()]


# What is written and told at a place: { title, text, clip }. The app's own two are not in the file.
static func text(key: String) -> Dictionary:
	if key == "welcome":
		return {"title": say("welcome"), "text": say("welcome_text"), "clip": ""}
	if key == "planet-sun":
		return {"title": say("sun"), "text": say("sun_text"), "clip": "tours/grand/sun-orbit"}
	return _texts[language].get(key, {"title": say(key), "text": "", "clip": ""})


static func clip(name: String) -> AudioStream:
	return recording("%s/%s/%s" % [narrator, language, name.replace("/", "-")])


static func recording(name: String) -> AudioStream:
	var path := "res://assets/audio/%s.mp3" % name
	return load(path) if ResourceLoader.exists(path) else null


static func font(bold := false) -> Font:
	if not _font:
		var latin: FontFile = load("res://assets/fonts/inter.woff2")
		var more: FontFile = load("res://assets/fonts/inter-more.woff2")
		_font = FontVariation.new()
		_font.base_font = latin
		_font.fallbacks = [more, ThemeDB.fallback_font]
		_bold = _font.duplicate()
		_font.variation_opentype = {"wght": 430}
		_bold.variation_opentype = {"wght": 640}
	return _bold if bold else _font
