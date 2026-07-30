import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_THEME,
  HISTORY_LIMIT,
  STORAGE_KEY,
  noteAt,
  useBoard,
} from './store';

const reset = () => {
  localStorage.clear();
  useBoard.setState({
    canvases: [{
      id: 'default',
      name: 'Default',
      notes: [{ id: 'a', content: '# A', color: 'sun', x: 20, y: 90, pinned: true, updatedAt: 1 }],
    }],
    selectedCanvas: 'default',
    theme: DEFAULT_THEME,
  });
};

describe('Markdown note store', () => {
  beforeEach(reset);

  it('creates canonical Markdown and keeps notes inside the top and left canvas edges', () => {
    const note = noteAt({ x: -10, y: -4 }, 'fixed');
    expect(note).toMatchObject({
      id: 'fixed',
      content: '# Untitled note\n\nStart writing…',
      pinned: true,
      x: 16,
      y: 84,
    });
  });

  it('returns the new note id so creation can open the editor immediately', () => {
    vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue('new-note');
    expect(useBoard.getState().addNote({ x: 100, y: 120 })).toBe('new-note');
    expect(useBoard.getState().canvases[0].notes.at(-1).id).toBe('new-note');
  });

  it('updates only the selected note and accepts empty Markdown', () => {
    useBoard.getState().updateNote('a', { content: '' });
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('');
  });

  it('does not advance updatedAt for a no-op update', () => {
    useBoard.getState().updateNote('a', { content: '# A' });
    expect(useBoard.getState().canvases[0].notes[0].updatedAt).toBe(1);
  });

  it('permanently deletes only the selected note', () => {
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        notes: [
          ...canvas.notes,
          { id: 'b', content: '# B', color: 'sky', x: 40, y: 100, pinned: false, updatedAt: 1 },
        ],
      })),
    }));

    useBoard.getState().deleteNote('b');

    expect(useBoard.getState().canvases[0].notes).toEqual([
      expect.objectContaining({ id: 'a', content: '# A' }),
    ]);
  });

  it('persists the exact board data without transient editor state', () => {
    const exact = '# Exact\n\nTrailing newline\n';
    useBoard.getState().updateNote('a', { content: exact });
    useBoard.getState().save();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(saved.canvases[0].notes[0].content).toBe(exact);
    expect(saved.theme.archiveSpeed).toBe('standard');
    expect(saved.theme.noteTreatment).toBe('classic');
    expect(saved).not.toHaveProperty('editing');
    expect(saved).not.toHaveProperty('draft');
  });

  it('keeps compact per-note versions and walks backward and forward through them', () => {
    const board = useBoard.getState();
    board.updateNoteContent('a', '# Alpha', 'typing-1');
    board.updateNoteContent('a', '# Alphabet', 'typing-1');
    board.updateNoteContent('a', '# Alphabet\n\nSecond block', 'typing-2');

    let note = useBoard.getState().canvases[0].notes[0];
    expect(note.history.undo).toHaveLength(2);
    expect(note.history.undo[0]).toMatchObject({
      start: 3,
      removed: '',
      inserted: 'lphabet',
    });
    expect(note.history.undo[0]).not.toHaveProperty('content');

    expect(useBoard.getState().undoNote('a')).toBe(true);
    note = useBoard.getState().canvases[0].notes[0];
    expect(note.content).toBe('# Alphabet');
    expect(note.history.redo).toHaveLength(1);

    expect(useBoard.getState().undoNote('a')).toBe(true);
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('# A');
    expect(useBoard.getState().redoNote('a')).toBe(true);
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('# Alphabet');
  });

  it('clears redo after a divergent edit and bounds the persisted journal', () => {
    const board = useBoard.getState();
    board.updateNoteContent('a', '# B', 'first');
    board.undoNote('a');
    board.updateNoteContent('a', '# C', 'replacement');

    let note = useBoard.getState().canvases[0].notes[0];
    expect(note.history.redo).toEqual([]);
    expect(board.redoNote('a')).toBe(false);

    for (let index = 0; index <= HISTORY_LIMIT; index += 1) {
      useBoard.getState().updateNoteContent('a', `# Version ${index}`, `version-${index}`);
    }
    note = useBoard.getState().canvases[0].notes[0];
    expect(note.history.undo).toHaveLength(HISTORY_LIMIT);

    useBoard.getState().save();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(saved.canvases[0].notes[0].history.undo).toHaveLength(HISTORY_LIMIT);
  });
});
