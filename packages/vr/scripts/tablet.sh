#!/bin/sh
# Builds the flat version for tablets: out/to-boldly-glow-tablet.apk.
cd "$(dirname "$0")/.." || exit 1
GODOT="${GODOT:-$HOME/Development/godot-tools/Godot.app/Contents/MacOS/Godot}"
APK=out/to-boldly-glow-tablet.apk
mkdir -p out
rm -f "$APK"
"$GODOT" --headless --path godot --export-debug Tablet "../$APK" > out/export-tablet.log 2>&1
[ -f "$APK" ] || { tail -30 out/export-tablet.log; exit 1; }
ls -l "$APK"
