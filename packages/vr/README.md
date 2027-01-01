# To Boldly Glow VR

The web app's tours, lessons and Apollo 11 film, told by its two narrators, and the worlds they lead
through - an observatory above Earth, the planets and their moons, the great comets, the planets' sizes
side by side, pad 39A with the launch, lunar orbit, Tranquility Base, Voyager and her way - as a native
app for the Pico Neo 3 (Link): Godot 4.8, OpenXR, Vulkan. The same project also makes a flat version for tablets. An
experiment, released separately from the web app (tags `vr-v…`). The plan: `docs/superpowers/specs/2026-12-26-vr-app-design.md`.

## Controls

| Headset | Tablet, computer | |
|---|---|---|
| point, trigger | tap, click | choose |
| point at the bar over a panel, hold the trigger | - | move the panel (the settings put all back) |
| left stick | ring at the lower left, arrow keys | walk, fly |
| right stick | drag | turn; up and down: rise and sink |
| B / Y | "Menu" | menu |
| X | "Next" on the panel | next place |
| A | "Tell me" on the panel | narration (on the Moon: jump) |

## Building

Needs, once (versions as built with):

- [Godot 4.8](https://github.com/godotengine/godot/releases/tag/4.8-stable) and its Android export
  templates. The scripts look for `~/Development/godot-tools/Godot.app`; else set `GODOT`.
- The [OpenXR vendors plugin 5.2.1](https://github.com/GodotVR/godot_openxr_vendors/releases/tag/5.2.1-stable):
  its `addons` folder in `godot/`.
- JDK 17 and the Android SDK (with `cmdline-tools`), their paths in Godot's editor settings.
- `android_source.zip` of the export templates unpacked in `godot/android/build`, and
  `godot/android/.build_version` saying `4.8.stable`.

Then:

- `npm run export-scene` writes `godot/assets` (not in git) out of the web app's own data.
- `scripts/shots.sh [world,world...]` takes pictures of every place on this computer (`out/shots/sheet.jpg`).
- `scripts/install.sh` builds the APK, puts it on the connected headset and starts it.
- `scripts/round.sh` has the installed app visit every place by itself and shows what it logged;
  frame rates count only while the headset is worn.
- `scripts/release.sh` builds the APK to give away, as a release and signed with the owner's key.
- `scripts/tablet.sh` builds the flat version, `out/to-boldly-glow-tablet.apk`.

The app writes how fast it runs to `user://speed.log`, anew at each start.

## Learned on the Neo 3

- Its OpenXR runtime crashes when asked about eye-tracked foveation: off in `project.godot`.
- Godot's default action map lacks its controllers: added in `openxr_action_map.tres`.
- **Of what a shader hands on from vertex to fragment itself, only three numbers arrive; the rest is 0**
  (varyings, `UV`, `UV2` and `COLOR` together; `VERTEX` and `NORMAL` are not touched). Stars, the
  launch's smoke and the streaks between the planets were invisible for it, the Moon's ground and the
  cabins lit wrongly - and the Mac shows nothing of it. So: one varying at most, the rest worked out in
  the fragment from `VERTEX` and `NORMAL`. `test/shaders.test.ts` keeps watch.
- **No noise from pixel to pixel.** The headset draws the edges of the view coarser; there, Godot's soft
  shadows (random at every pixel) turned into a pattern of flickering squares, and with
  `foveation_dynamic` it came and went as the headset got warm. So: the same step all the time (17 ms
  without it, 12 ms with it), hard shadows, no `FRAGCOORD` in our shaders. The same test keeps watch.
- Exchanging a shader's code while the app runs loses the graphics device.
- Hard shadows need a fine map near one's feet: split in two (`skies.gd`) it costs 0.5 ms at most, a larger
  map did not help as much.
- A planet that fills the view costs most: worst when looking straight down from low orbit. Measure there, too.
  Up close its maps show as squares; `planet.gdshaderinc` smooths and frays them.
- The headset may take the floor for higher than one's eyes: `player.gd` lifts whoever would stand in it.
- `Label3D` stays empty: writing goes through `scripts/ui/writing.gd`.
- A new shader or effect counts as done once it has been seen in the headset's own picture
  (`scripts/tour.sh <world|guide|guide:station,...> [seconds]`, `out/tour/sheet.jpg`).
- MSAA alone makes struts against the Sun sparkle more, not less: see `shaders/craft.gdshader`.

## Before giving the APK to anyone

A legal check first. Settings, "Licenses" lists the projects and shows every license text: the web app's,
those in `licenses/` (the plugin, the OpenXR loader and what is in it, the Android libraries) and, out of the
engine itself, Godot's with its third parties. After an update of Godot or the plugin compare `licenses/` and
`src/exportCredits.ts` with what is in the APK (`lib/`, `META-INF/`). The GPL also asks for the source of
the very version given away: a tag, and a link to it beside the download.
