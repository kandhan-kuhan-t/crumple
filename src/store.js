import { create } from 'zustand';

export const STORAGE_KEY = 'crumple-markdown-board';
export const LEGACY_STORAGE_KEY = 'stickstick-markdown-board';
export const HISTORY_LIMIT = 20_000;

const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

export const DEFAULT_THEME = {
  mode: 'light',
  accent: 'indigo',
  background: 'classic',
  font: 'dm-sans',
  noteTreatment: 'classic',
  effectsSound: false,
  archiveSpeed: 'standard',
};

export const starter = {
  id: 'default',
  name: 'Default',
  notes: [{
    id: 'welcome',
    content: '# Welcome to Crumple\n\nYour note stays rendered while the block you click reveals its **raw Markdown**.\n\n- Click this list item to edit it\n- Press `Tab` or `Shift + Tab` to change its indentation\n- Press `Escape` to finish\n\nDrag the handle to move the note.',
    color: 'sun',
    x: 220,
    y: 150,
    pinned: true,
    updatedAt: Date.now(),
    history: { undo: [], redo: [] },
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
  history: { undo: [], redo: [] },
});

const NOTE_PLACEMENT = {
  width: 300,
  height: 210,
  gap: 24,
  stepX: 324,
  stepY: 234,
};

const placementCandidates = (point, bounds) => {
  const minX = 16;
  const minY = 84;
  const maxX = Math.max(minX, (bounds?.width ?? Infinity) - 320);
  const maxY = Math.max(minY, (bounds?.height ?? Infinity) - 180);
  const clamp = ({ x, y }) => ({
    x: Math.min(maxX, Math.max(minX, x)),
    y: Math.min(maxY, Math.max(minY, y)),
  });
  const candidates = [];
  const seen = new Set();
  const add = (candidate) => {
    const clamped = clamp(candidate);
    const key = `${clamped.x}:${clamped.y}`;
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push(clamped);
    }
  };

  add(point);
  for (let ring = 1; ring <= 12; ring += 1) {
    for (let y = -ring; y <= ring; y += 1) {
      for (let x = -ring; x <= ring; x += 1) {
        if (Math.max(Math.abs(x), Math.abs(y)) !== ring) continue;
        add({
          x: point.x + x * NOTE_PLACEMENT.stepX,
          y: point.y + y * NOTE_PLACEMENT.stepY,
        });
      }
    }
  }
  return candidates.sort((a, b) => (
    ((a.x - point.x) ** 2 + (a.y - point.y) ** 2)
    - ((b.x - point.x) ** 2 + (b.y - point.y) ** 2)
  ));
};

const overlapArea = (candidate, note) => {
  const width = Math.min(
    candidate.x + NOTE_PLACEMENT.width + NOTE_PLACEMENT.gap,
    note.x + (note.width ?? NOTE_PLACEMENT.width) + NOTE_PLACEMENT.gap,
  ) - Math.max(candidate.x, note.x);
  const height = Math.min(
    candidate.y + NOTE_PLACEMENT.height + NOTE_PLACEMENT.gap,
    note.y + (note.height ?? NOTE_PLACEMENT.height) + NOTE_PLACEMENT.gap,
  ) - Math.max(candidate.y, note.y);
  return Math.max(0, width) * Math.max(0, height);
};

const availableNotePoint = (point, notes, bounds) => {
  const candidates = placementCandidates(point, bounds);
  let best = candidates[0];
  let leastOverlap = Infinity;

  for (const candidate of candidates) {
    const overlap = notes
      .filter((note) => note.pinned)
      .reduce((total, note) => total + overlapArea(candidate, note), 0);
    if (overlap === 0) return candidate;
    if (overlap < leastOverlap) {
      best = candidate;
      leastOverlap = overlap;
    }
  }
  return best;
};

const noteHistory = (note) => ({
  undo: Array.isArray(note.history?.undo) ? note.history.undo : [],
  redo: Array.isArray(note.history?.redo) ? note.history.redo : [],
});

const textPatch = (before, after, group) => {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1;

  let beforeEnd = before.length;
  let afterEnd = after.length;
  while (
    beforeEnd > start
    && afterEnd > start
    && before[beforeEnd - 1] === after[afterEnd - 1]
  ) {
    beforeEnd -= 1;
    afterEnd -= 1;
  }

  return {
    start,
    removed: before.slice(start, beforeEnd),
    inserted: after.slice(start, afterEnd),
    group,
  };
};

const applyPatch = (content, patch, reverse = false) => {
  const removed = reverse ? patch.inserted : patch.removed;
  const inserted = reverse ? patch.removed : patch.inserted;
  if (content.slice(patch.start, patch.start + removed.length) !== removed) return null;
  return `${content.slice(0, patch.start)}${inserted}${content.slice(patch.start + removed.length)}`;
};

