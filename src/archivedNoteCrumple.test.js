import { describe, expect, it } from 'vitest';
import {
  archivedNoteCrumpleTextureDataUri,
  archivedNoteCrumpleTransform,
  buildArchivedNoteCreases,
  buildArchivedNoteMicroCreases,
} from './archivedNoteCrumple.jsx';

describe('archivedNoteCrumple', () => {
  it('builds stable highlight-only crease geometry from note ids', () => {
    expect(buildArchivedNoteCreases('archive-two')).toEqual(buildArchivedNoteCreases('archive-two'));
    expect(buildArchivedNoteCreases('archive-two')).toHaveLength(32);
    expect(buildArchivedNoteMicroCreases('archive-two')).toHaveLength(24);
  });

  it('builds highlight-only texture data uris without shadow pigments', () => {
    const texture = archivedNoteCrumpleTextureDataUri('archive-two');
    expect(texture).not.toContain('multiply');
    expect(texture).not.toContain('%23000');
    expect(texture).toContain('stop-color%3D%22%23fff%22');
    expect(texture).toBe(archivedNoteCrumpleTextureDataUri('archive-two'));
  });

  it('varies crease layout and crush transform between different archived notes', () => {
    expect(buildArchivedNoteCreases('archive-one')[0].angle).not.toBe(buildArchivedNoteCreases('archive-two')[0].angle);
    expect(archivedNoteCrumpleTransform('archive-one')).not.toBe(archivedNoteCrumpleTransform('archive-two'));
  });
});
