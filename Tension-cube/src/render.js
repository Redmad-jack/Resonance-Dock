function renderScene(srcMid, srcBottom, gate) {
  push();
  rotateX(CFG.viewTiltX);
  rotateY(CFG.viewTiltY + sin(millis() * 0.0005) * CFG.viewDrift);
  renderCube(srcMid, srcBottom, gate);
  renderAnchors(srcBottom);
  renderSignals(srcMid, srcBottom);
  pop();
}

function renderCube(srcMid, srcBottom, gate) {
  const influenceRadius = currentInfluenceRadius();
  const activeAnchor = getActiveAnchor();

  for (const l of ST.links) {
    let e = constrain(l.tension() * 3.0, 0, 1);
    e = pow(e, 0.85);

    const mx = (l.a.x + l.b.x) * 0.5;
    const my = (l.a.y + l.b.y) * 0.5;
    const mz = (l.a.z + l.b.z) * 0.5;

    let field = 0;
    if (activeAnchor) {
      const d = dist3(mx, my, mz, activeAnchor.x, activeAnchor.y, activeAnchor.z);
      if (d < CFG.fieldRadius) {
        const u = pow(1 - d / CFG.fieldRadius, CFG.fieldSoft);
        field = u * (1.05 + gate * 0.35);
      }
    }
    field = constrain(field * CFG.fieldGain, 0, 1);

    let nearMid = constrain(1 - dist3(mx, my, mz, srcMid.x, srcMid.y, srcMid.z) / influenceRadius, 0, 1);
    nearMid = (nearMid * nearMid) * CFG.nearGain * (0.8 + ST.resonance.value * 0.55);

    let nearBottom = 0;
    if (gate > 0.001) {
      nearBottom = constrain(1 - dist3(mx, my, mz, srcBottom.x, srcBottom.y, srcBottom.z) / influenceRadius, 0, 1);
      nearBottom = (nearBottom * nearBottom) * CFG.nearGain * gate;
    }

    let reveal = max(field, nearMid, nearBottom);
    reveal = constrain(reveal, 0, 1);

    let trajW = 0;
    let resonanceBoost = 0;
    let trajMix = 0;
    let biasHue = 0;

    if (ST.simOn) {
      const trajRadius = influenceRadius * CFG.trajRadiusMul;

      const dSim = dist3(mx, my, mz, ST.sim.x, ST.sim.y, ST.sim.z);
      const dMouse = dist3(mx, my, mz, ST.mouse.x, ST.mouse.y, ST.mouse.z);

      let wSim = 0, wMouse = 0;
      if (dSim < trajRadius) { let t = 1 - dSim / trajRadius; wSim = t * t; }
      if (dMouse < trajRadius) { let t = 1 - dMouse / trajRadius; wMouse = t * t; }

      if (wSim >= wMouse) { biasHue = CFG.simHue; trajMix = wSim; }
      else { biasHue = CFG.mouseHue; trajMix = wMouse; }

      trajW = (wSim + wMouse) * CFG.trajThick;

      if (ST.resonance.active) {
        const both = wSim * wMouse;
        const glowR = influenceRadius * CFG.meetGlowRadiusMul;
        const mid = midpointSimMouse();
        const dm = dist3(mx, my, mz, mid.x, mid.y, mid.z);

        let g = 0;
        if (dm < glowR) { let t = 1 - dm / glowR; g = t * t; }

        resonanceBoost = constrain(max(both, g * (0.45 + ST.resonance.value * 0.85)), 0, 1);
        trajW += resonanceBoost * (10 + ST.resonance.perfectWindow * 8);
      }
    }

    const baseHue = lerpAngle(CFG.gridHue, CFG.revealHue, reveal);
    const mixTraj = trajMix * (1 - 0.55 * reveal);
    let hue = lerpAngle(baseHue, biasHue, mixTraj);
    hue = lerpAngle(hue, CFG.glowHue, resonanceBoost * 0.85 + ST.resonance.perfectWindow * 0.2);
    hue = lerpAngle(hue, 4, ST.game.strain * 0.22);

    let alpha = lerp(18 + e * 40, 96, reveal);
    let bright = lerp(30 + e * 50, 96, reveal);
    let sat = lerp(30, 85, reveal);

    if (ST.simOn) {
      alpha = max(alpha, 40 + trajMix * 45);
      bright = max(bright, 55 + trajMix * 35);
      sat = max(sat, 35 + trajMix * 45);
    }

    if (ST.resonance.active) {
      alpha = max(alpha, 55 + resonanceBoost * 40);
      bright = max(bright, 70 + resonanceBoost * 30);
      sat = lerp(sat, 25, resonanceBoost * 0.75);
    }

    if (ST.resonance.perfectWindow > 0) {
      alpha = max(alpha, 65 + ST.resonance.perfectWindow * 25);
      bright = max(bright, 78 + ST.resonance.perfectWindow * 20);
    }

    stroke(hue, sat, bright, alpha);
    strokeWeight(0.7 + e + reveal + trajW);
    line(l.a.x, l.a.y, l.a.z, l.b.x, l.b.y, l.b.z);
  }
}

