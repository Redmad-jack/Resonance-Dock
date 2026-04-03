function initGame() {
  ST.game.bestScore = loadBestScore();
  ST.game.phase = 'title';
  ST.game.titlePulseAt = millis() + 1400;
  ST.game.feedback = '';
  ST.game.flash = 0;
  ST.game.failReason = '';
  ST.game.popups = [];
  ST.game.button = { x: 0, y: 0, w: 0, h: 0 };
  resetResonance();
  setNextAnchor(true);
  updateCursorMode();
}

function resetRun() {
  resetSim();
  resetResonance();

  ST.game.phase = 'play';
  ST.game.score = 0;
  ST.game.combo = 0;
  ST.game.timeLeftMs = CFG.gameDurationMs;
  ST.game.strain = 0.12;
  ST.game.focus = 1;
  ST.game.focusHeld = false;
  ST.game.level = 0;
  ST.game.docks = 0;
  ST.game.dockHoldMs = 0;
  ST.game.feedback = '';
  ST.game.feedbackKind = 'info';
  ST.game.feedbackUntil = 0;
  ST.game.flash = 0.18;
  ST.game.flashHue = CFG.glowHue;
  ST.game.failReason = '';
  ST.game.popups = [];
  ST.game.wasResonating = false;
  ST.game.resonanceMs = 0;
  ST.game.lastTickSecond = ceil(CFG.gameDurationMs / 1000);

  setNextAnchor(true);
  showFeedback('Move close, hold resonance, drag to the lit dock', 'info', 2400);
  updateCursorMode();
}

function resetResonance() {
  ST.resonance.active = false;
  ST.resonance.value = 0;
  ST.resonance.decay = 0;
  ST.resonance.perfectWindow = 0;
}

function updateGame(dt) {
  const g = ST.game;
  const dtSec = dt * 0.001;

  updatePopups(dt);
  g.flash = max(0, g.flash - dtSec * CFG.screenFlashDecayPerSec);

  if (g.phase === 'title') {
    if (millis() > g.titlePulseAt) {
      setNextAnchor();
      g.titlePulseAt = millis() + 1400;
    }
    updateCursorMode();
    return;
  }

  if (g.phase === 'gameover') {
    updateCursorMode();
    return;
  }

  g.level = floor(g.docks / 3);

  updateFocus(dtSec);
  registerResonanceState(dt);

  g.timeLeftMs = max(0, g.timeLeftMs - dt);
  g.strain = min(1, g.strain + dtSec * (CFG.strainBasePerSec + g.level * CFG.strainLevelPerSec));
  g.strain = max(0, g.strain - dtSec * ST.resonance.perfectWindow * CFG.strainPerfectRelief);

  const secondsLeft = ceil(g.timeLeftMs / 1000);
  if (secondsLeft !== g.lastTickSecond) {
    g.lastTickSecond = secondsLeft;
    if (secondsLeft <= 10 && secondsLeft > 0) audioTriggerTick(secondsLeft);
  }

  if (millis() > g.anchorDeadline) handleAnchorMiss();

  tryDock(dt);

  if (g.timeLeftMs <= 0) endRun('Time depleted');
  else if (g.strain >= 1) endRun('Grid overload');

  updateCursorMode();
}

function handleFocus(isDown) {
  ST.game.focusHeld = isDown && ST.game.phase === 'play' && ST.game.focus > 0.001;
}

function tryDock(dt) {
  const g = ST.game;
  if (g.phase !== 'play') return;

  const anchor = getActiveAnchor();
  if (!anchor) return;

  const mid = midpointSimMouse();
  const d = dist(mid.x, mid.z, anchor.x, anchor.z);
  const lockThreshold = CFG.resonanceLockThreshold - currentFocusMix() * 0.04;
  const inWindow = ST.resonance.value >= lockThreshold && d < currentDockRadius();

  if (inWindow) {
    const boost = 1 + currentFocusMix() * CFG.focusDockBoost + ST.resonance.perfectWindow * CFG.perfectHoldBoost;
    g.dockHoldMs = min(CFG.dockHoldMs, g.dockHoldMs + dt * boost);
  } else {
    g.dockHoldMs = max(0, g.dockHoldMs - dt * (CFG.dockLossPerSec / 1000));
  }

  if (g.dockHoldMs >= CFG.dockHoldMs) completeDock();
}

