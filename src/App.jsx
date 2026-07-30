import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import {
  adjustIndent,
  blockSource,
  continueList,
  replaceBlockSource,
} from './markdownEditing';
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

const BlockEditorContext = createContext(null);

function MarkdownBlock({
  as: Tag,
  editAs: EditTag = Tag,
  kind,
  structural = false,
  node,
  children,
  ...props
}) {
  const editor = useContext(BlockEditorContext);
  const position = node?.position;
  const block = position ? {
    kind,
    startLine: position.start.line,
    endLine: position.end.line,
  } : null;
  const active = block && editor?.active
    && editor.active.kind === kind
    && editor.active.startLine === block.startLine
    && editor.active.endLine === block.endLine;

  if (active) {
    return (
      <EditTag
        {...props}
        className={`${props.className ?? ''} active-markdown-block`.trim()}
        data-markdown-kind={kind}
        data-markdown-start={block.startLine}
        data-markdown-end={block.endLine}
        data-markdown-structural={structural || undefined}
      >
        <InlineBlockEditor />
      </EditTag>
    );
  }

  const activate = (event) => {
    if (!block || event.target.closest('a, button, input, textarea')) return;
    if (!structural && event.currentTarget.parentElement?.closest('li, blockquote, table, pre')) return;
    event.preventDefault();
    event.stopPropagation();
    editor?.activate(block);
  };

  return (
    <Tag
      {...props}
      data-markdown-kind={kind}
      data-markdown-start={block?.startLine}
      data-markdown-end={block?.endLine}
      data-markdown-structural={structural || undefined}
      onPointerDown={activate}
    >
      {children}
    </Tag>
  );
}

const markdownComponents = {
  h1: (props) => <MarkdownBlock {...props} as="h1" kind="h1" />,
  h2: (props) => <MarkdownBlock {...props} as="h2" kind="h2" />,
  h3: (props) => <MarkdownBlock {...props} as="h3" kind="h3" />,
  h4: (props) => <MarkdownBlock {...props} as="h4" kind="h4" />,
  h5: (props) => <MarkdownBlock {...props} as="h5" kind="h5" />,
  h6: (props) => <MarkdownBlock {...props} as="h6" kind="h6" />,
  p: (props) => <MarkdownBlock {...props} as="p" kind="paragraph" />,
  li: (props) => <MarkdownBlock {...props} as="li" kind="list-item" structural />,
  blockquote: (props) => <MarkdownBlock {...props} as="blockquote" kind="blockquote" structural />,
  pre: (props) => <MarkdownBlock {...props} as="pre" kind="code-block" structural />,
  table: (props) => <MarkdownBlock {...props} as="table" editAs="div" kind="table" structural />,
  a: ({ children, node: _node, ...props }) => (
    <a {...props} onClick={(event) => event.stopPropagation()}>
      {children}
    </a>
  ),
};

function InlineBlockEditor() {
  const editor = useContext(BlockEditorContext);
  const textareaRef = useRef(null);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = '0px';
    textarea.style.height = `${Math.max(1, textarea.scrollHeight)}px`;
  }, [editor.active.draft]);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.focus();
    const caret = editor.active.initialCaret === 'start' ? 0 : textarea.value.length;
    textarea.setSelectionRange(caret, caret);
  }, [editor.active.initialCaret]);

  const applyEdit = (edit) => {
    editor.updateDraft(edit.value);
    requestAnimationFrame(() => {
      textareaRef.current?.setSelectionRange(edit.selectionStart, edit.selectionEnd);
    });
  };

  return (
    <textarea
      ref={textareaRef}
      className="inline-block-editor"
      aria-label="Edit Markdown block"
      data-block-kind={editor.active.kind}
      value={editor.active.draft}
      rows={1}
      spellCheck="true"
      onPointerDown={(event) => event.stopPropagation()}
      onChange={(event) => editor.updateDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.isComposing) return;
        if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
          event.preventDefault();
          editor.finish(true);
          return;
        }
        if (
          event.key === 'ArrowUp'
          && editor.navigate(-1)
        ) {
          event.preventDefault();
          return;
        }
        if (
          event.key === 'ArrowDown'
          && editor.navigate(1)
        ) {
          event.preventDefault();
          return;
        }
        if (event.key === 'Tab' && editor.active.kind === 'list-item') {
          event.preventDefault();
          applyEdit(adjustIndent(
            event.currentTarget.value,
            event.currentTarget.selectionStart,
            event.currentTarget.selectionEnd,
            event.shiftKey,
          ));
          return;
        }
        if (event.key === 'Enter' && !event.shiftKey && editor.active.kind === 'list-item') {
          const edit = continueList(
            event.currentTarget.value,
            event.currentTarget.selectionStart,
            event.currentTarget.selectionEnd,
          );
          if (edit) {
            event.preventDefault();
            applyEdit(edit);
          }
        }
      }}
      onBlur={() => editor.finish(false)}
    />
  );
}

