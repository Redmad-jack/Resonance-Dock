function resetSim() {
  const half = ST.cubeSize / 2;
  ST.sim.x = -half * 0.18;
  ST.sim.y = -half * 0.08;
  ST.sim.z =  half * 0.08;
  ST.sim.vx = random(-1, 1);
  ST.sim.vy = random(-1, 1);
  ST.sim.vz = random(-1, 1);
  ST.sim.t = random(1000);
  ST.sim.burstUntil = 0;
  ST.sim.nextBurstAt = millis() + int(random(CFG.burstIntervalMinMs, CFG.burstIntervalMaxMs));
}

function updateSim(dt) {
  const now = millis();
  const half = ST.cubeSize / 2;
  const sim = ST.sim;
  const level = ST.game.level || 0;
  const focusMix = currentFocusMix();
  const resonance = ST.resonance.value || 0;

  sim.t += 0.01 + level * 0.0014 + resonance * 0.0016;

  const ax = noise(sim.t) * TWO_PI * 2.0;
  const ay = noise(sim.t + 100.0) * TWO_PI * 2.0;
  const az = noise(sim.t + 200.0) * TWO_PI * 2.0;

  let tx = cos(ax);
  let ty = sin(ay);
  let tz = sin(az);

  const pad = ST.cubeSize * 0.14;
  let avoidX = 0, avoidY = 0, avoidZ = 0;

  if (sim.x < -half + pad) avoidX += ((-half + pad) - sim.x) / pad;
  if (sim.x >  half - pad) avoidX -= (sim.x - (half - pad)) / pad;
  if (sim.y < -half + pad) avoidY += ((-half + pad) - sim.y) / pad;
  if (sim.y >  half - pad) avoidY -= (sim.y - (half - pad)) / pad;
  if (sim.z < -half + pad) avoidZ += ((-half + pad) - sim.z) / pad;
  if (sim.z >  half - pad) avoidZ -= (sim.z - (half - pad)) / pad;

  const burstMin = max(800, CFG.burstIntervalMinMs - level * CFG.burstLevelReductionMs);
  const burstMax = max(burstMin + 280, CFG.burstIntervalMaxMs - level * CFG.burstLevelReductionMs);
  if (now > sim.nextBurstAt) {
    sim.burstUntil = now + int(random(CFG.burstDurationMinMs, CFG.burstDurationMaxMs + level * 40));
    sim.nextBurstAt = now + int(random(burstMin, burstMax));
  }
  const bursting = now < sim.burstUntil;

  let sx = tx + avoidX * 2.0;
  let sy = ty + avoidY * 2.0;
  let sz = tz + avoidZ * 2.0;

  if (bursting) {
    const j = noise(sim.t * 3.7 + 9.1) * TWO_PI * 2.0;
    sx += cos(j) * 1.2;
    sy += sin(j) * 0.9;
    sz += sin(j * 0.8) * 1.0;
  }

  if (resonance > 0.01) {
    const dx = ST.mouse.x - sim.x;
    const dy = ST.mouse.y - sim.y;
    const dz = ST.mouse.z - sim.z;
    const d = sqrt(dx*dx + dy*dy + dz*dz) + 1e-6;
    const pull = resonance * (0.65 + focusMix * CFG.focusPullBoost + ST.resonance.perfectWindow * 0.35);
    sx += (dx / d) * pull;
    sy += (dy / d) * pull;
    sz += (dz / d) * pull;
  }

  const sm = sqrt(sx*sx + sy*sy + sz*sz);
  if (sm > 0.0001) { sx /= sm; sy /= sm; sz /= sm; }

  const phaseMix = ST.game.phase === 'play' ? 1 : 0.78;
  const cruise = 3.4 + level * CFG.speedLevelStep + noise(sim.t + 50) * 1.5;
  let targetSpeed = bursting ? cruise + 2.1 + level * 0.15 : cruise;
  if (ST.resonance.active) targetSpeed *= 0.92;
  targetSpeed *= phaseMix;

  let turn = bursting ? 0.22 + level * 0.008 : 0.11 + resonance * 0.08 + focusMix * 0.04;
  if (ST.resonance.active) turn += 0.03;
  turn = min(turn, 0.34);

  sim.vx = lerp(sim.vx, sx * targetSpeed, turn);
  sim.vy = lerp(sim.vy, sy * targetSpeed, turn);
  sim.vz = lerp(sim.vz, sz * targetSpeed, turn);

  const vm = sqrt(sim.vx*sim.vx + sim.vy*sim.vy + sim.vz*sim.vz);
  let vmax = bursting ? 5.5 + level * 0.2 : 4.9 + level * 0.18;
  if (ST.resonance.active) vmax *= 0.96;
  if (ST.game.phase !== 'play') vmax *= 0.82;
  if (vm > vmax) {
    sim.vx = sim.vx / vm * vmax;
    sim.vy = sim.vy / vm * vmax;
    sim.vz = sim.vz / vm * vmax;
  }

  sim.x += sim.vx;
  sim.y += sim.vy;
  sim.z += sim.vz;

  sim.x = constrain(sim.x, -half + 2, half - 2);
  sim.y = constrain(sim.y, -half + 2, half - 2);
  sim.z = constrain(sim.z, -half + 2, half - 2);
}
