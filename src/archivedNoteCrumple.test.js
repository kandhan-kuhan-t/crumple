import { describe, expect, it } from 'vitest';
import { archivedNoteCrumpleStyle } from './archivedNoteCrumple';

describe('archivedNoteCrumpleStyle', () => {
  it('returns deterministic crumple variables for a note id', () => {
    expect(archivedNoteCrumpleStyle('archive-two')).toEqual(archivedNoteCrumpleStyle('archive-two'));
  });

  it('varies rotation and clip-path between different archived notes', () => {
    const first = archivedNoteCrumpleStyle('archive-one');
    const second = archivedNoteCrumpleStyle('archive-two');
    expect(first['--archive-crumple-transform']).not.toBe(second['--archive-crumple-transform']);
    expect(first['--archive-crumple-clip']).not.toMatch(second['--archive-crumple-clip']);
  });
});
