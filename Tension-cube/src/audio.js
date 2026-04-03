let AUD = {
  baseNoise: null,
  baseFilter: null,
  simOsc: null,
  mouseOsc: null,
  accentOsc: null,
  accentEnv: null,
  tickOsc: null,
  tickEnv: null,
  failOsc: null,
  failEnv: null,
  overOsc: null,
  overEnv: null,

  started: false
};

function audioInit() {
  if (AUD.started) return;

  userStartAudio();
  AUD.started = true;
  ST.audio.enabled = true;

  AUD.baseNoise = new p5.Noise('pink');
  AUD.baseFilter = new p5.LowPass();
  AUD.baseNoise.disconnect();
  AUD.baseNoise.connect(AUD.baseFilter);
  AUD.baseFilter.freq(180);
  AUD.baseFilter.res(10);
  AUD.baseNoise.amp(0.03, 1.5);
  AUD.baseNoise.start();

  AUD.simOsc = new p5.Oscillator('sine');
  AUD.simOsc.amp(0);
  AUD.simOsc.start();

  AUD.mouseOsc = new p5.Oscillator('triangle');
  AUD.mouseOsc.amp(0);
  AUD.mouseOsc.start();

  AUD.accentOsc = new p5.Oscillator('sawtooth');
  AUD.accentEnv = new p5.Envelope();
  AUD.accentEnv.setADSR(0.01, 0.18, 0.0, 0.7);
  AUD.accentEnv.setRange(0.16, 0.0);
  AUD.accentOsc.amp(AUD.accentEnv);
  AUD.accentOsc.start();

  AUD.tickOsc = new p5.Oscillator('square');
  AUD.tickEnv = new p5.Envelope();
  AUD.tickEnv.setADSR(0.001, 0.08, 0.0, 0.14);
  AUD.tickEnv.setRange(0.08, 0.0);
  AUD.tickOsc.amp(AUD.tickEnv);
  AUD.tickOsc.start();

  AUD.failOsc = new p5.Oscillator('triangle');
  AUD.failEnv = new p5.Envelope();
  AUD.failEnv.setADSR(0.005, 0.14, 0.0, 0.28);
  AUD.failEnv.setRange(0.12, 0.0);
  AUD.failOsc.amp(AUD.failEnv);
  AUD.failOsc.start();

  AUD.overOsc = new p5.Oscillator('sine');
  AUD.overEnv = new p5.Envelope();
  AUD.overEnv.setADSR(0.02, 0.3, 0.0, 0.7);
  AUD.overEnv.setRange(0.16, 0.0);
  AUD.overOsc.amp(AUD.overEnv);
  AUD.overOsc.start();
}

function audioUpdatePerFrame() {
  if (!ST.audio.enabled) return;

  const t = millis() * 0.001;
  const phaseMix = ST.game.phase === 'play' ? 1 : 0.55;
  const breath = 0.5 + 0.5 * sin(t * 0.35);
  const baseAmp = (0.015 + breath * 0.018 + ST.resonance.value * 0.012) * (0.65 + phaseMix * 0.35);
  AUD.baseNoise.amp(baseAmp, 0.18);
  AUD.baseFilter.freq(150 + ST.resonance.value * 520 + (1 - ST.game.strain) * 40, 0.12);

  const sv = sqrt(ST.sim.vx**2 + ST.sim.vy**2 + ST.sim.vz**2);
  const simF = 110 + sv * 60 + ST.game.level * 18;
  const simA = constrain(0.006 + sv * 0.012, 0, 0.08) * phaseMix;

  AUD.simOsc.freq(simF, 0.08);
  AUD.simOsc.amp(simA, 0.12);

  const mv = ST._mouseVel || 0;
  const mouseF = 150 + mv * 90 + currentFocusMix() * 50;
  const mouseA = constrain(0.004 + mv * 0.013 + ST.resonance.value * 0.012, 0, 0.09) * phaseMix;

  AUD.mouseOsc.freq(mouseF, 0.08);
  AUD.mouseOsc.amp(mouseA, 0.12);
}

function audioTriggerDock(perfect) {
  if (!ST.audio.enabled) return;
  AUD.accentOsc.freq(random(perfect ? 860 : 720, perfect ? 1040 : 920));
  AUD.accentEnv.play();
}

function audioTriggerTick(secondsLeft) {
  if (!ST.audio.enabled) return;
  AUD.tickOsc.freq(360 + secondsLeft * 18);
  AUD.tickEnv.play();
}

function audioTriggerFail(kind) {
  if (!ST.audio.enabled) return;
  AUD.failOsc.freq(kind === 'miss' ? 210 : 280);
  AUD.failEnv.play();
}

function audioTriggerGameOver() {
  if (!ST.audio.enabled) return;
  AUD.overOsc.freq(140);
  AUD.overEnv.play();
}