function completeDock() {
  const g = ST.game;
  const perfect = ST.resonance.perfectWindow > 0.55;
  const levelBefore = g.level;
  const gain = 100 + 25 * g.combo;

  g.score += gain;
  g.combo += 1;
  g.docks += 1;
  g.timeLeftMs = min(CFG.gameDurationMs, g.timeLeftMs + CFG.timeBonusMs);
  g.strain = max(0, g.strain - CFG.strainDockRelief - ST.resonance.perfectWindow * CFG.strainPerfectRelief);
  g.dockHoldMs = 0;
  g.level = floor(g.docks / 3);

  addPopup(`+${gain}`, perfect ? CFG.glowHue : CFG.revealHue);
  showFeedback(perfect ? 'Perfect dock' : 'Dock confirmed', 'dock', 1000);
  triggerFlash(perfect ? CFG.glowHue : CFG.revealHue, 1);
  audioTriggerDock(perfect);
  setNextAnchor();

  if (g.level > levelBefore) {
    addPopup('LEVEL UP', CFG.mouseHue);
    showFeedback(`Signal level ${g.level + 1}`, 'level', 1200);
  }
}

function handleAnchorMiss() {
  const g = ST.game;
  if (g.phase !== 'play') return;

  g.combo = 0;
  g.dockHoldMs = 0;
  g.strain = min(1, g.strain + CFG.strainMissPenalty);
  showFeedback('Dock window missed', 'miss', 1100);
  triggerFlash(CFG.revealHue, 0.8);
  audioTriggerFail('miss');
  setNextAnchor();
}

function handleResonanceBreak() {
  const g = ST.game;
  if (g.phase !== 'play') return;

  g.dockHoldMs = max(0, g.dockHoldMs - 150);
  g.strain = min(1, g.strain + CFG.strainBreakPenalty);
  showFeedback('Resonance broke', 'break', 700);
  triggerFlash(CFG.mouseHue, 0.45);
  audioTriggerFail('break');
}

function endRun(reason) {
  const g = ST.game;
  if (g.phase !== 'play') return;

  g.phase = 'gameover';
  g.failReason = reason;
  g.focusHeld = false;
  g.dockHoldMs = 0;
  g.wasResonating = false;
  g.resonanceMs = 0;

  if (g.score > g.bestScore) {
    g.bestScore = g.score;
    saveBestScore(g.bestScore);
  }

  triggerFlash(0, 1);
  showFeedback(reason, 'gameover', 1400);
  audioTriggerGameOver();
  updateCursorMode();
}

function setNextAnchor(forceAny = false) {
  if (!ST.anchors.length) return;

  let next = int(random(ST.anchors.length));
  if (!forceAny && ST.anchors.length > 1) {
    while (next === ST.game.activeAnchor) next = int(random(ST.anchors.length));
  }

  ST.game.activeAnchor = next;
  ST.game.anchorDeadline = millis() + currentAnchorDeadlineMs();
  ST.game.dockHoldMs = 0;
}

function getActiveAnchor() {
  return ST.anchors[ST.game.activeAnchor] || null;
}

function currentAnchorDeadlineMs() {
  return max(CFG.minAnchorDeadlineMs, CFG.baseAnchorDeadlineMs - ST.game.level * CFG.anchorDeadlineStepMs);
}

function currentFocusMix() {
  return ST.game.focusHeld && ST.game.focus > 0.001 ? 1 : 0;
}

function currentInfluenceRadius() {
  return CFG.influenceRadius * lerp(1, CFG.focusRadiusMul, currentFocusMix());
}

function currentDockRadius() {
  return ST.bottomGateRadius * CFG.dockRadiusMul * lerp(1, 1.08, currentFocusMix());
}

function showFeedback(text, kind, durationMs) {
  ST.game.feedback = text;
  ST.game.feedbackKind = kind;
  ST.game.feedbackUntil = millis() + durationMs;
}

function triggerFlash(hue, strength) {
  ST.game.flashHue = hue;
  ST.game.flash = max(ST.game.flash, strength);
}

function addPopup(text, hue) {
  ST.game.popups.push({
    text,
    hue,
    bornAt: millis()
  });
}

function updatePopups() {
  const now = millis();
  ST.game.popups = ST.game.popups.filter((popup) => now - popup.bornAt < CFG.popupLifeMs);
}

