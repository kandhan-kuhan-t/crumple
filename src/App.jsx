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
  Redo2,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  adjustIndent,
  blockSource,
  continueList,
  removeBlockSource,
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
    && editor.active.startLine === block.startLine
    && (editor.active.kind === kind || editor.active.kind === 'multi-block');
  const coveredByActiveRange = block && editor?.active?.kind === 'multi-block'
    && block.startLine > editor.active.startLine
    && block.endLine <= editor.active.endLine;

  if (active) {
    return (
      <EditTag
        {...props}
        className={`${props.className ?? ''} active-markdown-block`.trim()}
        data-markdown-kind={kind}
        data-markdown-start={editor.active.startLine}
        data-markdown-end={editor.active.endLine}
        data-markdown-structural={structural || undefined}
      >
        <InlineBlockEditor />
      </EditTag>
    );
  }

  if (coveredByActiveRange) return null;

  const activate = (event) => {
    if (!block || event.target.closest('a, button, input, textarea')) return;
    if (!structural && event.currentTarget.parentElement?.closest('li, blockquote, table, pre')) return;
    if (!window.getSelection()?.isCollapsed) return;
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
      onClick={activate}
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
    const selection = editor.active.initialSelection;
    if (selection) {
      textarea.setSelectionRange(selection.start, selection.end);
    } else {
      const caret = editor.active.initialCaret === 'start' ? 0 : textarea.value.length;
      textarea.setSelectionRange(caret, caret);
    }
  }, [editor.active.activationKey]);

  const applyEdit = (edit, historyType) => {
    editor.updateDraft(edit.value, historyType);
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
      onChange={(event) => editor.updateDraft(
        event.target.value,
        event.nativeEvent.inputType || 'insertText',
      )}
      onKeyDown={(event) => {
        if (event.isComposing) return;
        if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
          event.preventDefault();
          editor.finish(true);
          return;
        }
        if (
          event.key === 'ArrowUp'
          && event.shiftKey
          && editor.expandSelection(-1)
        ) {
          event.preventDefault();
          return;
        }
        if (
          event.key === 'ArrowDown'
          && event.shiftKey
          && editor.expandSelection(1)
        ) {
          event.preventDefault();
          return;
        }
        if (
          event.key === 'ArrowUp'
          && !event.shiftKey
          && editor.navigate(-1)
        ) {
          event.preventDefault();
          return;
        }
        if (
          event.key === 'ArrowDown'
          && !event.shiftKey
          && editor.navigate(1)
        ) {
          event.preventDefault();
          return;
        }
        if (
          event.key === 'Backspace'
          && event.currentTarget.value === ''
          && event.currentTarget.selectionStart === 0
          && event.currentTarget.selectionEnd === 0
          && editor.backspace()
        ) {
          event.preventDefault();
          return;
        }
        if (
          event.key === 'Enter'
          && !event.shiftKey
          && /^h[1-6]$/.test(editor.active.kind)
          && editor.breakHeading(
            event.currentTarget.selectionStart,
            event.currentTarget.selectionEnd,
          )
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
          ), 'structural');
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
            applyEdit(edit, 'structural');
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

  const selectBlocks = (event) => {
    if (!editor.activateSelection) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !event.currentTarget.contains(selection.anchorNode)
      || !event.currentTarget.contains(selection.focusNode)) return;

    const editableBlock = (node) => {
      const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
      const structural = element?.closest('[data-markdown-structural="true"]');
      return structural ?? element?.closest('[data-markdown-kind]');
    };
    const anchor = editableBlock(selection.anchorNode);
    const focus = editableBlock(selection.focusNode);
    if (!anchor || !focus || anchor === focus) return;

    event.stopPropagation();
    editor.activateSelection(anchor, focus);
  };

  const activateEmptySpace = (event) => {
    if (event.target !== event.currentTarget || editor.active) return;
    editor.appendParagraph?.();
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

  const renderSource = editor.active?.kind === 'paragraph'
    && blockSource(source, editor.active).trim() === ''
    ? replaceBlockSource(source, editor.active, '\u200b')
    : source;

  return (
    <div
      className="markdown-view"
      onClick={activateEmptySpace}
      onPointerUp={selectBlocks}
    >
      <BlockEditorContext.Provider value={editor}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          skipHtml
          components={onEdit ? markdownComponents : { a: markdownComponents.a }}
        >
          {renderSource}
        </ReactMarkdown>
      </BlockEditorContext.Provider>
    </div>
  );
}

