#!/bin/sh
# Pictures of the places, tours and lessons, on this computer: out/shots/sheet.jpg
# (shots.sh [world,guide...]). Several at a time: shots.sh a b c, each its own out/shots-<n>.
cd "$(dirname "$0")/.." || exit 1
GODOT="${GODOT:-$HOME/Development/godot-tools/Godot.app/Contents/MacOS/Godot}"
one() {
	timeout 170 "$GODOT" --path godot --xr-mode off -- --shots="$PWD/$1" --only="$2" > "$1.log" 2>&1
	grep -E "SCRIPT ERROR|ERROR: res|Parse|at: .*res:|\[[0-9]\]" "$1.log" | head -20
	node scripts/sheet.mjs "$1/"
}
rm -rf out/shots out/shots-?; mkdir -p out/shots out/shots-1 out/shots-2 out/shots-3 out/shots-4
"$GODOT" --headless --path godot --import 2>&1 | grep -E "SCRIPT ERROR|res://.*gd:" | sort -u | head -20 | tee out/parse.log
# With a script that cannot be read nothing would be seen.
[ -s out/parse.log ] && exit 1
if [ $# -lt 2 ]; then
	one out/shots "$1"
	exit
fi
n=0
for list in "$@"; do
	n=$((n + 1))
	one "out/shots-$n" "$list" &
done
wait
