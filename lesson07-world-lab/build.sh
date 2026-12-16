#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p dist/phase1
cp -a ../lesson07-tiny-planet/dist/. dist/phase1/
# A guided view must face the castle gates even after the globe has been
# spun upside down. Extend only this lab's disposable copy of the phase-1
# controls. Normal drag/pinch/focus operations keep their original bearing.
sed -e 's/camera.getEffectiveFOV()/camera.fov/' \
    -e 's/uv.x\*tan\*camera.aspect, y = uv.y\*tan/uv.x*tan*camera.aspect\/camera.zoom, y = uv.y*tan\/camera.zoom/' \
    -e 's/2\*tan\*d\/(R\*r.height)/2*tan*d\/(R*r.height*camera.zoom)/' \
    -e '/camera.updateMatrixWorld();/a\
    syncLens();\
  }\
  function syncLens(damping=1){\
    if (opts.lens) {\
      const lens = opts.lens(up.set(0,0,1).applyQuaternion(q),logZ/maxLog,camera.aspect);\
      if (Math.abs(camera.zoom-lens)>1e-8) { camera.zoom+=damping*(lens-camera.zoom); camera.updateProjectionMatrix(); return true; }\
    }\
    return false;' \
    -e '/^      if (anchor) {$/a\
        syncLens();' \
    -e '/q.multiply(spin.setFromUnitVectors(next, prev)).normalize();/a\
        // When focus crosses the optical shoulder keep the tapped ray pinned.\
        for (let i=0;i<16 && syncLens(.57);i++){\
          prev.copy(next); ground(anchor,next);\
          q.multiply(spin.setFromUnitVectors(next,prev)).normalize();\
        }' \
    -e 's/function focus(normal, zoom = 1) {/const compass = new THREE.Matrix4(), zero = new THREE.Vector3(), localZ = new THREE.Vector3(0,0,1);\
  function focus(normal, zoom = 1, northUp = false, bearing = 0) {/' \
    -e 's/destination.setFromUnitVectors(prev,next).multiply(q);/if (northUp) destination.setFromRotationMatrix(compass.lookAt(next,zero,Y));\
    else destination.setFromUnitVectors(prev,next).multiply(q);\
    if (bearing) destination.multiply(spin.setFromAxisAngle(localZ,bearing));/' \
    ../lesson07-tiny-planet/dist/controls.js > dist/phase1/controls.js
grep -q 'northUp = false' dist/phase1/controls.js
grep -q 'compass.lookAt' dist/phase1/controls.js
grep -Fq 'syncLens(.57);i++' dist/phase1/controls.js
