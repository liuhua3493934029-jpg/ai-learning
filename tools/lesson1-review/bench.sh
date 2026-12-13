#!/usr/bin/env bash
# Compare exactly the three staged versions in fresh Chromiums, sequentially.
# Do not run alongside another browser measurement or screen recorder.
# Usage: CHROMIUM_PATH=/... bench.sh <staged directory> <output directory> [mob|desk]
set -euo pipefail
build=$(realpath "$1")
out=$(realpath -m "$2")
mode=${3:-mob}
root=$(cd "$(dirname "$0")/../.." && pwd)
versions=(original round1 round2)
if [ "${ORDER:-normal}" = reverse ]; then versions=(round2 round1 original); fi
for id in "${versions[@]}"; do
  mkdir -p "$out/$id"
  source="$build/${id/round2/}"
  PARAMS='' node "$root/tests/lesson1-perf.cjs" "$source" "$out/$id" "$mode" > "$out/$id/run.log"
  node "$root/tests/lesson1-perf-report.cjs" "$out/$id" > "$out/$id/report.log"
done
cp "$build/review/versions.json" "$out/versions.json"
