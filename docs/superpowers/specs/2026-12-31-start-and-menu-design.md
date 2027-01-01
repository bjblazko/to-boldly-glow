# Start screen and menu, web and headset

Chosen by Timo on 2026-12-31 from clickable proposals (`docs/design/start-proposals/`): start screen 1
("a calm opening") and menu A ("by subject").

**Why.** The app should open with something beautiful and make one want the grand tour at once. And
Apollo 11 is offered three times (tour, film, lesson): one must see before choosing how they differ.

**Start screen.** The logo and the name; the solar system seen obliquely from above, with orbit
lines and names, its planets visibly moving; one sentence; a large button into the grand tour, with
what to expect (sound, 8 minutes, leave any time); below it, smaller: Apollo 11, exploring, everything.
It opens every time, except for links into a lesson or tour and with `?tour=off`.

**Menu.** Four subjects, each with a 3D model and the ways to experience it: guided tour (gold), film
(pink), lesson (cyan), each with a sentence and how long it takes. The spacecraft's own lessons hang
below Apollo 11 as models. The three former layouts of the start page and their switch are gone; the
search in the bar finds lessons.

**Time and scale.** Only the start screen runs time faster and draws the planets too large. Everything
else is in real time and, wherever something can be seen that way, at true scale: exploring starts near
Earth (true scale seen from afar is empty), the grand tour flies at true scale in real time. The compact
scale stays under View, `?scale=compact` opens with it.

**One source for both apps.** The subjects, ways and texts are the web app's (`src/library/themes.ts`,
messages); the exporter writes them for the headset (`themes-<language>.json`). The headset renders the
models live, the web app shows pictures rendered from the same models.

**Approaches.** The start screen as a scene of its own, like a lesson (chosen: exploring keeps its clock,
scale and camera), or as a mode of exploring (would have to put all of that back). The web menu's models
live in WebGPU (a second scene behind every card) or as pictures of them (chosen: 100 KB, no GPU time).

**Not included.** No sound before a click (browsers forbid it), nothing flies off by itself.
