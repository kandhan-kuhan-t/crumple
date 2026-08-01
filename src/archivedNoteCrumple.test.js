import { describe, expect, it } from 'vitest';
import {
  archivedNoteCrumpleReliefOpacity,
  archivedNoteCrumpleWarpScale,
  crumpleFilterId,
  crumpleReliefFilterId,
  crumpleSeed,
} from './archivedNoteCrumple.jsx';

describe('archivedNoteCrumple', () => {
  it('creates stable filter ids and seeds from note ids', () => {
    expect(crumpleSeed('archive-two')).toBe(crumpleSeed('archive-two'));
    expect(crumpleFilterId('archive-two')).toBe('archived-crumple-warp-archive-two');
    expect(crumpleReliefFilterId('archive-two')).toBe('archived-crumple-relief-archive-two');
  });

  it('varies warp and relief strength between different archived notes', () => {
    expect(archivedNoteCrumpleWarpScale('archive-one')).not.toBe(archivedNoteCrumpleWarpScale('archive-two'));
    expect(archivedNoteCrumpleReliefOpacity('archive-one')).not.toBe(
      archivedNoteCrumpleReliefOpacity('archive-two'),
    );
  });
});
