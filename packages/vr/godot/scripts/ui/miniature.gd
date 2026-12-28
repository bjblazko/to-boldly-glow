class_name Miniature
# Small models standing for what one can choose in the menu.

const SUN := Vector3(0.45, 0.55, 0.7)
# A craft's file, how long it is and where its middle lies (m), and how large it is shown.
const CRAFT := {
	"tranquility": ["small-eagle", 10.0, Vector3(0, 3.4, 0), 1.0],
	"pad": ["small-saturn", 112.0, Vector3(0, 55.0, 0), 1.15],
	"orbit": ["small-columbia", 12.0, Vector3(0, 5.6, 0), 1.0],
	"voyager": ["small-voyager", 13.0, Vector3(0, 2.6, 2.0), 1.1],
}
# A body, and its radius to the model's size.
const BODIES := {"planets": ["jupiter", 0.4], "observatory": ["sun", 0.3], "sizes": ["earth", 0.38]}
# The tours and the ways to choose from show what one of these shows, or a body.
const SAME := {"voyager1": "voyager", "apollo11Tour": "pad", "apollo11Film": "tranquility", "lessons": "tranquility"}
const ALSO := {"grand": ["saturn", 0.24], "tours": ["saturn", 0.24], "voyager2": ["neptune", 0.38], "explore": ["earth", 0.4]}


# `size`: how big it is across (m).
static func of(id: String, size: float) -> Node3D:
	var what: String = SAME.get(id, id)
	if CRAFT.has(what):
		return _craft(CRAFT[what], size)
	if what == "comets":
		var nucleus := CometVisit.lump()
		nucleus.scale = Vector3.ONE * size * 0.62 / CometVisit.NUCLEUS
		return nucleus
	var body: Array = ALSO.get(what, BODIES.get(what, ["moon", 0.36]))
	return Bodies.make(body[0], size * body[1], SUN.normalized())


static func _craft(about: Array, size: float) -> Node3D:
	var made: Node3D = load("res://assets/%s.glb" % about[0]).instantiate()
	Materials.dress(made)
	World.without_shadow(made)
	var scale_to: float = size * about[3] / about[1]
	made.scale = Vector3.ONE * scale_to
	made.position = -about[2] * scale_to
	return made
