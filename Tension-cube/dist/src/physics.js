function initCube() {
  ST.pts = [];
  ST.links = [];

  const half = ST.cubeSize / 2;
  const step = ST.step;
  const N = CFG.N;

  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < N; k++) {
        const x = -half + i * step;
        const y = -half + j * step;
        const z = -half + k * step;
        ST.pts.push(new P3(x, y, z));
      }
    }
  }

  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < N; k++) {
        const p = getP(i, j, k);
        if (i < N - 1) ST.links.push(new Link3(p, getP(i + 1, j, k), step));
        if (j < N - 1) ST.links.push(new Link3(p, getP(i, j + 1, k), step));
        if (k < N - 1) ST.links.push(new Link3(p, getP(i, j, k + 1), step));
      }
    }
  }
}

function updatePhysics3D(srcMid, srcBottom, gate) {
  const half = ST.cubeSize / 2;
  const influenceRadius = currentInfluenceRadius();
  const focusMix = currentFocusMix();
  const resonanceBoost = 0.35 + ST.resonance.value * 0.9;

  for (const p of ST.pts) {
    const vx = (p.x - p.ox) * 0.986;
    const vy = (p.y - p.oy) * 0.986;
    const vz = (p.z - p.oz) * 0.986;

    let fx = 0, fy = 0, fz = 0;

    applyPush(p, srcMid, influenceRadius, CFG.presenceStrength * resonanceBoost, (f) => {
      fx += f.x; fy += f.y; fz += f.z;
    });

    if (gate > 0.001) {
      const dockStrength = CFG.bottomPresenceStrength * (0.85 + ST.resonance.value * 0.7 + focusMix * 0.25);
      applyPush(p, srcBottom, influenceRadius * 0.95, dockStrength * gate, (f) => {
        fx += f.x; fy += f.y; fz += f.z;
      });
    }

    applyPush(p, ST.sim, influenceRadius * 0.85, (0.22 + ST.resonance.value * 0.7) * CFG.presenceStrength, (f) => {
      fx += f.x; fy += f.y; fz += f.z;
    });
    applyPush(p, ST.mouse, influenceRadius * 0.76, (0.12 + focusMix * 0.35) * CFG.presenceStrength, (f) => {
      fx += f.x; fy += f.y; fz += f.z;
    });

    const ef = edgeFactor3(p.hx, p.hy, p.hz, half);
    const stressLoosen = lerp(1, 0.84, ST.game.strain * 0.7);
    const k = (CFG.anchorBase + CFG.anchorExtra * pow(ef, 1.6)) * stressLoosen;
    fx += (p.hx - p.x) * k;
    fy += (p.hy - p.y) * k;
    fz += (p.hz - p.z) * k;

    let nxp = p.x + vx + fx;
    let nyp = p.y + vy + fy;
    let nzp = p.z + vz + fz;

    const cvx = nxp - p.x, cvy = nyp - p.y, cvz = nzp - p.z;
    const vmag = sqrt(cvx*cvx + cvy*cvy + cvz*cvz);
    if (vmag > CFG.maxVel) {
      const s = CFG.maxVel / vmag;
      nxp = p.x + cvx * s;
      nyp = p.y + cvy * s;
      nzp = p.z + cvz * s;
    }

    p.ox = p.x; p.oy = p.y; p.oz = p.z;
    p.x = nxp;  p.y = nyp;  p.z = nzp;

    p.x = constrain(p.x, -half * 1.45, half * 1.45);
    p.y = constrain(p.y, -half * 1.45, half * 1.45);
    p.z = constrain(p.z, -half * 1.45, half * 1.45);
  }
}

function applyPush(p, src, radius, strengthScale, addForce) {
  const dx = p.x - src.x;
  const dy = p.y - src.y;
  const dz = p.z - src.z;
  const d = sqrt(dx*dx + dy*dy + dz*dz);

  if (d < radius && d > 0.001) {
    let u = 1 - d / radius;
    u = u * u * (3 - 2 * u);

    const nx = dx / d, ny = dy / d, nz = dz / d;
    const strength = u * 78 * strengthScale * CFG.pushStrength;

    addForce({ x: nx * strength, y: ny * strength, z: nz * strength });
  }
}

function solveConstraints3D() {
  for (let i = 0; i < CFG.iterations; i++) {
    for (const l of ST.links) l.constrain(CFG.stiffness);
  }
}

function getP(i, j, k) {
  const N = CFG.N;
  return ST.pts[(i * N + j) * N + k];
}

function edgeFactor3(hx, hy, hz, half) {
  const d = min(half - abs(hx), half - abs(hy), half - abs(hz));
  return constrain(1 - d / half, 0, 1);
}

class P3 {
  constructor(x, y, z) {
    this.x = x; this.y = y; this.z = z;
    this.ox = x; this.oy = y; this.oz = z;
    this.hx = x; this.hy = y; this.hz = z;
  }
}

class Link3 {
  constructor(a, b, rest) {
    this.a = a; this.b = b; this.rest = rest;
  }
  constrain(k) {
    const dx = this.b.x - this.a.x;
    const dy = this.b.y - this.a.y;
    const dz = this.b.z - this.a.z;
    const d = sqrt(dx*dx + dy*dy + dz*dz);
    if (d < 0.0001) return;
    const diff = (this.rest - d) / d * 0.5 * k;
    this.a.x -= dx * diff;
    this.a.y -= dy * diff;
    this.a.z -= dz * diff;
    this.b.x += dx * diff;
    this.b.y += dy * diff;
    this.b.z += dz * diff;
  }
  tension() {
    const dx = this.b.x - this.a.x;
    const dy = this.b.y - this.a.y;
    const dz = this.b.z - this.a.z;
    const d = sqrt(dx*dx + dy*dy + dz*dz);
    return abs(d - this.rest) / this.rest;
  }
}
