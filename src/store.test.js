import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME, STORAGE_KEY, noteAt, useBoard } from './store';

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

  it('persists the exact board data without transient editor state', () => {
    const exact = '# Exact\n\nTrailing newline\n';
    useBoard.getState().updateNote('a', { content: exact });
    useBoard.getState().save();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(saved.canvases[0].notes[0].content).toBe(exact);
    expect(saved).not.toHaveProperty('editing');
    expect(saved).not.toHaveProperty('draft');
  });
});
