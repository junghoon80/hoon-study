#!/bin/bash
# Run from a Mac with MLX, the cached reviewer and a booted iPad. Keep new drafts separate.
set -eu
cd "$(dirname "$0")/../.."
log=$(mktemp /tmp/hstudy-cross.XXXXXX)
bash tests/ebsi-ipad/subjects.sh "${1:-booted}" cross | tee "$log"
out=$(head -1 "$log")
test -f "$out/subjects.txt"
node reports/studio/bank/cross-run.mjs "$out/subjects.txt" "$out/results.json"
echo "$out/results.json"
