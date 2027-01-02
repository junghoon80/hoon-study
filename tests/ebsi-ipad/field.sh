#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
sed "s/local.hstudy.lessonprobe/local.hstudy.fieldprobe/g" Info.plist > "$app/Info.plist"
cp ../../reports/field/lessons.json "$app/lessons.json"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Field.swift Board.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.fieldprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.fieldprobe "${@:2}"
for i in $(seq 1 800);do
 sleep 1
 if [ "$dir/subjects.txt" -nt "$out/before" ];then
  cp "$dir/subjects.txt" "$out/"
  if grep -q '^DONE' "$out/subjects.txt";then break;fi
 fi
done
cp "$dir"/*.jpg "$out/" 2>/dev/null || true
grep -E '^(TITLE|ERROR|CHECK|NO_|END|DONE)' "$out/subjects.txt"
grep -q '^DONE' "$out/subjects.txt"
