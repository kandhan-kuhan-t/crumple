import { create } from 'zustand';

export const STORAGE_KEY = 'stickstick-markdown-board';

const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

export const DEFAULT_THEME = { mode: 'light' };

export const starter = {
  id: 'default',
  name: 'Default',
  notes: [{
    id: 'welcome',
    content: '# Welcome to Stickstick\n\nYour note stays rendered while the block you click reveals its **raw Markdown**.\n\n- Click this list item to edit it\n- Press `Tab` or `Shift + Tab` to change its indentation\n- Press `Escape` to finish\n\nDrag the handle to move the note.',
    color: 'sun',
    x: 220,
    y: 150,
    pinned: true,
    updatedAt: Date.now(),
  }],
};

export const noteAt = (point, id = uid()) => ({
  id,
  content: '# Untitled note\n\nStart writing…',
  color: 'sun',
  x: Math.max(16, point.x),
  y: Math.max(84, point.y),
  pinned: true,
  updatedAt: Date.now(),
});

const hydrate = () => {
  try {
    const saved = typeof localStorage?.getItem === 'function' ? localStorage.getItem(STORAGE_KEY) : null;
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const initial = hydrate() ?? { canvases: [starter], selectedCanvas: 'default', theme: DEFAULT_THEME };

export const useBoard = create((set, get) => ({
  ...initial,
  save: () => {
    const { canvases, selectedCanvas, theme } = get();
    if (typeof localStorage?.setItem === 'function') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ canvases, selectedCanvas, theme }));
    }
  },
  addNote: (point) => {
    const note = noteAt(point);
    set((state) => ({
      canvases: state.canvases.map((canvas) => (
        canvas.id === state.selectedCanvas ? { ...canvas, notes: [...canvas.notes, note] } : canvas
      )),
    }));
    return note.id;
  },
  updateNote: (id, patch) => set((state) => ({
    canvases: state.canvases.map((canvas) => {
      if (canvas.id !== state.selectedCanvas) return canvas;
      return {
        ...canvas,
        notes: canvas.notes.map((note) => {
          if (note.id !== id) return note;
          const changed = Object.entries(patch).some(([key, value]) => note[key] !== value);
          return changed ? { ...note, ...patch, updatedAt: Date.now() } : note;
        }),
      };
    }),
  })),
  archiveNote: (id) => get().updateNote(id, { pinned: false }),
  restoreNote: (id) => get().updateNote(id, { pinned: true }),
  addCanvas: (name) => {
    const canvas = { id: uid(), name: name.trim() || 'Untitled canvas', notes: [] };
    set((state) => ({ canvases: [...state.canvases, canvas], selectedCanvas: canvas.id }));
  },
  selectCanvas: (id) => set({ selectedCanvas: id }),
  updateTheme: (patch) => set((state) => ({ theme: { ...state.theme, ...patch } })),
}));
