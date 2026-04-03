function updateResonance(dt) {
  const radius = CFG.influenceRadius * CFG.resonanceRadiusMul;
  const focusBoost = currentFocusMix() * 0.08;
  const d = dist3(ST.sim.x, ST.sim.y, ST.sim.z, ST.mouse.x, ST.mouse.y, ST.mouse.z);
  const target = constrain(1 - d / radius + focusBoost, 0, 1);
  const dtSec = dt * 0.001;

  if (target > ST.resonance.value) {
    ST.resonance.value = min(target, ST.resonance.value + dtSec * CFG.resonanceRisePerSec);
  } else {
    ST.resonance.value = max(target, ST.resonance.value - dtSec * max(0.22, CFG.resonanceFallPerSec - currentFocusMix() * 0.22));
  }

  if (target < ST.resonance.value) {
    ST.resonance.decay = min(1, ST.resonance.decay + dtSec * 2.2);
  } else {
    ST.resonance.decay = max(0, ST.resonance.decay - dtSec * 3.0);
  }

  ST.resonance.active = ST.resonance.value > CFG.resonanceEnterThreshold;
  ST.resonance.perfectWindow = constrain(
    map(ST.resonance.value, CFG.resonancePerfectThreshold, 1, 0, 1),
    0,
    1
  );
}
