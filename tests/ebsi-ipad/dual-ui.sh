#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/fieldui.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
sed "s/local.hstudy.lessonprobe/local.hstudy.dualui${2}/g" Info.plist > "$app/Info.plist"
cp ../../reports/hoon-${2}.html "$app/index.html"
last=$(python3 dual-steps.py "$app/steps.json" "$2")
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" BankUI.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.dualui${2} data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.dualui${2}
for i in $(seq 1 130);do
 sleep 1
 if find "$dir" -newer "$out/before" \( -name 'failure*' -o -name "step$last.png" \) |grep -q .;then break;fi
done
find "$dir" -newer "$out/before" -type f -exec cp '{}' "$out" ';'
if ! test -f "$out/step$last.png";then cat "$out"/failure*.txt; exit 1;fi
echo "$last complete"
