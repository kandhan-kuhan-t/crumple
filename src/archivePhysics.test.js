import { describe, expect, it } from 'vitest';
import { createPaperSimulation } from './archivePhysics';

function run(seed) {
  const simulation = createPaperSimulation({
    width: 300,
    height: 240,
    seed,
    destination: { x: 1120, y: 690 },
  });
  const compactness = [];
  for (let step = 0; step < 140 && !simulation.state.arrived; step += 1) {
    simulation.step();
    compactness.push(simulation.state.compactness);
  }
  return { simulation, compactness };
}

describe('archive paper physics', () => {
  it('is deterministic for a fixed seed and reaches the measured destination', () => {
    const first = run('note-42');
    const second = run('note-42');
    expect([...first.simulation.state.positions]).toEqual([...second.simulation.state.positions]);
    expect(first.simulation.state.arrived).toBe(true);
    expect(first.simulation.state.center).toMatchObject({ x: 1120, y: 690, z: 0 });
  });

  it('keeps the mesh finite and compacts one connected sheet before flight', () => {
    const { simulation, compactness } = run('another-note');
    expect([...simulation.state.positions].every(Number.isFinite)).toBe(true);
    expect(compactness.at(0)).toBeGreaterThan(compactness[61]);
    expect(simulation.state.indices.length).toBeGreaterThan(900);
  });
});