function renderAnchors(srcBottom) {
  const pulse = 0.5 + 0.5 * sin(millis() * 0.009);
  const activeIndex = ST.game.activeAnchor;
  const hold = constrain(ST.game.dockHoldMs / CFG.dockHoldMs, 0, 1);

  for (let i = 0; i < ST.anchors.length; i++) {
    const a = ST.anchors[i];
    const isActive = i === activeIndex;
    const near = constrain(1 - dist(srcBottom.x, srcBottom.z, a.x, a.z) / (ST.bottomGateRadius * 1.8), 0, 1);
    const hue = isActive
      ? lerpAngle(CFG.revealHue, CFG.glowHue, hold * 0.7 + ST.resonance.perfectWindow * 0.3)
      : CFG.gridHue;
    const alpha = isActive ? 46 + pulse * 22 + hold * 30 : 12 + near * 20;
    const radius = isActive
      ? currentDockRadius() * (0.9 + pulse * 0.08 + hold * 0.16)
      : ST.bottomGateRadius * 0.28;

    push();
    translate(a.x, a.y, a.z);
    noFill();
    stroke(hue, isActive ? 42 : 22, 100, alpha);
    strokeWeight(isActive ? 1.4 : 0.8);
    drawRing(radius);
    line(-radius * 0.4, 0, 0, radius * 0.4, 0, 0);
    line(0, 0, -radius * 0.4, 0, 0, radius * 0.4);

    if (isActive) {
      line(0, 0, 0, 0, -40 - 22 * pulse, 0);
      drawRing(radius * 0.44);
    }
    pop();
  }
}

function renderSignals(srcMid, srcBottom) {
  const pulse = 0.5 + 0.5 * sin(millis() * 0.012);
  const resonance = ST.resonance.value;

  if (resonance > 0.01) {
    stroke(CFG.glowHue, 24 + resonance * 38, 100, 24 + resonance * 40);
    strokeWeight(1.2 + resonance * 1.8);
    line(ST.mouse.x, ST.mouse.y, ST.mouse.z, ST.sim.x, ST.sim.y, ST.sim.z);
  }

  if (ST.game.phase === 'play') {
    stroke(CFG.glowHue, 18, 100, 18 + resonance * 22);
    strokeWeight(0.9 + ST.game.dockHoldMs / 220);
    line(srcMid.x, srcMid.y, srcMid.z, srcBottom.x, srcBottom.y, srcBottom.z);
  }

  push();
  translate(ST.mouse.x, ST.mouse.y, ST.mouse.z);
  noStroke();
  fill(CFG.mouseHue, 46, 100, 76);
  sphere(5.5 + currentFocusMix() * 1.4);
  pop();

  push();
  translate(ST.sim.x, ST.sim.y, ST.sim.z);
  noStroke();
  fill(CFG.simHue, 62, 100, 88);
  sphere(7.5 + pulse * 1.4);
  pop();

  if (resonance > 0.04) {
    push();
    translate(srcMid.x, srcMid.y, srcMid.z);
    noStroke();
    fill(CFG.glowHue, 26 + resonance * 36, 100, 58 + resonance * 24);
    sphere(4.5 + resonance * 6 + ST.resonance.perfectWindow * 2);
    pop();
  }
}

function drawRing(radius, steps = 28) {
  beginShape();
  for (let i = 0; i < steps; i++) {
    const angle = TWO_PI * i / steps;
    vertex(cos(angle) * radius, 0, sin(angle) * radius);
  }
  endShape(CLOSE);
}

function midpointSimMouse() {
  return {
    x: (ST.sim.x + ST.mouse.x) * 0.5,
    y: (ST.sim.y + ST.mouse.y) * 0.5,
    z: (ST.sim.z + ST.mouse.z) * 0.5
  };
}

function dist3(ax, ay, az, bx, by, bz) {
  return sqrt((ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2);
}

function lerpAngle(a, b, t) {
  const d = ((b - a + 540) % 360) - 180;
  return (a + d * t + 360) % 360;
}
