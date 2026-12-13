#!/usr/bin/env bash
# Generate a static Site package from four exact Git revisions.
# Usage: stage.sh <repo> <new empty staging dir> <current ref>
set -euo pipefail
repo=$(realpath "$1")
out=$(realpath -m "$2")
current=$3
[ ! -e "$out" ] || { test -d "$out" && test -z "$(ls -A "$out")"; }
mkdir -p "$out"
this=$(cd "$(dirname "$0")" && pwd)
orig=d9109bdf4d493a39b974e4e5a721ca24d403d942
first=c6a17e763695e085da7b5959afd8d47391895397
if ! git -C "$repo" cat-file -e "$first^{commit}" 2>/dev/null; then
  first=6757dd9ba1c5afe18c0c5699b472a0ac684aabe0
fi
test "$(git -C "$repo" rev-parse "$first^{tree}")" = 88dfdb3acc3914b2126c7a40ede6e54366b35ba5
second=4278362666f28517b672d71d21ed6549b22644b3
if ! git -C "$repo" cat-file -e "$second^{commit}" 2>/dev/null; then
  second=ab95dca
fi
test "$(git -C "$repo" rev-parse "$second^{tree}")" = 7977cfa037a3b2bdca51e9c915577a9fd9f9a255
files=(index.html form-performance.css form-performance.js form-render-worker.js form-renderer.js form.css form.js space-worlds.js space.css space.js comic-assets dragon-assets room-assets space-assets space-world-assets space-worlds)
add() (
  mkdir -p "$1"
  git -C "$repo" archive "$2" -- "${files[@]}" | tar -x -C "$1"
)
add "$out" "$current"
add "$out/original" "$orig"
add "$out/round1" "$first"
add "$out/round2" "$second"
install -D -m 644 "$this/index.html" "$out/review/index.html"
printf '{"original":"%s","round1":"%s","round2":"%s","round3":"%s"}\n' "$orig" "$first" "$second" "$(git -C "$repo" rev-parse "$current")" > "$out/review/versions.json"
