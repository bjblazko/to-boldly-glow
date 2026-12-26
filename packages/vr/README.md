# To Boldly Glow VR (test scene)

Tranquility Base at the moment of Aldrin's salute, to stand in and walk about, as a native app for
the Pico Neo 3 (Link): Godot 4.8, OpenXR, Vulkan. An experiment; not part of the web app's releases.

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
- `scripts/shots.sh` takes pictures of every place on this computer (`out/shots/sheet.jpg`).
- `scripts/install.sh` builds the APK, puts it on the connected headset and starts it.

The app writes how fast it runs to `user://speed.log`, anew at each start.

## Learned on the Neo 3

- Its OpenXR runtime crashes when asked about eye-tracked foveation: off in `project.godot`.
- Godot's default action map lacks its controllers: added in `openxr_action_map.tres`.
- MSAA alone makes struts against the Sun sparkle more, not less: see `shaders/craft.gdshader`.

## Before giving the APK to anyone

The license texts (GPL, NASSP, Godot and its third parties, the plugin, the OpenXR loader) and the
credits must be in the app; they are not yet.
