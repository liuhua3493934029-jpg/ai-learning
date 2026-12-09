// Eyelid exposures extracted from the authored 24fps timeline in xu-zhi-linked.glb.
const rig = {"fps":24,"periodFrames":384,"blinks":[[57,58,5],[58,60,0],[60,61,5],[108,109,5],[109,111,0],[111,112,5],[272,273,5],[273,275,0],[275,276,5],[354,355,5],[355,357,0],[357,358,5]]};

function frameAt(elapsedMs) {
  return Math.max(0, elapsedMs) * rig.fps / 1000 % rig.periodFrames;
}

// Returns the stage atlas row for a modeled eyelid exposure, otherwise -1.
export function rigBlinkRowAt(elapsedMs) {
  const frame = frameAt(elapsedMs);
  return rig.blinks.find(([start, end]) => start <= frame && frame < end)?.[2] ?? -1;
}
