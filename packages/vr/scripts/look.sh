#!/bin/sh
# What the headset shows right now, both eyes: out/device.jpg.
cd "$(dirname "$0")/.." || exit 1
adb shell input keyevent KEYCODE_WAKEUP
sleep "${1:-2}"
adb exec-out screencap -p > out/device.png
sips -s format jpeg -Z 2200 out/device.png --out out/device.jpg > /dev/null && ls -l out/device.png
