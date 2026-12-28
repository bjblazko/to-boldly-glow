#!/bin/sh
# Builds the APK, puts it on the connected headset, starts it and shows its log for a while
# (install.sh [seconds]; NO_BUILD=1: the APK as it was built last; ONLY_BUILD=1: no headset needed).
cd "$(dirname "$0")/.." || exit 1
GODOT="${GODOT:-$HOME/Development/godot-tools/Godot.app/Contents/MacOS/Godot}"
APK=out/to-boldly-glow-vr.apk
APP=de.huepattl.toboldlyglow.vr
mkdir -p out
[ -n "$NO_BUILD" ] || rm -f "$APK"
[ -n "$NO_BUILD" ] || "$GODOT" --headless --path godot --export-debug Pico "../$APK" > out/export.log 2>&1
[ -f "$APK" ] || { tail -30 out/export.log; exit 1; }
[ -z "$ONLY_BUILD" ] || { ls -l "$APK"; exit 0; }
# Godot stops the adb server when it is done: the headset takes a moment to be found again.
adb start-server 2> /dev/null
for _ in 1 2 3 4 5 6 7 8 9 10; do [ "$(adb get-state 2> /dev/null)" = device ] && break; sleep 1; done
adb install -r "$APK" || exit 1
adb logcat -c
adb shell input keyevent KEYCODE_WAKEUP
adb shell am start -W -n "$APP/com.godot.game.GodotAppLauncher" | grep Status
sleep "${1:-20}"
echo "pid $(adb shell pidof $APP)"
adb logcat -d | grep -E " (godot|DEBUG|libc) *:" | cut -c32-240 | head -60
