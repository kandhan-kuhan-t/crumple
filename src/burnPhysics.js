const FIXED_DT = 1 / 60;
const BURN_STEPS = 100;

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

export function createBurnSimulation({
  width,
  height,
  seed,
  emberCount = 90,
  burnSteps = BURN_STEPS,
}) {
  const random = createRandom(seed);
  const embers = Array.from({ length: emberCount }, (_, index) => ({
    ignition: Math.floor((index / emberCount) * burnSteps * 0.82 + random() * 10),
    x: (random() - 0.5) * width,
    y: -height * 0.5 + random() * height * 0.18,
    vx: (random() - 0.5) * 42,
    vy: 42 + random() * 95,
    life: 0.45 + random() * 0.7,
    age: 0,
    active: false,
  }));
  const state = {
    step: 0,
    progress: 0,
    burnLine: -height * 0.5,
    embers,
    complete: false,
  };

  return {
    state,
    fixedDt: FIXED_DT,
    step() {
      if (state.complete) return state;
      state.progress = Math.min(1, state.step / burnSteps);
      state.burnLine = -height * 0.5 + height * state.progress;
      for (const ember of embers) {
        if (!ember.active && state.step >= ember.ignition) ember.active = true;
        if (!ember.active || ember.age >= ember.life) continue;
        ember.age += FIXED_DT;
        ember.vx += Math.sin((state.step + ember.x) * 0.08) * 5 * FIXED_DT;
        ember.vy += 24 * FIXED_DT;
        ember.x += ember.vx * FIXED_DT;
        ember.y += ember.vy * FIXED_DT;
      }
      if (state.step >= burnSteps) state.complete = true;
      state.step += 1;
      return state;
    },
  };
}