function updateFocus(dtSec) {
  const g = ST.game;
  if (g.focusHeld && g.focus > 0) {
    g.focus = max(0, g.focus - dtSec * CFG.focusDrainPerSec);
    if (g.focus <= 0.001) g.focusHeld = false;
  } else {
    g.focus = min(1, g.focus + dtSec * CFG.focusRecoverPerSec);
  }
}

function registerResonanceState(dt) {
  const g = ST.game;

  if (ST.resonance.active) {
    g.resonanceMs += dt;
  } else {
    if (g.wasResonating && g.resonanceMs > 260) handleResonanceBreak();
    g.resonanceMs = 0;
  }

  g.wasResonating = ST.resonance.active;
}

function renderHUD() {
  push();
  resetMatrix();
  translate(-width / 2, -height / 2);

  drawScreenFlash();

  if (ST.game.phase === 'play') renderPlayHUD();
  if (ST.game.phase === 'title') renderTitleScreen();
  if (ST.game.phase === 'gameover') renderGameOverScreen();

  renderFeedback();
  renderPopups();
  if (ST.game.phase === 'play') renderCrosshair();

  pop();
}

function renderPlayHUD() {
  const g = ST.game;
  const panelW = min(330, width * 0.34);

  noStroke();
  fill(0, 0, 0, 34);
  rect(24, 24, panelW, 112, 18);

  fill(0, 0, 100, 92);
  textAlign(LEFT, TOP);
  textFont('Georgia');
  textSize(28);
  text(`Score ${nf(g.score, 1)}`, 40, 36);

  fill(0, 0, 100, 58);
  textFont('Menlo');
  textSize(13);
  text(`Combo ${g.combo}`, 42, 74);
  text(`Level ${g.level + 1}`, 162, 74);

  drawMeter(40, 98, panelW - 72, 10, 'Time', g.timeLeftMs / CFG.gameDurationMs, CFG.glowHue);
  drawMeter(40, 118, panelW - 72, 10, 'Strain', g.strain, 4);
  drawMeter(40, 138, panelW - 72, 10, 'Focus', g.focus, CFG.mouseHue);

  fill(0, 0, 100, 36);
  textSize(11);
  text('Move mouse to resonate • Hold Space to focus • R restart • Esc title', 40, height - 32);
}

function renderTitleScreen() {
  const cx = width * 0.5;
  const cy = height * 0.52;
  const cardW = min(560, width * 0.72);
  const cardH = 310;

  noStroke();
  fill(0, 0, 0, 58);
  rect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 28);

  fill(0, 0, 100, 92);
  textAlign(CENTER, TOP);
  textFont('Georgia');
  textSize(46);
  text('Resonance Dock', cx, cy - 118);

  fill(CFG.glowHue, 28, 98, 88);
  textSize(18);
  text(
    'Approach the drifting signal, sustain resonance, then drag the midpoint into the lit dock.',
    cx - (cardW - 88) / 2,
    cy - 44,
    cardW - 88,
    56
  );

  fill(0, 0, 100, 62);
  textFont('Menlo');
  textSize(13);
  text('Mouse move: presence field   •   Hold Space: focus   •   Short runs: 90 seconds', cx, cy + 24);

  drawButton(cx, cy + 104, 184, 52, 'Start Run', 'Click to arm sound');

  fill(0, 0, 100, 42);
  textSize(12);
  text(`Best Score ${nf(ST.game.bestScore, 1)}`, cx, cy + 154);
}

function renderGameOverScreen() {
  const cx = width * 0.5;
  const cy = height * 0.52;
  const cardW = min(520, width * 0.68);
  const cardH = 280;

  noStroke();
  fill(0, 0, 0, 60);
  rect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 28);

  fill(0, 0, 100, 92);
  textAlign(CENTER, TOP);
  textFont('Georgia');
  textSize(40);
  text('Run Complete', cx, cy - 104);

  fill(CFG.revealHue, 52, 98, 90);
  textFont('Menlo');
  textSize(15);
  text(ST.game.failReason, cx, cy - 42);

  fill(0, 0, 100, 92);
  textFont('Georgia');
  textSize(34);
  text(`${nf(ST.game.score, 1)}`, cx, cy + 6);

  fill(0, 0, 100, 56);
  textFont('Menlo');
  textSize(13);
  text(`Best ${nf(ST.game.bestScore, 1)}   •   Docks ${ST.game.docks}   •   Combo ${ST.game.combo}`, cx, cy + 54);

  drawButton(cx, cy + 122, 188, 52, 'Run Again', 'Click to restart');
}