export function MarkdownView({ source, onEdit }) {
  const parentEditor = useContext(BlockEditorContext);
  const editor = parentEditor ?? {
    active: null,
    activate: onEdit,
    updateDraft: () => {},
    finish: () => {},
  };

  if (!source.trim()) {
    if (editor.active) {
      return (
        <div className="markdown-view">
          <BlockEditorContext.Provider value={editor}>
            <p className="active-markdown-block">
              <InlineBlockEditor />
            </p>
          </BlockEditorContext.Provider>
        </div>
      );
    }
    return (
      <button
        className="empty-note"
        type="button"
        onClick={() => onEdit?.({ kind: 'paragraph', startLine: 1, endLine: 1 })}
      >
        Click to write…
      </button>
    );
  }

  return (
    <div className="markdown-view">
      <BlockEditorContext.Provider value={editor}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          skipHtml
          components={onEdit ? markdownComponents : { a: markdownComponents.a }}
        >
          {source}
        </ReactMarkdown>
      </BlockEditorContext.Provider>
    </div>
  );
}

function Note({ note, editing, onEdit, onFinish }) {
  const updateNote = useBoard((state) => state.updateNote);
  const archiveNote = useBoard((state) => state.archiveNote);
  const save = useBoard((state) => state.save);
  const noteRef = useRef(null);
  const drag = useRef(null);
  const [activeBlock, setActiveBlock] = useState(null);

  useEffect(() => {
    if (!editing) setActiveBlock(null);
  }, [editing]);

  useEffect(() => {
    if (!editing || activeBlock) return;
    const heading = note.content.match(/^(#{1,6})\s/);
    const kind = heading ? `h${heading[1].length}` : 'paragraph';
    const block = { kind, startLine: 1, endLine: 1 };
    setActiveBlock({
      ...block,
      baseSource: note.content,
      draft: blockSource(note.content, block),
    });
  }, [editing, activeBlock, note.content]);

  const finish = (restoreFocus = true) => {
    if (!activeBlock) return;
    save();
    setActiveBlock(null);
    onFinish();
    if (restoreFocus) requestAnimationFrame(() => noteRef.current?.focus());
  };

  const activate = (block) => {
    if (!block) return;
    const baseSource = note.content;
    const lineDelta = activeBlock
      ? activeBlock.draft.split('\n').length - (activeBlock.endLine - activeBlock.startLine + 1)
      : 0;
    const adjustedBlock = activeBlock && block.startLine > activeBlock.endLine
      ? {
          ...block,
          startLine: block.startLine + lineDelta,
          endLine: block.endLine + lineDelta,
        }
      : block;
    setActiveBlock({
      ...adjustedBlock,
      baseSource,
      draft: blockSource(baseSource, adjustedBlock),
      initialCaret: block.initialCaret ?? 'end',
    });
    onEdit();
  };

  const navigate = (direction) => {
    if (!activeBlock || !noteRef.current) return false;
    const blocks = [...noteRef.current.querySelectorAll('[data-markdown-kind]')]
      .filter((element) => (
        element.dataset.markdownStructural === 'true'
        || !element.parentElement?.closest('li, blockquote, table, pre')
      ));
    const currentIndex = blocks.findIndex((element) => (
      element.dataset.markdownKind === activeBlock.kind
      && Number(element.dataset.markdownStart) === activeBlock.startLine
      && Number(element.dataset.markdownEnd) === activeBlock.endLine
    ));
    const target = blocks[currentIndex + direction];
    if (currentIndex < 0 || !target) return false;
    activate({
      kind: target.dataset.markdownKind,
      startLine: Number(target.dataset.markdownStart),
      endLine: Number(target.dataset.markdownEnd),
      initialCaret: direction > 0 ? 'start' : 'end',
    });
    return true;
  };

  const updateDraft = (draft) => {
    if (!activeBlock) return;
    updateNote(note.id, {
      content: replaceBlockSource(activeBlock.baseSource, activeBlock, draft),
    });
    setActiveBlock({ ...activeBlock, draft });
  };

  const visibleActiveBlock = editing ? activeBlock : null;
  const editorContext = visibleActiveBlock ? {
    active: visibleActiveBlock,
    activate,
    navigate,
    updateDraft,
    finish,
  } : {
    active: null,
    activate,
    navigate,
    updateDraft,
    finish,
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
          const firstBlock = noteRef.current?.querySelector('[data-markdown-kind]');
          if (firstBlock) {
            activate({
              kind: firstBlock.dataset.markdownKind,
              startLine: Number(firstBlock.dataset.markdownStart),
              endLine: Number(firstBlock.dataset.markdownEnd),
            });
          } else {
            activate({ kind: 'paragraph', startLine: 1, endLine: 1 });
          }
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

      <BlockEditorContext.Provider value={editorContext}>
        <MarkdownView
          source={visibleActiveBlock?.baseSource ?? note.content}
          onEdit={activate}
        />
      </BlockEditorContext.Provider>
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
      <MarkdownView source={note.content} />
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
                onFinish={() => setEditingNoteId((current) => (current === note.id ? null : current))}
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
          {showArchive
            ? 'Restore a note to return it to the canvas'
            : 'Click a block to edit · ↑/↓ move between blocks · Tab indents lists · drag the handle to move'}
        </p>
      </section>
    </main>
  );
}
