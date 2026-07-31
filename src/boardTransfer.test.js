import { describe, expect, it } from 'vitest';
import { createBoardArchive, readBoardArchive } from './boardTransfer';

const board = {
  selectedCanvas: 'ideas',
  canvases: [{
    id: 'ideas', name: 'Ideas',
    theme: { mode: 'dark', accent: 'plum', background: 'green-board', font: 'lora', noteTreatment: 'candy-gummy', effectsSound: true, archiveSpeed: 'swift' },
    notes: [
      { id: 'pinned', content: '# Exact source\n\n- [x] Keep this\n', color: 'sky', x: 443, y: 281, pinned: true, updatedAt: 1, history: { undo: [], redo: [] } },
      { id: 'archived', content: 'Archived **Markdown**', color: 'blush', x: 88, y: 166, pinned: false, updatedAt: 2, history: { undo: [], redo: [] } },
    ],
  }],
};

describe('board backup archive', () => {
  it('round-trips every canvas setting, note position, exact Markdown, and archived note through a ZIP', () => {
    const restored = readBoardArchive(createBoardArchive(board));
    expect(restored).toEqual(board);
  });

  it('rejects a corrupted or non-Stickstick ZIP before it can replace board data', () => {
    const corrupted = createBoardArchive(board);
    const view = new DataView(corrupted.buffer);
    const nameLength = view.getUint16(26, true);
    corrupted[30 + nameLength + 3] ^= 1;
    expect(() => readBoardArchive(corrupted)).toThrow(/ZIP|corrupted|backup/i);
  });
});
