#!/bin/sh
# Builds the APK to give away: release build, signed with the owner's own key
# (out/to-boldly-glow-vr-<version>.apk). The key lies outside the repo, its password in the Mac's keychain.
cd "$(dirname "$0")/.." || exit 1
GODOT="${GODOT:-$HOME/Development/godot-tools/Godot.app/Contents/MacOS/Godot}"
VERSION=$(node -p "require('./package.json').version")
APK=out/to-boldly-glow-vr-$VERSION.apk
GODOT_ANDROID_KEYSTORE_RELEASE_PATH="${KEYSTORE:-$HOME/Library/Application Support/huepattl-signing/android-release.keystore}"
GODOT_ANDROID_KEYSTORE_RELEASE_USER="${KEY_ALIAS:-huepattl}"
GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD="${KEY_PASSWORD:-$(security find-generic-password -s huepattl-android-release-keystore -w)}"
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH GODOT_ANDROID_KEYSTORE_RELEASE_USER GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD
grep -q "version/name=\"$VERSION\"" godot/export_presets.cfg || { echo "export_presets.cfg does not say $VERSION"; exit 1; }
mkdir -p out
rm -f "$APK"
"$GODOT" --headless --path godot --export-release Pico "../$APK" > out/release.log 2>&1
[ -f "$APK" ] || { tail -30 out/release.log; exit 1; }
ls -l "$APK"
