import { describe, expect, it } from 'vitest';
import { archivedNoteCrumpleStyle } from './archivedNoteCrumple';

describe('archivedNoteCrumpleStyle', () => {
  it('returns deterministic crumple variables for a note id', () => {
    expect(archivedNoteCrumpleStyle('archive-two')).toEqual(archivedNoteCrumpleStyle('archive-two'));
  });

  it('varies crease angles between different archived notes', () => {
    const first = archivedNoteCrumpleStyle('archive-one');
    const second = archivedNoteCrumpleStyle('archive-two');
    expect(first['--archive-crumple-crease-a']).not.toBe(second['--archive-crumple-crease-a']);
    expect(first['--archive-crumple-crease-b']).not.toMatch(second['--archive-crumple-crease-b']);
  });
});
