#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p dist/phase1
cp -a ../lesson07-tiny-planet/dist/. dist/phase1/
