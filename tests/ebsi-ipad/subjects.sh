#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
sed "s/local.hstudy.lessonprobe/local.hstudy.subjectprobe/g" Info.plist > "$app/Info.plist"
if [ "${2:-}" = quality ]; then
node --input-type=module -e "import {briefs} from '../../reports/studio/bank/quality-tasks.mjs';console.log(JSON.stringify(briefs))" > "$app/tasks.json"
else
node --input-type=module -e "import {tasks} from '../../reports/studio/bank/tasks.mjs';console.log(JSON.stringify(tasks))" > "$app/tasks.json"
fi
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" Subjects.swift Board.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.subjectprobe data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.subjectprobe "${@:2}"
for i in $(seq 1 800);do
 sleep 1
 if [ "$dir/subjects.txt" -nt "$out/before" ];then
  cp "$dir/subjects.txt" "$out/"
  if grep -q '^DONE' "$out/subjects.txt";then break;fi
 fi
done
grep -E '^(TITLE|ERROR|CHECK|NO_|END|DONE)' "$out/subjects.txt"
grep -q '^DONE' "$out/subjects.txt"
