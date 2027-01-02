#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
cp Info.plist "$app"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Probe.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.lessonprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.lessonprobe
for i in $(seq 1 100);do
 sleep 1
 if [ "$dir/result.txt" -nt "$out/before" ] && grep -Eq '^(DONE|ERROR|NO_|CHECK_UNIT|model unavailable)' "$dir/result.txt";then break;fi
done
test "$dir/result.txt" -nt "$out/before"
cp "$dir/result.txt" "$out/"
cat "$out/result.txt"
grep -q '^DONE' "$out/result.txt"
cp "$dir/panel.png" "$out/"
python3 verify.py "$out/result.txt"
