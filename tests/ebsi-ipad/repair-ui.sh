#!/bin/bash
set -eu
cd "$(dirname "$0")"
id="${1:-booted}"
out=$(mktemp -d /tmp/repairui.XXXXXX)
echo "$out"
app="$out/HStudyProbe.app"
mkdir "$app"
sed "s/local.hstudy.lessonprobe/local.hstudy.repairui/g" Info.plist > "$app/Info.plist"
BANK_TEST=1 PORT=18746 BANK_STORE="$out/state.json" node ../../reports/studio/bank/server.mjs --demo >"$out/tokens" &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in {1..30};do test -s "$out/tokens" && break;sleep .2;done
sed -e 's@web.loadFileURL(u,allowingReadAccessTo:u)@web.load(URLRequest(url:u))@' -e 's@let u=Bundle.main.url.*@let u=URL(string:"http://127.0.0.1:18746/")!@' -e 's@w.evaluateJavaScript(step)@w.callAsyncJavaScript(step,arguments:[:],in:nil,contentWorld:.page)@' BankUI.swift > "$out/RepairUI.swift"
last=$(python3 repair-steps.py "$app/steps.json" "$out/tokens")
xcrun --sdk iphonesimulator swiftc -parse-as-library -target arm64-apple-ios26.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" "$out/RepairUI.swift" -o "$app/HStudyProbe"
codesign -s - --force "$app"
xcrun simctl install "$id" "$app"
dir="$(xcrun simctl get_app_container "$id" local.hstudy.repairui data)/Documents"
touch "$out/before"
xcrun simctl launch --terminate-running-process "$id" local.hstudy.repairui
for i in $(seq 1 130);do
 sleep 1
 if find "$dir" -newer "$out/before" \( -name 'failure*' -o -name "step$last.png" \) |grep -q .;then break;fi
done
find "$dir" -newer "$out/before" -type f -exec cp '{}' "$out" ';'
if ! test -f "$out/step$last.png";then cat "$out"/failure*.txt; exit 1;fi
echo "$last complete"
