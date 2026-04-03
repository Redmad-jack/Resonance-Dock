const CFG = {
  N: 13,
  iterations: 6,
  stiffness: 0.66,

  // visual language
  gridHue: 120,     // green
  revealHue: 12,    // orange-red
  glowHue: 54,      // warm glow for resonance
  bgV: 5,
  simHue: 8,
  mouseHue: 210,

  // interaction / deformation
  influenceRadius: 160,
  presenceStrength: 1.3,
  bottomPresenceStrength: 1.12,
  pushStrength: 1.2,
  maxVel: 8.5,

  // anchoring stability
  anchorBase: 0.0023,
  anchorExtra: 0.010,

  // bottom anchors
  fieldRadius: 150,
  fieldGain: 1.25,
  fieldSoft: 2.1,
  nearGain: 1.18,

  // trajectory emphasis
  trajRadiusMul: 0.58,
  trajThick: 7.8,

  // resonance / docking
  meetGlowRadiusMul: 0.78,
  gameDurationMs: 90000,
  timeBonusMs: 2000,
  baseAnchorDeadlineMs: 6000,
  minAnchorDeadlineMs: 3500,
  anchorDeadlineStepMs: 250,
  dockHoldMs: 600,
  dockRadiusMul: 0.92,
  dockLossPerSec: 1800,
  resonanceRadiusMul: 0.44,
  resonanceEnterThreshold: 0.20,
  resonanceLockThreshold: 0.34,
  resonancePerfectThreshold: 0.80,
  resonanceRisePerSec: 2.8,
  resonanceFallPerSec: 1.2,
  perfectHoldBoost: 0.45,
  focusRadiusMul: 0.72,
  focusPullBoost: 0.55,
  focusDockBoost: 0.42,
  focusDrainPerSec: 0.36,
  focusRecoverPerSec: 0.20,
  strainBasePerSec: 0.055,
  strainLevelPerSec: 0.012,
  strainBreakPenalty: 0.06,
  strainMissPenalty: 0.18,
  strainDockRelief: 0.12,
  strainPerfectRelief: 0.05,
  speedLevelStep: 0.26,
  burstIntervalMinMs: 1600,
  burstIntervalMaxMs: 3400,
  burstLevelReductionMs: 140,
  burstDurationMinMs: 240,
  burstDurationMaxMs: 560,
  popupLifeMs: 820,
  screenFlashDecayPerSec: 3.0,

  // camera
  viewTiltX: -0.62,
  viewTiltY: 0.76,
  viewDrift: 0.08
};
