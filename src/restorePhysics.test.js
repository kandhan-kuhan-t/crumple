import { describe, expect, it } from 'vitest';
import { createRestoreSimulation } from './restorePhysics';

function run(seed) {
  const simulation = createRestoreSimulation({
    width: 300,
    height: 240,
    seed,
    destination: { x: 330, y: -410 },
  });
  let foldedWidth = 0;
  for (let step = 0; step < 140 && !simulation.state.arrived; step += 1) {
    simulation.step();
    if (simulation.state.phase === 'flight' && foldedWidth === 0) {
      const xs = [...simulation.state.positions].filter((_, index) => index % 3 === 0);
      foldedWidth = Math.max(...xs) - Math.min(...xs);
    }
  }
  return { simulation, foldedWidth };
}

describe('restore paper-rocket physics', () => {
  it('is deterministic and reaches the measured top-navigation destination', () => {
    const first = run('restore-note-42');
    const second = run('restore-note-42');
    expect([...first.simulation.state.positions]).toEqual([...second.simulation.state.positions]);
    expect(first.simulation.state.arrived).toBe(true);
    expect(first.simulation.state.center).toMatchObject({ x: 330, y: -410, z: 0 });
    const expectedHeading = Math.atan2(-330, -410);
    expect(Math.abs(first.simulation.state.heading - expectedHeading)).toBeLessThan(0.45);
  });

  it('keeps one finite connected sheet and folds it narrower before launch', () => {
    const { simulation, foldedWidth } = run('another-restore');
    expect([...simulation.state.positions].every(Number.isFinite)).toBe(true);
    expect(simulation.state.indices.length).toBeGreaterThan(1000);
    expect(foldedWidth).toBeLessThan(220);
    expect(foldedWidth).toBeGreaterThan(150);
    expect(simulation.state.silhouette.nose.x).toBe(0);
    expect(simulation.state.silhouette.leftWingtip.x)
      .toBe(-simulation.state.silhouette.rightWingtip.x);
    expect(Math.abs(simulation.state.silhouette.leftWingtip.x))
      .toBeGreaterThan(simulation.state.silhouette.keelHalfWidth * 6);
    expect(simulation.state.foldProgress).toBe(1);
  });

  it('keeps the pointed nose aligned with the instantaneous flight direction', () => {
    const simulation = createRestoreSimulation({
      width: 300,
      height: 240,
      seed: 'heading',
      destination: { x: 330, y: -410 },
    });
    while (simulation.state.phase === 'fold') simulation.step();
    simulation.step();
    const before = { ...simulation.state.center };
    simulation.step();
    const dx = simulation.state.center.x - before.x;
    const dy = simulation.state.center.y - before.y;
    expect(simulation.state.heading).toBeCloseTo(Math.atan2(-dx, dy), 6);
    expect(Math.abs(simulation.state.rotation.z - simulation.state.heading)).toBeLessThan(0.11);
  });

  it('lets rigid families resist the paper fold', () => {
    const foldedWidth = (material) => {
      const simulation = createRestoreSimulation({
        width: 300,
        height: 240,
        seed: 'material-fold',
        destination: { x: 330, y: -410 },
        material,
      });
      while (simulation.state.phase === 'fold') simulation.step();
      const xs = [...simulation.state.positions].filter((_, index) => index % 3 === 0);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(foldedWidth({ stiffness: 1.42, fold: 0.34 }))
      .toBeGreaterThan(foldedWidth({ stiffness: 1, fold: 1 }));
  });
});