export const storedBoard = () => {
  try {
    if (typeof localStorage?.getItem !== 'function') return null;
    const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const hydrated = storedBoard();
const withCanvasThemes = (state) => {
  const legacyTheme = { ...DEFAULT_THEME, ...state.theme };
  return {
    canvases: state.canvases.map((canvas) => ({
      ...canvas,
      theme: { ...legacyTheme, ...canvas.theme },
    })),
    selectedCanvas: state.selectedCanvas,
  };
};

const initial = hydrated
  ? withCanvasThemes(hydrated)
  : withCanvasThemes({ canvases: [starter], selectedCanvas: 'default' });

export const useBoard = create((set, get) => ({
  ...initial,
  save: () => {
    const { canvases, selectedCanvas } = get();
    if (typeof localStorage?.setItem === 'function') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ canvases, selectedCanvas }));
    }
  },
  addNote: (point, bounds, occupiedNotes) => {
    const selectedNotes = get().canvases
      .find((canvas) => canvas.id === get().selectedCanvas)?.notes ?? [];
    const note = noteAt(availableNotePoint(point, occupiedNotes ?? selectedNotes, bounds));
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
  updateNoteContent: (id, content, group) => set((state) => ({
    canvases: state.canvases.map((canvas) => {
      if (canvas.id !== state.selectedCanvas) return canvas;
      return {
        ...canvas,
        notes: canvas.notes.map((note) => {
          if (note.id !== id || note.content === content) return note;
          const history = noteHistory(note);
          const previous = history.undo.at(-1);
          let undo;

          if (group && previous?.group === group) {
            const groupStart = applyPatch(note.content, previous, true);
            undo = groupStart == null
              ? [...history.undo, textPatch(note.content, content, group)]
              : [...history.undo.slice(0, -1), textPatch(groupStart, content, group)];
          } else {
            undo = [...history.undo, textPatch(note.content, content, group)];
          }

          return {
            ...note,
            content,
            updatedAt: Date.now(),
            history: {
              undo: undo.slice(-HISTORY_LIMIT),
              redo: [],
            },
          };
        }),
      };
    }),
  })),
  undoNote: (id) => {
    let changed = false;
    set((state) => ({
      canvases: state.canvases.map((canvas) => {
        if (canvas.id !== state.selectedCanvas) return canvas;
        return {
          ...canvas,
          notes: canvas.notes.map((note) => {
            if (note.id !== id) return note;
            const history = noteHistory(note);
            const patch = history.undo.at(-1);
            if (!patch) return note;
            const content = applyPatch(note.content, patch, true);
            if (content == null) return note;
            changed = true;
            return {
              ...note,
              content,
              updatedAt: Date.now(),
              history: {
                undo: history.undo.slice(0, -1),
                redo: [...history.redo, patch].slice(-HISTORY_LIMIT),
              },
            };
          }),
        };
      }),
    }));
    return changed;
  },
  redoNote: (id) => {
    let changed = false;
    set((state) => ({
      canvases: state.canvases.map((canvas) => {
        if (canvas.id !== state.selectedCanvas) return canvas;
        return {
          ...canvas,
          notes: canvas.notes.map((note) => {
            if (note.id !== id) return note;
            const history = noteHistory(note);
            const patch = history.redo.at(-1);
            if (!patch) return note;
            const content = applyPatch(note.content, patch);
            if (content == null) return note;
            changed = true;
            return {
              ...note,
              content,
              updatedAt: Date.now(),
              history: {
                undo: [...history.undo, patch].slice(-HISTORY_LIMIT),
                redo: history.redo.slice(0, -1),
              },
            };
          }),
        };
      }),
    }));
    return changed;
  },
  archiveNote: (id) => get().updateNote(id, { pinned: false }),
  restoreNote: (id) => get().updateNote(id, { pinned: true }),
  deleteNote: (id) => set((state) => ({
    canvases: state.canvases.map((canvas) => (
      canvas.id === state.selectedCanvas
        ? { ...canvas, notes: canvas.notes.filter((note) => note.id !== id) }
        : canvas
    )),
  })),
  deleteArchivedNotes: () => set((state) => ({
    canvases: state.canvases.map((canvas) => (
      canvas.id === state.selectedCanvas
        ? { ...canvas, notes: canvas.notes.filter((note) => note.pinned) }
        : canvas
    )),
  })),
  replaceBoard: ({ canvases, selectedCanvas }) => set({ canvases, selectedCanvas }),
  addCanvas: (name) => {
    const canvas = {
      id: uid(),
      name: name.trim() || 'Untitled canvas',
      notes: [],
      theme: { ...DEFAULT_THEME },
    };
    set((state) => ({ canvases: [...state.canvases, canvas], selectedCanvas: canvas.id }));
  },
  selectCanvas: (id) => set({ selectedCanvas: id }),
  updateTheme: (patch) => set((state) => ({
    canvases: state.canvases.map((canvas) => (
      canvas.id === state.selectedCanvas
        ? { ...canvas, theme: { ...DEFAULT_THEME, ...canvas.theme, ...patch } }
        : canvas
    )),
  })),
}));
