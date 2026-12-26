#!/usr/bin/env bash
# Build an isolated static web bundle. Does not deploy or change another lesson.
set -euo pipefail
src="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
out="${1:?Usage: bash prepare-preview.sh NEW_OUTPUT_DIRECTORY [--city|--quarter|--birds|--tower|--puzzles|--finale]}"
if [ -e "$out" ]; then printf '%s\n' 'Output path already exists; choose a new directory.' >&2; exit 1; fi
case "${2:-}" in
  --finale) body='<body data-plaza="true" data-city="1" data-quarter="1" data-birds="1" data-tower="1" data-puzzles="1" data-finale="1">' ;;
  --puzzles) body='<body data-plaza="true" data-city="1" data-quarter="1" data-birds="1" data-tower="1" data-puzzles="1">' ;;
  --tower) body='<body data-plaza="true" data-city="1" data-quarter="1" data-birds="1" data-tower="1">' ;;
  --birds) body='<body data-plaza="true" data-city="1" data-quarter="1" data-birds="1">' ;;
  --quarter) body='<body data-plaza="true" data-city="1" data-quarter="1">' ;;
  --city) body='<body data-plaza="true" data-city="1">' ;;
  '') body='<body data-plaza="true">' ;;
  *) echo 'Unknown preview mode' >&2; exit 1 ;;
esac
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
curl -fsSL --max-time 90 https://registry.npmjs.org/three/-/three-0.180.0.tgz -o three.tgz
curl -fsSL --max-time 90 https://registry.npmjs.org/@dimforge/rapier3d-compat/-/rapier3d-compat-0.19.3.tgz -o rapier.tgz
sha256sum -c <<'HASH'
ad66d724565ee29a2467277fa84daa5ed0211d6b8d446e9ef29f6bae0cd14144  three.tgz
09c411bc02d85a2bcf9b2cb01b55fca2edcb6fad52e1e093ddafd25d66db087c  rapier.tgz
HASH
mkdir -p preview/{src,licenses,preflight/package/build}
tar xOf three.tgz package/build/three.module.js > preview/preflight/package/build/three.module.js
tar xOf three.tgz package/build/three.core.js > preview/preflight/package/build/three.core.js
tar xOf rapier.tgz package/rapier.mjs > preview/preflight/package/rapier.mjs
tar xOf three.tgz package/LICENSE > preview/licenses/three-MIT.txt
cp -- "$src"/licenses/rapier-Apache-2.0.txt preview/licenses/
cp -- "$src"/src/*.mjs preview/src/
if [[ "${2:-}" == --finale ]]; then
  node "$src/pack-reader.mjs" "$tmp/preview"
  cp "$src/src/finale.css" preview/src/
fi
sed -e 's/ · 工程联调//' -e "s/<body>/$body/" "$src/integration.html" > preview/index.html
cd "$src"
mv -- "$tmp/preview" "$out"
