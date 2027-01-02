#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
node review-input.mjs "$app/questions.json"
sed "s/local.hstudy.lessonprobe/local.hstudy.reviewprobe/g" Info.plist > "$app/Info.plist"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Review.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.reviewprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.reviewprobe "${@:2}"
for i in $(seq 1 240);do
 sleep 1
 if [ "$dir/assessment.json" -nt "$out/before" ];then
  cp "$dir/assessment.json" "$out/"
  if [ "$(grep -c '"id"' "$out/assessment.json")" = 18 ];then break;fi
 fi
done
test "$(grep -c '"id"' "$out/assessment.json")" = 18
echo complete
