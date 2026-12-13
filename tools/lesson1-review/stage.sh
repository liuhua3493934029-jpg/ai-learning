#!/usr/bin/env bash
# Generate a static Site package from any three exact Git revisions.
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
files=(index.html form-performance.css form-performance.js form-render-worker.js form-renderer.js form.css form.js space-worlds.js space.css space.js comic-assets dragon-assets room-assets space-assets space-world-assets space-worlds)
add() (
  mkdir -p "$1"
  git -C "$repo" archive "$2" -- "${files[@]}" | tar -x -C "$1"
)
add "$out" "$current"
add "$out/original" "$orig"
add "$out/round1" "$first"
install -D -m 644 "$this/index.html" "$out/review/index.html"
printf '{"original":"%s","round1":"%s","round2":"%s"}\n' "$orig" "$first" "$(git -C "$repo" rev-parse "$current")" > "$out/review/versions.json"
