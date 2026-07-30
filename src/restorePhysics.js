const FIXED_DT = 1 / 60;
const FOLD_STEPS = 54;
const FLIGHT_STEPS = 64;

function hashSeed(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandom(seed) {
  let state = hashSeed(seed) || 1;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function addConstraint(constraints, a, b, positions, stiffness) {
  const ai = a * 3;
  const bi = b * 3;
  constraints.push({
    a,
    b,
    rest: Math.hypot(
      positions[bi] - positions[ai],
      positions[bi + 1] - positions[ai + 1],
      positions[bi + 2] - positions[ai + 2],
    ),
    stiffness,
  });
}

export function createRestoreSimulation({
  width,
  height,
  seed,
  destination,
  material = { stiffness: 1, fold: 1 },
  columns = 15,
  rows = 15,
}) {
  const random = createRandom(seed);
  const count = columns * rows;
  const positions = new Float32Array(count * 3);
  const previous = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const targets = new Float32Array(count * 3);
  const constraints = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const vertex = row * columns + column;
      const index = vertex * 3;
      const u = column / (columns - 1);
      const v = 1 - row / (rows - 1);
      positions[index] = (u - 0.5) * width;
      positions[index + 1] = (v - 0.5) * height;
      previous[index] = positions[index];
      previous[index + 1] = positions[index + 1];
      uvs[vertex * 2] = u;
      uvs[vertex * 2 + 1] = v;

      const side = u < 0.5 ? -1 : 1;
      const distanceFromFold = Math.abs(u - 0.5) * 2;
      const wingSpan = width * (1 - v) * 0.43;
      targets[index] = side * distanceFromFold * wingSpan;
      targets[index + 1] = (v - 0.5) * height * 0.92;
      targets[index + 2] = (1 - distanceFromFold) * width * 0.085
        - distanceFromFold * width * 0.012;
    }
  }
  previous.set(positions);

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const vertex = row * columns + column;
      if (column + 1 < columns) addConstraint(constraints, vertex, vertex + 1, positions, Math.min(0.9, 0.38 * material.stiffness));
      if (row + 1 < rows) addConstraint(constraints, vertex, vertex + columns, positions, Math.min(0.9, 0.38 * material.stiffness));
      if (column + 1 < columns && row + 1 < rows) {
        addConstraint(constraints, vertex, vertex + columns + 1, positions, Math.min(0.7, 0.22 * material.stiffness));
        addConstraint(constraints, vertex + 1, vertex + columns, positions, Math.min(0.7, 0.22 * material.stiffness));
      }
    }
  }

  const indices = [];
  for (let row = 0; row < rows - 1; row += 1) {
    for (let column = 0; column < columns - 1; column += 1) {
      const a = row * columns + column;
      const b = a + 1;
      const c = a + columns;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  const flightDuration = FLIGHT_STEPS * FIXED_DT;
  const gravity = 360 + random() * 80;
  const drift = (random() - 0.5) * 80;
  const launch = {
    x: destination.x / flightDuration + drift,
    y: (destination.y - 0.5 * gravity * flightDuration ** 2) / flightDuration,
    z: 190 + random() * 70,
  };
  const state = {
    phase: 'fold',
    step: 0,
    positions,
    uvs,
    indices: new Uint16Array(indices),
    center: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    heading: 0,
    foldProgress: 0,
    silhouette: {
      nose: { x: 0, y: height * 0.46 },
      leftWingtip: { x: -width * 0.46, y: -height * 0.32 },
      rightWingtip: { x: width * 0.46, y: -height * 0.32 },
      keelHalfWidth: width * 0.055,
    },
    arrived: false,
  };

  function solveConstraints(progress) {
    for (let iteration = 0; iteration < 5; iteration += 1) {
      for (const constraint of constraints) {
        const ai = constraint.a * 3;
        const bi = constraint.b * 3;
        const dx = positions[bi] - positions[ai];
        const dy = positions[bi + 1] - positions[ai + 1];
        const dz = positions[bi + 2] - positions[ai + 2];
        const distance = Math.hypot(dx, dy, dz) || 1;
        const foldedRest = constraint.rest * (1 - progress * 0.46 * material.fold);
        const correction = ((distance - foldedRest) / distance) * constraint.stiffness * 0.5;
        positions[ai] += dx * correction;
        positions[ai + 1] += dy * correction;
        positions[ai + 2] += dz * correction;
        positions[bi] -= dx * correction;
        positions[bi + 1] -= dy * correction;
        positions[bi + 2] -= dz * correction;
      }
    }
  }

  function stepFold() {
    const progress = Math.min(1, state.step / FOLD_STEPS);
    const eased = progress * progress * (3 - 2 * progress);
    const cornerFold = Math.min(1, eased / 0.38);
    const dartFold = Math.max(0, Math.min(1, (eased - 0.24) / 0.44));
    const wingFold = Math.max(0, Math.min(1, (eased - 0.56) / 0.44));
    for (let vertex = 0; vertex < count; vertex += 1) {
      const index = vertex * 3;
      const u = uvs[vertex * 2];
      const v = uvs[vertex * 2 + 1];
      const side = u < 0.5 ? -1 : 1;
      const distanceFromFold = Math.abs(u - 0.5) * 2;
      const px = positions[index];
      const py = positions[index + 1];
      const pz = positions[index + 2];
      const vx = (px - previous[index]) * 0.56;
      const vy = (py - previous[index + 1]) * 0.56;
      const vz = (pz - previous[index + 2]) * 0.5;
      previous[index] = px;
      previous[index + 1] = py;
      previous[index + 2] = pz;
      const cornerRegion = Math.max(0, v - (1 - distanceFromFold) * 0.48) / 0.52;
      const cornerX = side * Math.min(
        Math.abs((u - 0.5) * width),
        (1 - v) * width * 0.52,
      );
      const dartX = cornerX * (1 - dartFold * (0.56 + v * 0.24));
      const stagedX = px
        + (cornerX - px) * cornerFold * cornerRegion
        + (dartX - px) * dartFold * (1 - cornerRegion * 0.25);
      const finalPull = wingFold * (0.09 + wingFold * 0.13) * material.fold;
      positions[index] += vx + (stagedX - px) * 0.075 + (targets[index] - px) * finalPull;
      positions[index + 1] += vy + (targets[index + 1] - py) * (0.035 + eased * 0.12);
      const keel = (1 - distanceFromFold) * width * 0.085;
      const stagedZ = keel * dartFold - distanceFromFold * width * 0.012 * wingFold;
      positions[index + 2] += vz + (stagedZ - pz) * 0.08 + (targets[index + 2] - pz) * finalPull;
    }
    solveConstraints(eased);
    state.foldProgress = eased;
    if (state.step >= FOLD_STEPS) {
      state.phase = 'flight';
      state.step = 0;
    }
  }

  function stepFlight() {
    const previousX = state.center.x;
    const previousY = state.center.y;
    const time = state.step * FIXED_DT;
    const progress = Math.min(1, state.step / FLIGHT_STEPS);
    state.center.x = launch.x * time - drift * time * progress;
    state.center.y = launch.y * time + 0.5 * gravity * time ** 2;
    state.center.z = launch.z * Math.sin(Math.PI * progress);
    if (progress > 0.8) {
      const homing = (progress - 0.8) / 0.2;
      state.center.x += (destination.x - state.center.x) * homing;
      state.center.y += (destination.y - state.center.y) * homing;
    }
    const dx = state.center.x - previousX;
    const dy = state.center.y - previousY;
    if (Math.hypot(dx, dy) > 0.001) {
      state.heading = Math.atan2(-dx, dy);
    }
    const bank = Math.sin(progress * Math.PI) * 0.1 * (destination.x < 0 ? -1 : 1);
    state.rotation.x = Math.sin(progress * Math.PI) * 0.16;
    state.rotation.y = Math.sin(progress * Math.PI * 2) * 0.08;
    state.rotation.z = state.heading + bank;
    if (state.step >= FLIGHT_STEPS) {
      state.center.x = destination.x;
      state.center.y = destination.y;
      state.center.z = 0;
      state.arrived = true;
    }
  }

  return {
    state,
    fixedDt: FIXED_DT,
    step() {
      if (state.arrived) return state;
      if (state.phase === 'fold') stepFold();
      else stepFlight();
      state.step += 1;
      return state;
    },
  };
}
