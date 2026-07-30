import { describe, expect, it } from 'vitest';
import { createBurnSimulation } from './burnPhysics';

function run(seed) {
  const simulation = createBurnSimulation({ width: 300, height: 240, seed });
  while (!simulation.state.complete) simulation.step();
  return simulation.state;
}

describe('permanent-delete burn physics', () => {
  it('is deterministic and consumes the full paper sheet', () => {
    const first = run('burn-note-42');
    const second = run('burn-note-42');
    expect(first.embers).toEqual(second.embers);
    expect(first.progress).toBe(1);
    expect(first.burnLine).toBe(120);
  });

  it('keeps finite buoyant ember trajectories', () => {
    const state = run('embers');
    expect(state.embers.every((ember) => (
      [ember.x, ember.y, ember.vx, ember.vy, ember.age].every(Number.isFinite)
    ))).toBe(true);
    expect(state.embers.some((ember) => ember.y > -80)).toBe(true);
  });

  it('honors a material family burn duration and ember count', () => {
    const simulation = createBurnSimulation({
      width: 300,
      height: 240,
      seed: 'glass',
      emberCount: 16,
      burnSteps: 82,
    });
    while (!simulation.state.complete) simulation.step();
    expect(simulation.state.embers).toHaveLength(16);
    expect(simulation.state.step).toBe(83);
    expect(simulation.state.progress).toBe(1);
  });
});
