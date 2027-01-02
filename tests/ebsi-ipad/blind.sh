#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
node subject-fixtures.mjs "$app/blind.json"
sed "s/local.hstudy.lessonprobe/local.hstudy.blindprobe/g" Info.plist > "$app/Info.plist"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Blind.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.blindprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.blindprobe "${@:2}"
for i in $(seq 1 360);do
 sleep 1
 if [ "$dir/blind.txt" -nt "$out/before" ];then
  cp "$dir/blind.txt" "$out/"
  if grep -Eq '^(DONE|ERROR)' "$out/blind.txt";then break;fi
 fi
done
grep -E '^(TITLE|ERROR|CHECK|NO_|END|DONE)' "$out/blind.txt"
grep -q '^DONE' "$out/blind.txt"
