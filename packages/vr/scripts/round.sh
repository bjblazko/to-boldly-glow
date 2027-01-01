#!/bin/sh
# Has the app on the headset visit every place by itself; what it logs goes to
# out/round.txt (round.sh [world,world...] [tries, 3 s each]).
cd "$(dirname "$0")/.." || exit 1
APP=de.huepattl.toboldlyglow.vr
adb shell am force-stop $APP
adb shell run-as $APP sh -c "'echo $1 > files/round'"
adb logcat -c
adb shell input keyevent KEYCODE_WAKEUP
adb shell am start -W -n $APP/com.godot.game.GodotAppLauncher | grep Status
for _ in $(seq 1 "${2:-30}"); do
  sleep 3
  adb shell input keyevent KEYCODE_WAKEUP
  adb logcat -d -v time > out/round.txt
  grep -qE "TBG round done|Fatal signal" out/round.txt && break
done
grep -E "godot *\(|Fatal signal" out/round.txt | grep -E "TBG|SCRIPT|SHADER|Fatal signal|ERROR" | grep -vE "p_view|hand_tracking" | cut -c1-190
adb shell dumpsys meminfo $APP | grep -m1 "TOTAL"
