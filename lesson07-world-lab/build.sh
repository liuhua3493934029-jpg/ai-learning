#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p dist/phase1
cp -a ../lesson07-tiny-planet/dist/. dist/phase1/
# A guided view must face the castle gates even after the globe has been
# spun upside down. Extend only this lab's disposable copy of the phase-1
# controls. Normal drag/pinch/focus operations keep their original bearing.
sed -e 's/function focus(normal, zoom = 1) {/const compass = new THREE.Matrix4(), zero = new THREE.Vector3();\
  function focus(normal, zoom = 1, northUp = false) {/' \
    -e 's/destination.setFromUnitVectors(prev,next).multiply(q);/if (northUp) destination.setFromRotationMatrix(compass.lookAt(next,zero,Y));\
    else destination.setFromUnitVectors(prev,next).multiply(q);/' \
    ../lesson07-tiny-planet/dist/controls.js > dist/phase1/controls.js
grep -q 'northUp = false' dist/phase1/controls.js
grep -q 'compass.lookAt' dist/phase1/controls.js
