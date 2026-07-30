const FIXED_DT = 1 / 60;
const CRUMPLE_STEPS = 62;
const FLIGHT_STEPS = 58;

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

function addConstraint(constraints, a, b, positions, stiffness, plastic = false) {
  const ai = a * 3;
  const bi = b * 3;
  const dx = positions[bi] - positions[ai];
  const dy = positions[bi + 1] - positions[ai + 1];
  const dz = positions[bi + 2] - positions[ai + 2];
  constraints.push({ a, b, rest: Math.hypot(dx, dy, dz), stiffness, plastic });
}

export function createPaperSimulation({
  width,
  height,
  seed,
  destination,
  material = { stiffness: 1, crumple: 1 },
  columns = 14,
  rows = 14,
}) {
  const random = createRandom(seed);
  const count = columns * rows;
  const positions = new Float32Array(count * 3);
  const previous = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const constraints = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const vertex = row * columns + column;
      const position = vertex * 3;
      const u = column / (columns - 1);
      const v = row / (rows - 1);
      positions[position] = (u - 0.5) * width;
      positions[position + 1] = (0.5 - v) * height;
      positions[position + 2] = 0;
      previous[position] = positions[position];
      previous[position + 1] = positions[position + 1];
      previous[position + 2] = 0;
      uvs[vertex * 2] = u;
      uvs[vertex * 2 + 1] = 1 - v;
    }
  }

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const vertex = row * columns + column;
      if (column + 1 < columns) addConstraint(constraints, vertex, vertex + 1, positions, Math.min(1, 0.96 * material.stiffness));
      if (row + 1 < rows) addConstraint(constraints, vertex, vertex + columns, positions, Math.min(1, 0.96 * material.stiffness));
      if (column + 1 < columns && row + 1 < rows) {
        addConstraint(constraints, vertex, vertex + columns + 1, positions, Math.min(1, 0.78 * material.stiffness), true);
        addConstraint(constraints, vertex + 1, vertex + columns, positions, Math.min(1, 0.78 * material.stiffness), true);
      }
      if (column + 2 < columns) addConstraint(constraints, vertex, vertex + 2, positions, 0.22, true);
      if (row + 2 < rows) addConstraint(constraints, vertex, vertex + columns * 2, positions, 0.22, true);
    }
  }

  const indices = [];
  for (let row = 0; row < rows - 1; row += 1) {
    for (let column = 0; column < columns - 1; column += 1) {
      const a = row * columns + column;
      const b = a + 1;
      const c = a + columns;
      const d = c + 1;
      if ((row + column) % 2) indices.push(a, c, b, b, c, d);
      else indices.push(a, c, d, a, d, b);
    }
  }

  const impulses = Array.from({ length: count }, () => ({
    x: (random() - 0.5) * 0.8,
    y: (random() - 0.5) * 0.8,
    z: (random() - 0.5) * Math.min(width, height) * 0.12,
  }));
  const cageOffset = {
    x: (random() - 0.5) * width * 0.09,
    y: (random() - 0.5) * height * 0.09,
    z: (random() - 0.5) * Math.min(width, height) * 0.07,
  };
  const flightDuration = FLIGHT_STEPS * FIXED_DT;
  const gravity = 620 + random() * 160;
  const lateral = (random() - 0.5) * 150;
  const launch = {
    x: destination.x / flightDuration + lateral,
    y: (destination.y - 0.5 * gravity * flightDuration ** 2) / flightDuration,
    z: 150 + random() * 90,
  };
  const angularVelocity = {
    x: Math.PI * (1.4 + random() * 0.5),
    y: Math.PI * (2.1 + random() * 0.7),
    z: Math.PI * (1.2 + random() * 0.6) * (random() < 0.5 ? -1 : 1),
  };

  const state = {
    phase: 'crumple',
    step: 0,
    positions,
    previous,
    uvs,
    indices: new Uint16Array(indices),
    center: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    compactness: 1,
    arrived: false,
  };

  function solveConstraints(progress) {
    for (let iteration = 0; iteration < 7; iteration += 1) {
      for (const constraint of constraints) {
        const ai = constraint.a * 3;
        const bi = constraint.b * 3;
        const dx = positions[bi] - positions[ai];
        const dy = positions[bi + 1] - positions[ai + 1];
        const dz = positions[bi + 2] - positions[ai + 2];
        const distance = Math.hypot(dx, dy, dz) || 1;
        if (constraint.plastic && progress > 0.3 && Math.abs(distance - constraint.rest) > constraint.rest * 0.24) {
          constraint.rest += (distance - constraint.rest) * 0.025;
        }
        const correction = ((distance - constraint.rest) / distance) * constraint.stiffness * 0.5;
        positions[ai] += dx * correction;
        positions[ai + 1] += dy * correction;
        positions[ai + 2] += dz * correction;
        positions[bi] -= dx * correction;
        positions[bi + 1] -= dy * correction;
        positions[bi + 2] -= dz * correction;
      }
    }
  }

  function solveSelfContact() {
    const thickness = Math.min(width / columns, height / rows) * 0.38;
    for (let a = 0; a < count; a += 1) {
      const aRow = Math.floor(a / columns);
      const aColumn = a % columns;
      const ai = a * 3;
      for (let b = a + 1; b < count; b += 1) {
        const bRow = Math.floor(b / columns);
        const bColumn = b % columns;
        if (Math.abs(aRow - bRow) <= 2 && Math.abs(aColumn - bColumn) <= 2) continue;
        const bi = b * 3;
        const dx = positions[bi] - positions[ai];
        const dy = positions[bi + 1] - positions[ai + 1];
        const dz = positions[bi + 2] - positions[ai + 2];
        const distance = Math.hypot(dx, dy, dz) || 0.0001;
        if (distance >= thickness) continue;
        const correction = (thickness - distance) / distance * 0.42;
        positions[ai] -= dx * correction;
        positions[ai + 1] -= dy * correction;
        positions[ai + 2] -= dz * correction;
        positions[bi] += dx * correction;
        positions[bi + 1] += dy * correction;
        positions[bi + 2] += dz * correction;
      }
    }
  }

  function stepCrumple() {
    const progress = Math.min(1, state.step / CRUMPLE_STEPS);
    const eased = 1 - (1 - progress) ** 3;
    const compression = 0.52 + material.crumple * 0.34;
    const radius = Math.max(
      Math.min(width, height) * 0.12,
      Math.hypot(width, height) * 0.58 * (1 - eased * compression),
    );

    for (let vertex = 0; vertex < count; vertex += 1) {
      const index = vertex * 3;
      const u = uvs[vertex * 2];
      const v = uvs[vertex * 2 + 1];
      const edge = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2;
      const px = positions[index];
      const py = positions[index + 1];
      const pz = positions[index + 2];
      const vx = (px - previous[index]) * 0.76;
      const vy = (py - previous[index + 1]) * 0.76;
      const vz = (pz - previous[index + 2]) * 0.72;
      previous[index] = px;
      previous[index + 1] = py;
      previous[index + 2] = pz;
      const pull = (0.014 + edge * 0.027) * (0.35 + eased);
      positions[index] += vx + (cageOffset.x - px) * pull + impulses[vertex].x;
      positions[index + 1] += vy + (cageOffset.y - py) * pull + impulses[vertex].y;
      positions[index + 2] += vz + (cageOffset.z - pz) * pull + impulses[vertex].z * (0.018 + eased * 0.05);
      const dx = positions[index] - cageOffset.x;
      const dy = positions[index + 1] - cageOffset.y;
      const dz = positions[index + 2] - cageOffset.z;
      const distance = Math.hypot(dx, dy, dz) || 1;
      if (distance > radius) {
        const scale = radius / distance;
        positions[index] = cageOffset.x + dx * scale;
        positions[index + 1] = cageOffset.y + dy * scale;
        positions[index + 2] = cageOffset.z + dz * scale;
      }
    }
    solveConstraints(progress);
    if (progress > 0.22) {
      solveSelfContact();
      solveConstraints(progress);
    }
    state.compactness = radius / (Math.hypot(width, height) * 0.58);

    if (state.step >= CRUMPLE_STEPS) {
      let x = 0;
      let y = 0;
      let z = 0;
      for (let vertex = 0; vertex < count; vertex += 1) {
        x += positions[vertex * 3];
        y += positions[vertex * 3 + 1];
        z += positions[vertex * 3 + 2];
      }
      x /= count;
      y /= count;
      z /= count;
      for (let vertex = 0; vertex < count; vertex += 1) {
        positions[vertex * 3] -= x;
        positions[vertex * 3 + 1] -= y;
        positions[vertex * 3 + 2] -= z;
      }
      state.phase = 'flight';
      state.step = 0;
    }
  }

  function stepFlight() {
    const time = state.step * FIXED_DT;
    const progress = Math.min(1, state.step / FLIGHT_STEPS);
    state.center.x = launch.x * time - lateral * time * progress;
    state.center.y = launch.y * time + 0.5 * gravity * time ** 2;
    state.center.z = launch.z * Math.sin(Math.PI * progress);
    state.rotation.x = progress * angularVelocity.x;
    state.rotation.y = progress * angularVelocity.y;
    state.rotation.z = progress * angularVelocity.z;
    if (progress > 0.84) {
      const homing = (progress - 0.84) / 0.16;
      state.center.x += (destination.x - state.center.x) * homing;
      state.center.y += (destination.y - state.center.y) * homing;
    }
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
      if (state.phase === 'crumple') stepCrumple();
      else stepFlight();
      state.step += 1;
      return state;
    },
  };
}
