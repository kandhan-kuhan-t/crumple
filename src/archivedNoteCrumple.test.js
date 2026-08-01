import { describe, expect, it } from 'vitest';
import {
  archivedNoteCrumpleStyle,
  archivedNoteCrumpleWarpScale,
  crumpleFilterIds,
  crumpleSeed,
} from './archivedNoteCrumple.jsx';

describe('archivedNoteCrumple', () => {
  it('returns deterministic shade texture variables for a note id', () => {
    expect(archivedNoteCrumpleStyle('archive-two')).toEqual(archivedNoteCrumpleStyle('archive-two'));
  });

  it('varies warp strength and shade texture between different archived notes', () => {
    const first = archivedNoteCrumpleStyle('archive-one');
    const second = archivedNoteCrumpleStyle('archive-two');
    expect(first['--archive-crumple-shade']).not.toMatch(second['--archive-crumple-shade']);
    expect(archivedNoteCrumpleWarpScale('archive-one')).not.toBe(archivedNoteCrumpleWarpScale('archive-two'));
  });

  it('creates stable filter ids and seeds from note ids', () => {
    expect(crumpleSeed('archive-two')).toBe(crumpleSeed('archive-two'));
    expect(crumpleFilterIds('archive-two')).toEqual({
      warp: 'archived-crumple-warp-archive-two',
      shade: 'archived-crumple-shade-archive-two',
    });
  });
});
