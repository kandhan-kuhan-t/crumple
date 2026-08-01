import { describe, expect, it } from 'vitest';
import {
  archivedNoteCrumpleWarpScale,
  crumpleFilterId,
  crumpleSeed,
} from './archivedNoteCrumple.jsx';

describe('archivedNoteCrumple', () => {
  it('creates stable filter ids and seeds from note ids', () => {
    expect(crumpleSeed('archive-two')).toBe(crumpleSeed('archive-two'));
    expect(crumpleFilterId('archive-two')).toBe('archived-crumple-warp-archive-two');
  });

  it('varies warp strength between different archived notes', () => {
    expect(archivedNoteCrumpleWarpScale('archive-one')).not.toBe(archivedNoteCrumpleWarpScale('archive-two'));
  });
});
