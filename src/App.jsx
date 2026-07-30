import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Archive,
  Check,
  ChevronDown,
  CirclePlus,
  GripHorizontal,
  Moon,
  Palette,
  Pin,
  PinOff,
  Sun,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useBoard } from './store';

const COLORS = [
  { id: 'sun', label: 'Yellow' },
  { id: 'blush', label: 'Pink' },
  { id: 'sky', label: 'Blue' },
  { id: 'mint', label: 'Green' },
  { id: 'lilac', label: 'Purple' },
];

const THEMES = {
  light: { canvas: '#f3f1ec', ink: '#242424', chrome: '#ffffff' },
  dark: { canvas: '#20201f', ink: '#f6f5f2', chrome: '#2b2b2a' },
};

function usePersist() {
  const save = useBoard((state) => state.save);
  const canvases = useBoard((state) => state.canvases);
  const selectedCanvas = useBoard((state) => state.selectedCanvas);
  const theme = useBoard((state) => state.theme);

  useEffect(() => {
    const timeout = window.setTimeout(save, 160);
    return () => window.clearTimeout(timeout);
  }, [canvases, selectedCanvas, theme, save]);

  useEffect(() => {
    const flush = () => save();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [save]);
}

export function MarkdownView({ source, onEdit }) {
  if (!source.trim()) {
    return (
      <button className="empty-note" type="button" onClick={onEdit}>
        Click to write…
      </button>
    );
  }

  return (
    <div
      className="markdown-view"
      onClick={(event) => {
        if (!event.target.closest('a, button, input')) onEdit();
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ children, node: _node, ...props }) => (
            <a {...props} onClick={(event) => event.stopPropagation()}>
              {children}
            </a>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}

function Note({ note, editing, onEdit, onFinish }) {
  const updateNote = useBoard((state) => state.updateNote);
  const archiveNote = useBoard((state) => state.archiveNote);
  const save = useBoard((state) => state.save);
  const editorRef = useRef(null);
  const noteRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    if (editing) {
      requestAnimationFrame(() => {
        const editor = editorRef.current;
        editor?.focus();
        editor?.setSelectionRange(editor.value.length, editor.value.length);
      });
    }
  }, [editing]);

  const finish = (restoreFocus = true) => {
    save();
    onFinish();
    if (restoreFocus) requestAnimationFrame(() => noteRef.current?.focus());
  };

  const startMove = (event) => {
    if (editing || event.button !== 0) return;
    event.preventDefault();
    drag.current = { dx: event.clientX - note.x, dy: event.clientY - note.y };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const move = (event) => {
    if (!drag.current) return;
    const maxX = Math.max(16, window.innerWidth - 320);
    const maxY = Math.max(16, window.innerHeight - 180);
    updateNote(note.id, {
      x: Math.min(maxX, Math.max(16, event.clientX - drag.current.dx)),
      y: Math.min(maxY, Math.max(84, event.clientY - drag.current.dy)),
    });
  };

  const stopMove = () => {
    if (drag.current) save();
    drag.current = null;
  };

  const nudge = (event) => {
    const directions = {
      ArrowLeft: [-10, 0],
      ArrowRight: [10, 0],
      ArrowUp: [0, -10],
      ArrowDown: [0, 10],
    };
    if (!directions[event.key] || editing) return;
    event.preventDefault();
    const [x, y] = directions[event.key];
    updateNote(note.id, { x: Math.max(16, note.x + x), y: Math.max(84, note.y + y) });
    save();
  };

  return (
    <article
      ref={noteRef}
      className={`note note-${note.color} ${editing ? 'is-editing' : ''}`}
      style={{ left: note.x, top: note.y }}
      tabIndex={editing ? -1 : 0}
      role="group"
      aria-label={`Sticky note: ${note.content.trim().split('\n')[0].replace(/^#+\s*/, '') || 'Untitled'}`}
      onKeyDown={(event) => {
        if (!editing && event.target === event.currentTarget && event.key === 'Enter') {
          event.preventDefault();
          onEdit();
        }
      }}
    >
      <header className="note-bar">
        <button
          className="move-handle"
          type="button"
          aria-label="Move note. Drag, or use arrow keys."
          title="Move note"
          onPointerDown={startMove}
          onPointerMove={move}
          onPointerUp={stopMove}
          onPointerCancel={stopMove}
          onKeyDown={nudge}
          disabled={editing}
        >
          <GripHorizontal size={19} />
        </button>
        <div className="note-actions">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button type="button" aria-label="Change note color" disabled={editing}>
                <Palette size={17} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="menu color-menu" sideOffset={6}>
                {COLORS.map((color) => (
                  <DropdownMenu.Item
                    key={color.id}
                    className="menu-item"
                    onSelect={() => updateNote(note.id, { color: color.id })}
                  >
                    <span className={`color-swatch note-${color.id}`} />
                    {color.label}
                    {note.color === color.id && <Check size={14} />}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          <button
            type="button"
            aria-label="Archive note"
            disabled={editing}
            onClick={() => archiveNote(note.id)}
          >
            <X size={17} />
          </button>
        </div>
      </header>

      {editing ? (
        <div className="editor-shell">
          <textarea
            ref={editorRef}
            className="markdown-editor"
            aria-label="Edit note in Markdown"
            aria-describedby={`editor-help-${note.id}`}
            value={note.content}
            spellCheck="true"
            onChange={(event) => updateNote(note.id, { content: event.target.value })}
            onKeyDown={(event) => {
              if (event.isComposing) return;
              if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
                event.preventDefault();
                finish(true);
              }
            }}
            onBlur={(event) => {
              if (!event.currentTarget.parentElement.contains(event.relatedTarget)) finish(false);
            }}
          />
          <div className="editor-footer">
            <span id={`editor-help-${note.id}`}>Markdown · Esc or ⌘↵ to finish</span>
            <button type="button" onClick={finish}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <MarkdownView source={note.content} onEdit={onEdit} />
      )}
    </article>
  );
}

function ArchivedNote({ note }) {
  const restoreNote = useBoard((state) => state.restoreNote);
  return (
    <article className={`note archived-note note-${note.color}`}>
      <header className="note-bar">
        <PinOff size={17} aria-label="Archived" />
        <button className="restore-note" type="button" onClick={() => restoreNote(note.id)}>
          <Pin size={15} /> Restore
        </button>
      </header>
      <MarkdownView source={note.content} onEdit={() => {}} />
    </article>
  );
}

export function App() {
  usePersist();
  const { canvases, selectedCanvas, addCanvas, addNote, selectCanvas, theme, updateTheme, save } = useBoard();
  const canvas = canvases.find((item) => item.id === selectedCanvas) ?? canvases[0];
  const [showArchive, setShowArchive] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const palette = THEMES[theme.mode];
  const css = useMemo(
    () => ({ '--canvas': palette.canvas, '--ink': palette.ink, '--chrome': palette.chrome }),
    [palette],
  );
  const visibleNotes = canvas.notes.filter((note) => (showArchive ? !note.pinned : note.pinned));
  const workspaceName = showArchive ? `${canvas.name} archive` : canvas.name;

  const beginEdit = (id) => {
    save();
    setEditingNoteId(id);
  };

  const createNote = (point = { x: 160, y: 130 }) => {
    if (showArchive) return;
    const id = addNote(point);
    setEditingNoteId(id);
  };

  return (
    <main className="app" style={css}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><Pin size={16} fill="currentColor" /></span>
          <span>stickstick</span>
        </div>
        <div className="canvas-switcher">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button className="canvas-name" aria-label={`Select canvas, currently ${workspaceName}`}>
                {workspaceName}<ChevronDown size={15} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="menu" sideOffset={8}>
                {canvases.map((item) => (
                  <DropdownMenu.Item
                    key={item.id}
                    className="menu-item"
                    onSelect={() => {
                      save();
                      selectCanvas(item.id);
                      setShowArchive(false);
                      setEditingNoteId(null);
                    }}
                  >
                    {item.name}{item.id === selectedCanvas && !showArchive && <Check size={14} />}
                  </DropdownMenu.Item>
                ))}
                <DropdownMenu.Separator className="menu-divider" />
                <DropdownMenu.Item className="menu-item" onSelect={() => setShowArchive(true)}>
                  <Archive size={15} />{canvas.name} archive{showArchive && <Check size={14} />}
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="menu-item"
                  onSelect={() => {
                    const name = window.prompt('Name this canvas');
                    if (name !== null) addCanvas(name);
                  }}
                >
                  <CirclePlus size={15} />New canvas
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
        <div className="top-actions">
          {!showArchive && (
            <button className="new-note-button" type="button" onClick={() => createNote()}>
              <CirclePlus size={17} />New note
            </button>
          )}
          <button
            className="icon-button"
            type="button"
            aria-label={showArchive ? 'Return to canvas' : 'Open archived notes'}
            aria-pressed={showArchive}
            onClick={() => {
              save();
              setEditingNoteId(null);
              setShowArchive((value) => !value);
            }}
          >
            <Archive size={18} />
          </button>
          <button
            className="icon-button"
            type="button"
            aria-label={`Use ${theme.mode === 'light' ? 'dark' : 'light'} mode`}
            onClick={() => updateTheme({ mode: theme.mode === 'light' ? 'dark' : 'light' })}
          >
            {theme.mode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </header>

      <section
        className={`board ${showArchive ? 'archive-board' : ''}`}
        aria-label={`${workspaceName} canvas`}
        onClick={(event) => {
          if (event.target === event.currentTarget) setEditingNoteId(null);
        }}
        onDoubleClick={(event) => {
          if (event.target !== event.currentTarget) return;
          createNote({ x: event.clientX - 145, y: event.clientY - 40 });
        }}
      >
        {visibleNotes.map((note) => (
          showArchive
            ? <ArchivedNote key={note.id} note={note} />
            : (
              <Note
                key={note.id}
                note={note}
                editing={editingNoteId === note.id}
                onEdit={() => beginEdit(note.id)}
                onFinish={() => setEditingNoteId(null)}
              />
            )
        ))}
        {showArchive && !visibleNotes.length && <p className="empty-board">No archived notes.</p>}
        {!showArchive && !visibleNotes.length && (
          <button className="empty-board-action" type="button" onClick={() => createNote()}>
            <CirclePlus size={20} />Create your first note
          </button>
        )}
        <p className="board-hint">
          {showArchive ? 'Restore a note to return it to the canvas' : 'Click a note to edit · drag its handle to move'}
        </p>
      </section>
    </main>
  );
}
