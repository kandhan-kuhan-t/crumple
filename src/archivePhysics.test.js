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

  it('lets material families change deformation without changing the destination', () => {
    const simulate = (material) => {
      const simulation = createPaperSimulation({
        width: 300,
        height: 240,
        seed: 'family',
        destination: { x: 1120, y: 690 },
        material,
      });
      while (simulation.state.phase === 'crumple') simulation.step();
      return simulation;
    };
    const paper = simulate({ stiffness: 1, crumple: 1 });
    const rigid = simulate({ stiffness: 1.42, crumple: 0.38 });
    expect(rigid.state.compactness).toBeGreaterThan(paper.state.compactness);
    expect([...rigid.state.positions]).not.toEqual([...paper.state.positions]);
  });
});
