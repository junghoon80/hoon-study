#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
sed "s/local.hstudy.lessonprobe/local.hstudy.bankprobe/g" Info.plist > "$app/Info.plist"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Bank.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.bankprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.bankprobe "${@:2}"
for i in $(seq 1 360);do
 sleep 1
 if [ "$dir/drafts.json" -nt "$out/before" ];then
  cp "$dir/drafts.json" "$out/"
  if [ "$(grep -c '"subject"' "$out/drafts.json")" = 6 ];then break;fi
 fi
done
test "$(grep -c '"subject"' "$out/drafts.json")" = 6
cat "$out/drafts.json"
