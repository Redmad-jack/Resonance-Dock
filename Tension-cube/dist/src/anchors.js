function initBottomAnchors3x3() {
  ST.anchors = [];
  const half = ST.cubeSize / 2;
  const pos = [1/6, 3/6, 5/6];

  for (let ix = 0; ix < 3; ix++) {
    for (let iz = 0; iz < 3; iz++) {
      const x = lerp(-half, half, pos[ix]);
      const y = +half; // visual bottom
      const z = lerp(-half, half, pos[iz]);
      ST.anchors.push({ x, y, z });
    }
  }
}

function bottomGateAmountXZ(x, z) {
  const active = getActiveAnchor();
  if (!active) return 0;

  const d = dist(x, z, active.x, active.z);
  const g = constrain(1 - d / (currentDockRadius() * 1.18), 0, 1);
  return g * g;
}
