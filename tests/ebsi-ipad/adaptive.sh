#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
cp ../../reports/lesson-demo/math.mp4 "$app/"
sed "s/local.hstudy.lessonprobe/local.hstudy.adaptiveprobe/g" Info.plist > "$app/Info.plist"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Adaptive.swift Board.swift Practice.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.adaptiveprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.adaptiveprobe
for i in $(seq 1 240);do
 sleep 1
 if [ "$dir/result.txt" -nt "$out/before" ] && grep -Eq '^(DONE|ERROR|NO_|CHECK_UNIT|model unavailable)' "$dir/result.txt";then break;fi
done
test "$dir/result.txt" -nt "$out/before"
cp "$dir/result.txt" "$out/"
tail -6 "$out/result.txt"
grep -q '^DONE' "$out/result.txt"
cp "$dir"/sets.json "$dir"/panel-*.png "$out/"
python3 check_adaptive.py "$out"
