#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
group="${2:-blind}"
cp "../../reports/dual/$group.json" "$app/questions.json"
count=$(node -e "console.log(require(process.argv[1]).length)" "$app/questions.json")
sed "s/local.hstudy.lessonprobe/local.hstudy.dualprobe/g" Info.plist > "$app/Info.plist"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Review.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.dualprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.dualprobe "${@:2}"
for i in $(seq 1 600);do
 sleep 1
 if [ "$dir/assessment.json" -nt "$out/before" ];then
  cp "$dir/assessment.json" "$out/"
  if [ "$(grep -c '"id"' "$out/assessment.json")" = "$count" ];then break;fi
 fi
done
test "$(grep -c '"id"' "$out/assessment.json")" = "$count"
cp "$out/assessment.json" "../../reports/dual/$group-apple.json"
echo complete