function renderFeedback() {
  if (!ST.game.feedback || millis() > ST.game.feedbackUntil) return;

  const kindHue = {
    info: CFG.glowHue,
    dock: CFG.glowHue,
    level: CFG.mouseHue,
    miss: CFG.revealHue,
    break: CFG.mouseHue,
    gameover: 0
  };

  const hue = kindHue[ST.game.feedbackKind] ?? CFG.glowHue;

  noStroke();
  fill(0, 0, 0, 28);
  rect(width * 0.5 - 154, 38, 308, 34, 17);

  fill(hue, 34, 100, 92);
  textAlign(CENTER, CENTER);
  textFont('Menlo');
  textSize(14);
  text(ST.game.feedback, width * 0.5, 55);
}

function renderPopups() {
  const now = millis();
  textAlign(CENTER, CENTER);
  textFont('Menlo');

  for (const popup of ST.game.popups) {
    const age = now - popup.bornAt;
    const t = constrain(age / CFG.popupLifeMs, 0, 1);
    const alpha = (1 - t) * 96;
    const y = height * 0.34 - t * 46;
    const size = 16 + (1 - t) * 8;

    fill(popup.hue, 42, 100, alpha);
    textSize(size);
    text(popup.text, width * 0.5, y);
  }
}

function renderCrosshair() {
  const focusMix = currentFocusMix();
  const res = ST.resonance.value;
  const radius = 14 + res * 16;
  const inner = 5 + focusMix * 3;

  noFill();
  stroke(CFG.mouseHue, 46, 100, 85);
  strokeWeight(1.2 + focusMix * 0.8);
  circle(mouseX, mouseY, radius * 2);

  stroke(CFG.glowHue, 12 + res * 44, 100, 44 + res * 34);
  circle(mouseX, mouseY, inner * 2);

  stroke(0, 0, 100, 34);
  line(mouseX - radius - 6, mouseY, mouseX - radius + 2, mouseY);
  line(mouseX + radius - 2, mouseY, mouseX + radius + 6, mouseY);
  line(mouseX, mouseY - radius - 6, mouseX, mouseY - radius + 2);
  line(mouseX, mouseY + radius - 2, mouseX, mouseY + radius + 6);
}

function drawMeter(x, y, w, h, label, value, hue) {
  const safe = constrain(value, 0, 1);

  noStroke();
  fill(0, 0, 100, 20);
  rect(x, y, w, h, 6);

  fill(hue, 56, 100, 84);
  rect(x, y, w * safe, h, 6);

  fill(0, 0, 100, 58);
  textAlign(LEFT, BOTTOM);
  textFont('Menlo');
  textSize(11);
  text(label, x, y - 4);
}

function drawButton(cx, cy, w, h, label, sublabel) {
  ST.game.button = { x: cx - w / 2, y: cy - h / 2, w, h };

  const hover = pointInButton(mouseX, mouseY);
  const pulse = 0.5 + 0.5 * sin(millis() * 0.006);

  noStroke();
  fill(CFG.glowHue, 18, 100, hover ? 28 + pulse * 18 : 18 + pulse * 12);
  rect(cx - w / 2, cy - h / 2, w, h, 16);

  stroke(CFG.glowHue, 40, 100, hover ? 95 : 72);
  strokeWeight(1.2);
  noFill();
  rect(cx - w / 2, cy - h / 2, w, h, 16);

  noStroke();
  fill(0, 0, 100, 94);
  textAlign(CENTER, CENTER);
  textFont('Menlo');
  textSize(15);
  text(label, cx, cy - 4);

  fill(0, 0, 100, 44);
  textSize(11);
  text(sublabel, cx, cy + 14);
}

function drawScreenFlash() {
  if (ST.game.flash <= 0.001) return;
  noStroke();
  fill(ST.game.flashHue, 40, 100, ST.game.flash * 18);
  rect(0, 0, width, height);
}

function pointInButton(x, y) {
  const b = ST.game.button;
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function updateCursorMode() {
  if (ST.game.phase === 'play') noCursor();
  else cursor();
}

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem('resonance-dock-best');
    return raw ? Number(raw) || 0 : 0;
  } catch (err) {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem('resonance-dock-best', String(score));
  } catch (err) {
    // ignore storage failures in ephemeral environments
  }
}
