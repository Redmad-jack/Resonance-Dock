const ST = {
  cubeSize: 0,
  step: 0,

  pts: [],
  links: [],

  anchors: [],
  bottomGateRadius: 0,

  simOn: true,

  sim: {
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    t: 1000,
    burstUntil: 0,
    nextBurstAt: 0
  },

  mouse: { x: 0, y: 0, z: 0 },

  resonance: {
    active: false,
    value: 0,
    decay: 0,
    perfectWindow: 0
  },

  game: {
    phase: 'title',
    score: 0,
    bestScore: 0,
    combo: 0,
    timeLeftMs: CFG.gameDurationMs,
    strain: 0.12,
    focus: 1,
    focusHeld: false,
    activeAnchor: 4,
    anchorDeadline: 0,
    level: 0,
    docks: 0,
    dockHoldMs: 0,
    feedback: '',
    feedbackKind: 'info',
    feedbackUntil: 0,
    flash: 0,
    flashHue: CFG.glowHue,
    failReason: '',
    popups: [],
    wasResonating: false,
    resonanceMs: 0,
    lastTickSecond: -1,
    titlePulseAt: 0,
    button: { x: 0, y: 0, w: 0, h: 0 }
  },

  audio: {
    enabled: false
  }
};
