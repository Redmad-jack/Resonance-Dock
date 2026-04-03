function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(1);
  colorMode(HSB, 360, 100, 100, 100);

  ST.cubeSize = min(width, height) * 0.72;
  ST.step = ST.cubeSize / (CFG.N - 1);
  ST.bottomGateRadius = ST.step * 1.25;

  initCube();
  initBottomAnchors3x3();
  resetSim();
  initGame();
}

function draw() {
  background(0, 0, CFG.bgV + ST.game.flash * 6, 100);

  const half = ST.cubeSize / 2;

  const mx = constrain(map(mouseX, 0, width, -half, half), -half, half);
  const my = constrain(map(mouseY, 0, height, -half, half), -half, half);
  const mz = 0;
  const dt = min(deltaTime || 16.666, 33);

  if (ST._prevMouse) {
    const dv = dist3(mx, my, mz, ST._prevMouse.x, ST._prevMouse.y, ST._prevMouse.z);
    ST._mouseVel = lerp(ST._mouseVel || 0, dv * 0.08, 0.25);
  }
  ST._prevMouse = { x: mx, y: my, z: mz };

  ST.mouse.x = mx; ST.mouse.y = my; ST.mouse.z = mz;

  updateSim(dt);
  updateResonance(dt);
  updateGame(dt);

  const srcMid = midpointSimMouse();
  const srcBottom = { x: srcMid.x, y: +half, z: srcMid.z };
  const gate = bottomGateAmountXZ(srcBottom.x, srcBottom.z);

  updatePhysics3D(srcMid, srcBottom, gate);
  solveConstraints3D();

  renderScene(srcMid, srcBottom, gate);
  renderHUD();
  audioUpdatePerFrame();
}

function mousePressed() {
  audioInit();
  if (ST.game.phase !== 'play' && pointInButton(mouseX, mouseY)) resetRun();
}

function keyPressed() {
  if (keyCode === 32) {
    handleFocus(true);
    return false;
  }
  if (key === 'r' || key === 'R') resetRun();
  if (keyCode === ENTER && ST.game.phase !== 'play') resetRun();
  if (keyCode === ESCAPE && ST.game.phase === 'play') {
    ST.game.phase = 'title';
    ST.game.focusHeld = false;
    ST.game.dockHoldMs = 0;
    ST.game.feedback = '';
    ST.game.titlePulseAt = millis() + 1400;
    setNextAnchor(true);
    updateCursorMode();
  }
}

function keyReleased() {
  if (keyCode === 32) {
    handleFocus(false);
    return false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  ST.cubeSize = min(width, height) * 0.72;
  ST.step = ST.cubeSize / (CFG.N - 1);
  ST.bottomGateRadius = ST.step * 1.25;

  initCube();
  initBottomAnchors3x3();
  resetSim();
  resetResonance();
  ST.game.titlePulseAt = millis() + 1400;
}
