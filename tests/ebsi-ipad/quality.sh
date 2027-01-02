#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
log=$(mktemp /tmp/hs-quality.XXXXXX)
bash tests/ebsi-ipad/subjects.sh "${1:-booted}" quality | tee "$log"
out=$(head -1 "$log")
node reports/studio/bank/quality-run.mjs "$out/subjects.txt" "$out/result.json"
node reports/studio/bank/quality-repeat.mjs "$out/result.json" "$out/repeat.json"
echo "$out"