function Note({ note, editing, onEdit, onFinish }) {
  const updateNote = useBoard((state) => state.updateNote);
  const updateNoteContent = useBoard((state) => state.updateNoteContent);
  const undoNote = useBoard((state) => state.undoNote);
  const redoNote = useBoard((state) => state.redoNote);
  const archiveNote = useBoard((state) => state.archiveNote);
  const save = useBoard((state) => state.save);
  const noteRef = useRef(null);
  const drag = useRef(null);
  const activationSequence = useRef(0);
  const historySequence = useRef(0);
  const historyGroup = useRef(null);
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
      blocks: [],
      activationKey: activationSequence.current += 1,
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
      blocks: getBlocks(),
      activationKey: activationSequence.current += 1,
    });
    historyGroup.current = null;
    onEdit();
  };

  const getBlocks = () => [...(noteRef.current?.querySelectorAll('[data-markdown-kind]') ?? [])]
    .filter((element) => (
      element.dataset.markdownStructural === 'true'
      || !element.parentElement?.closest('li, blockquote, table, pre')
    ))
    .map((element) => ({
      kind: element.dataset.markdownKind,
      startLine: Number(element.dataset.markdownStart),
      endLine: Number(element.dataset.markdownEnd),
    }));

  const activateSelection = (anchor, focus) => {
    const blocks = getBlocks();
    const anchorIndex = blocks.findIndex((block) => (
      block.kind === anchor.dataset.markdownKind
      && block.startLine === Number(anchor.dataset.markdownStart)
      && block.endLine === Number(anchor.dataset.markdownEnd)
    ));
    const focusIndex = blocks.findIndex((block) => (
      block.kind === focus.dataset.markdownKind
      && block.startLine === Number(focus.dataset.markdownStart)
      && block.endLine === Number(focus.dataset.markdownEnd)
    ));
    if (anchorIndex < 0 || focusIndex < 0 || anchorIndex === focusIndex) return;
    const firstIndex = Math.min(anchorIndex, focusIndex);
    const lastIndex = Math.max(anchorIndex, focusIndex);
    const first = blocks[firstIndex];
    const last = blocks[lastIndex];
    const draft = blockSource(note.content, { startLine: first.startLine, endLine: last.endLine });
    setActiveBlock({
      kind: 'multi-block',
      firstKind: first.kind,
      startLine: first.startLine,
      endLine: last.endLine,
      firstIndex,
      lastIndex,
      baseSource: note.content,
      draft,
      blocks,
      initialSelection: { start: 0, end: draft.length },
      activationKey: activationSequence.current += 1,
    });
    onEdit();
  };

  const expandSelection = (direction) => {
    if (!activeBlock) return false;
    const blocks = activeBlock.blocks?.length ? activeBlock.blocks : getBlocks();
    let firstIndex = activeBlock.firstIndex;
    let lastIndex = activeBlock.lastIndex;
    if (firstIndex == null || lastIndex == null) {
      const currentIndex = blocks.findIndex((block) => (
        block.startLine === activeBlock.startLine && block.endLine === activeBlock.endLine
      ));
      firstIndex = currentIndex;
      lastIndex = currentIndex;
    }
    if (firstIndex < 0 || (direction < 0 ? firstIndex === 0 : lastIndex === blocks.length - 1)) {
      return false;
    }
    if (direction < 0) firstIndex -= 1;
    else lastIndex += 1;
    const first = blocks[firstIndex];
    const last = blocks[lastIndex];
    const draft = blockSource(note.content, { startLine: first.startLine, endLine: last.endLine });
    setActiveBlock({
      kind: 'multi-block',
      firstKind: first.kind,
      startLine: first.startLine,
      endLine: last.endLine,
      firstIndex,
      lastIndex,
      baseSource: note.content,
      draft,
      blocks,
      initialSelection: { start: 0, end: draft.length },
      activationKey: activationSequence.current += 1,
    });
    return true;
  };

  const navigate = (direction) => {
    if (!activeBlock || !noteRef.current) return false;
    const blocks = activeBlock.blocks?.length ? activeBlock.blocks : getBlocks();
    const currentIndex = blocks.findIndex((block) => (
      block.kind === activeBlock.kind
      && block.startLine === activeBlock.startLine
      && block.endLine === activeBlock.endLine
    ));
    const target = blocks[currentIndex + direction];
    if (currentIndex < 0 || !target) return false;
    activate({
      ...target,
      initialCaret: direction > 0 ? 'start' : 'end',
    });
    return true;
  };

  const backspace = () => {
    if (!activeBlock || activeBlock.draft !== '' || activeBlock.kind === 'multi-block') return false;
    const blocks = activeBlock.blocks?.length ? activeBlock.blocks : getBlocks();
    const currentIndex = blocks.findIndex((block) => (
      block.kind === activeBlock.kind
      && block.startLine === activeBlock.startLine
      && block.endLine === activeBlock.endLine
    ));
    if (currentIndex <= 0) return false;
    const previous = blocks[currentIndex - 1];
    const content = removeBlockSource(activeBlock.baseSource, activeBlock);
    updateNoteContent(note.id, content, `${note.id}:structural:${historySequence.current += 1}`);
    setActiveBlock({
      ...previous,
      baseSource: content,
      draft: blockSource(content, previous),
      initialCaret: 'end',
      blocks: [],
      activationKey: activationSequence.current += 1,
    });
    return true;
  };

  const breakHeading = (selectionStart, selectionEnd) => {
    if (!activeBlock || !/^h[1-6]$/.test(activeBlock.kind)) return false;
    const before = activeBlock.draft.slice(0, selectionStart);
    const after = activeBlock.draft.slice(selectionEnd);
    const content = replaceBlockSource(
      activeBlock.baseSource,
      activeBlock,
      `${before}\n\n${after}`,
    );
    updateNoteContent(
      note.id,
      content,
      `${note.id}:structural:${historySequence.current += 1}`,
    );
    setActiveBlock({
      kind: 'paragraph',
      startLine: activeBlock.startLine + 2,
      endLine: activeBlock.startLine + 2,
      baseSource: content,
      draft: after,
      initialCaret: 'start',
      blocks: [],
      activationKey: activationSequence.current += 1,
    });
    historyGroup.current = null;
    return true;
  };

  const appendParagraph = () => {
    if (activeBlock) return;
    let baseSource = note.content;
    if (baseSource && !baseSource.endsWith('\n\n')) {
      baseSource += baseSource.endsWith('\n') ? '\n' : '\n\n';
    }
    const line = baseSource.split('\n').length;
    setActiveBlock({
      kind: 'paragraph',
      startLine: line,
      endLine: line,
      baseSource,
      draft: '',
      initialCaret: 'start',
      blocks: [],
      activationKey: activationSequence.current += 1,
    });
    historyGroup.current = null;
    onEdit();
  };

  const updateDraft = (draft, inputType = 'insertText') => {
    if (!activeBlock) return;
    const now = Date.now();
    const kind = inputType === 'structural'
      ? 'structural'
      : inputType.startsWith('delete') ? 'delete' : 'insert';
    const continuing = kind !== 'structural'
      && historyGroup.current?.activationKey === activeBlock.activationKey
      && historyGroup.current?.kind === kind
      && now - historyGroup.current.at < 1_200
      && now - historyGroup.current.startedAt < 2_000;
    if (!continuing) {
      historyGroup.current = {
        id: `${note.id}:${historySequence.current += 1}`,
        activationKey: activeBlock.activationKey,
        kind,
        startedAt: now,
        at: now,
      };
    } else {
      historyGroup.current.at = now;
    }
    updateNoteContent(
      note.id,
      replaceBlockSource(activeBlock.baseSource, activeBlock, draft),
      historyGroup.current.id,
    );
    setActiveBlock({ ...activeBlock, draft });
  };

  const applyHistory = (direction) => {
    const changed = direction === 'undo' ? undoNote(note.id) : redoNote(note.id);
    if (!changed) return false;
    historyGroup.current = null;
    setActiveBlock(null);
    onFinish();
    save();
    requestAnimationFrame(() => noteRef.current?.focus());
    return true;
  };

  const history = note.history ?? { undo: [], redo: [] };

  const visibleActiveBlock = editing ? activeBlock : null;
  const editorContext = visibleActiveBlock ? {
    active: visibleActiveBlock,
    activate,
    activateSelection,
    appendParagraph,
    backspace,
    breakHeading,
    expandSelection,
    navigate,
    updateDraft,
    finish,
  } : {
    active: null,
    activate,
    activateSelection,
    appendParagraph,
    backspace,
    breakHeading,
    expandSelection,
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
        const modifier = event.metaKey || event.ctrlKey;
        const key = event.key.toLowerCase();
        const direction = modifier && key === 'z'
          ? (event.shiftKey ? 'redo' : 'undo')
          : modifier && key === 'y' ? 'redo' : null;
        if (direction && applyHistory(direction)) {
          event.preventDefault();
          return;
        }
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
          <button
            type="button"
            aria-label="Undo note edit"
            title="Undo note edit"
            disabled={!history.undo.length}
            onClick={() => applyHistory('undo')}
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            aria-label="Redo note edit"
            title="Redo note edit"
            disabled={!history.redo.length}
            onClick={() => applyHistory('redo')}
          >
            <Redo2 size={16} />
          </button>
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
            : 'Click a block to edit · ⌘/Ctrl+Z undo · ↑/↓ move between blocks · Tab indents lists'}
        </p>
      </section>
    </main>
  );
}
