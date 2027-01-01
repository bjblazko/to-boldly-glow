class_name MoonMarks
# The names in the Moon's lessons, as the web app writes them (phases/phasesOverlay.ts,
# eclipse/shadowOverlay.ts).

const NAMES := ["newMoon", "waxingCrescent", "firstQuarter", "waxingGibbous", "fullMoon", "waningGibbous", "lastQuarter", "waningCrescent"]
const UMBRA := Color(1.0, 0.55, 0.45)
const PENUMBRA := Color(0.55, 0.75, 1.0)
# So near (degrees) to one of the four main phases it is called by its name.
const NEAR := 8.0


static func line(key: String, at: Vector3, tall := 0.045, color := Color(0.85, 0.93, 1.0)) -> Writing:
	var made := Pane.label(Words.labels("sky").get(key, ""), tall * 1.4, true)
	made.turned = Writing.Turned.WHOLLY
	made.modulate = color
	made.position = at
	return made


# What the Moon is called at an age (degrees past new moon), and how much of it is lit.
static func told(age: float) -> String:
	var at := fposmod(age, 360.0)
	var quarter := roundi(at / 90.0)
	var index := (quarter % 4) * 2 if absf(at - quarter * 90.0) < NEAR else int(at / 90.0) * 2 + 1
	var lit := roundi((1.0 - cos(deg_to_rad(at))) * 50.0)
	var words: Dictionary = Words.labels("sky")
	return "%s\n%s" % [words[NAMES[index]], words.lit.replace("{}", str(lit))]
