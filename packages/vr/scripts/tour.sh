#!/bin/sh
# Has the app on the headset visit places by itself (as round.sh) and takes the headset's own picture
# at each: tour.sh <world|guide|coarse,…> [seconds]. Pictures: out/tour/, all of them: sheet.jpg.
cd "$(dirname "$0")/.." || exit 1
exec < /dev/null
APP=de.huepattl.toboldlyglow.vr
rm -rf out/tour && mkdir -p out/tour
adb shell am force-stop $APP
adb shell run-as $APP sh -c "'echo $1 > files/round'"
adb logcat -c
adb shell input keyevent KEYCODE_WAKEUP
adb shell am start -n $APP/com.godot.game.GodotAppLauncher > /dev/null
# Lying there unworn it goes to sleep every ten seconds: woken again and again.
while true; do adb shell input keyevent KEYCODE_WAKEUP; sleep 0.5; done &
WAKER=$!
trap 'kill $WAKER 2> /dev/null' EXIT INT TERM
END=$(($(date +%s) + ${2:-90}))
SEEN=0
while [ "$(date +%s)" -lt $END ]; do
  adb logcat -d > out/round.txt
  LOOKS=$(grep -c "TBG look" out/round.txt)
  if [ "$LOOKS" -gt $SEEN ]; then
    SEEN=$LOOKS
    NAME=$(grep "TBG look" out/round.txt | tail -1 | sed 's/.*TBG look //' | tr ' ' '-' | tr -d '\r')
    adb exec-out screencap -p > "out/tour/$(printf %03d "$SEEN")-$NAME.png"
  fi
  grep -qE "TBG round done|Fatal signal" out/round.txt && break
  sleep 0.6
done
grep -E "TBG|SCRIPT|SHADER|Fatal signal|ERROR" out/round.txt | grep -vE "p_view|hand_tracking|rates|controller|TBG look" | sed 's/.*godot *: //' | cut -c1-200
node scripts/deviceSheet.mjs
