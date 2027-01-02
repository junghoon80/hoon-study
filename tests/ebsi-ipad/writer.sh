#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/hstudyprobe.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
sed "s/local.hstudy.lessonprobe/local.hstudy.separatewriter/g" Info.plist > "$app/Info.plist"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" SeparateWriter.swift -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.separatewriter data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.separatewriter "${@:2}"
for i in $(seq 1 360);do
 sleep 1
 if [ "$dir/drafts.json" -nt "$out/before" ];then
  cp "$dir/drafts.json" "$out/"
  if [ "$(grep -c '"subject"' "$out/drafts.json")" = 6 ];then break;fi
 fi
done
test "$(grep -c '"subject"' "$out/drafts.json")" = 6
python3 - "$out/drafts.json" <<'PY'
import sys,json,random
for d in json.load(open(sys.argv[1])):
 choices=[d.get('answer'),d.get('alternative')]
 random.SystemRandom().shuffle(choices)
 print(json.dumps([d['subject'],d['material'],d.get('question'),choices],ensure_ascii=False))
PY
