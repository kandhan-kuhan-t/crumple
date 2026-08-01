import { describe, expect, it } from 'vitest';
import {
  archivedNoteCreaseShadowTone,
  archivedNoteCrumpleTextureDataUri,
  archivedNoteCrumpleTransform,
  archivedNoteCrumpleWarpScale,
  buildArchivedNoteCreases,
  buildArchivedNoteMicroCreases,
  crumpleFilterId,
} from './archivedNoteCrumple.jsx';

describe('archivedNoteCrumple', () => {
  it('builds stable crease geometry from note ids', () => {
    expect(buildArchivedNoteCreases('archive-two')).toEqual(buildArchivedNoteCreases('archive-two'));
    expect(buildArchivedNoteCreases('archive-two').length).toBeGreaterThan(70);
    expect(buildArchivedNoteMicroCreases('archive-two').length).toBeGreaterThan(20);
  });

  it('maps note colors to crease shadow tones and texture data uris', () => {
    expect(archivedNoteCreaseShadowTone('sun')).toBe('#c4ad42');
    expect(archivedNoteCreaseShadowTone('sky')).toBe('#6da9c4');
    expect(archivedNoteCrumpleTextureDataUri('archive-two', 'sky')).toContain('%236da9c4');
    expect(archivedNoteCrumpleTextureDataUri('archive-two', 'sky')).toBe(
      archivedNoteCrumpleTextureDataUri('archive-two', 'sky'),
    );
  });

  it('varies crease layout, warp, and crush transform between different archived notes', () => {
    expect(buildArchivedNoteCreases('archive-one')[0].angle).not.toBe(buildArchivedNoteCreases('archive-two')[0].angle);
    expect(archivedNoteCrumpleTransform('archive-one')).not.toBe(archivedNoteCrumpleTransform('archive-two'));
    expect(archivedNoteCrumpleWarpScale('archive-one')).not.toBe(archivedNoteCrumpleWarpScale('archive-two'));
    expect(crumpleFilterId('archive-two')).toBe('archived-crumple-warp-archive-two');
  });
});
