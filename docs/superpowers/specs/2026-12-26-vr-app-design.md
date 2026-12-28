# To Boldly Glow VR - the whole app on the headset

The owner's brief (2026-12-26): plan the complete port, build the VR version as far as it goes without
asking back, 3D menus welcome; a plain Android (tablet) version too if it costs little. What follows are
the assumptions made.

## Idea
Not the web app's screens in a headset, but places to be in. One starts in an **observatory above
Earth**: a glass deck, today's solar system turning as a hologram, the menu before one. The menu has
three ways, as the web app's start page: **tours** (sit back, one is flown and told), **lessons** (one
subject, chapter by chapter, models to walk round) and **explore** (choose a place, no guide). Panels
hang low and to the side and can be moved by their handle.

## Worlds
| Id | Where one is | From the web app |
|---|---|---|
| `observatory` | the deck above Earth, today's solar system as a hologram, time-lapse | explore mode, VSOP87 |
| `planets` | in front of the Sun and each planet; its moons, each a place of its own with the planet in its sky at the true angle; flying by stick, through Saturn's rings | grand tour, its narration |
| `comets` | before each of the seven great comets as it was nearest the Sun: nucleus, coma, two tails | the web app's comets |
| `sizes` | planets at one scale to walk along (Earth 0.5 m) or, in the lesson, to be taken along; they change places from order to order; the Sun a wall behind | lesson planet sizes |
| `pad` | pad 39A: on the hardstand, on the launcher's deck, by the White Room; the launch | launcher lesson, tour "launch" |
| `orbit` | lunar orbit: outside Columbia, on her couch, in the cabin as scanned today | Columbia lesson, tour |
| `tranquility` | the moonwalk; in Eagle's cockpit; jumping and throwing stones in lunar gravity; the liftoff | Eagle lesson, tour |
| `voyager` | beside the probe at full size, its record in reach; its flybys | Voyager lessons and tours |
| `route` | the probes' ways through the hologram, out through the heliosphere | Voyager lessons and tours |
| `flightpath` | Earth, Moon and Apollo 11's figure of eight between them | Apollo 11 lesson and tour |
| `hangar` | models to walk round, cut open and taken apart | vehicle lessons |
| `lab` | seasons, the Moon's phases, a solar eclipse - as models and from the ground | those lessons |

**Apollo 11** is shown in *takes*: stretches of the mission's own clock (`src/takes.ts`), the first quiet
under the narrator, the others in real time with the radio of those seconds. The **film** is a cut of the
same takes without narrator and panels, all of it in real time. A take can be seen from `inside`: the
landing begins in Eagle's cockpit, Earth before her windows, the DSKY calling its 1202, and ends on the ground. The
liftoff from the Moon is seen from outside, then from the Commander's window: the cockpit stays, the
ground falls away under it (nothing in a cabin moves one, so nobody gets sick).

Later: flying to the dwarf planets (pointed at in the hologram they tell about themselves); the lessons'
close-ups.

## Rules
- Comfort: turning in steps, darkened edges while flying, a black veil when one is moved, the horizon
  level. 72 pictures a second is a requirement: big models are simplified by the exporter.
- One source: models, pictures, texts and clips come out of `packages/app/public` and its message
  catalogue by `npm run export-scene`; nothing is kept twice in git. German and English.
- Nothing leaves the headset: no permissions, no network.
- No noise from pixel to pixel, no more than three numbers from vertex to fragment (README, "Learned on
  the Neo 3").
- Worlds share one contract (`world.gd`); the player, pointer, menu and panel know no world by name.
- **Tablet**: the same project and the same worlds without OpenXR (`flat.gd`: drag to look, a stick
  under the left thumb, tap instead of trigger), a second export preset.

## Before anyone else gets the APK
A legal check; the licenses are shown in the app (menu, "Licenses"), the texts packed with it.
