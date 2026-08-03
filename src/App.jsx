import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Check,
  ChevronRight,
  CirclePlus,
  Download,
  GripHorizontal,
  Moon,
  Paintbrush,
  Palette,
  Pin,
  PinOff,
  Redo2,
  Sun,
  Trash2,
  Upload,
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
import { DEFAULT_THEME, useBoard } from './store';
import { createBoardArchive, readBoardArchive } from './boardTransfer';
import { Dustbin } from './Dustbin';
import { Button } from './Button';
import {
  NOTE_TREATMENT_GROUPS,
  NOTE_TREATMENTS,
  noteAnimationTreatment,
  noteTreatmentSupportsTransparent,
  noteTreatment as resolveNoteTreatment,
} from './noteTreatments';

const archivedCrumpleModule = import('./ArchivedNoteCrumple');

const COLORS = [
  { id: 'sun', label: 'Yellow' },
  { id: 'blush', label: 'Pink' },
  { id: 'sky', label: 'Blue' },
  { id: 'mint', label: 'Green' },
  { id: 'lilac', label: 'Purple' },
  { id: 'transparent', label: 'Transparent' },
];

const THEMES = {
  light: { canvas: '#f3f1ec', ink: '#242424', chrome: '#ffffff' },
  dark: { canvas: '#20201f', ink: '#f6f5f2', chrome: '#2b2b2a' },
};

const ARCHIVE_COLUMNS = 4;

const archivePosition = (slot) => ({
  gridColumn: slot % ARCHIVE_COLUMNS + 1,
  gridRow: Math.floor(slot / ARCHIVE_COLUMNS) + 1,
});

const ACCENTS = [
  { id: 'indigo', label: 'Indigo', value: '#4f46e5', strong: '#3730a3', soft: '#e0e7ff', contrast: '#ffffff' },
  { id: 'coral', label: 'Coral', value: '#e85d4a', strong: '#b83e31', soft: '#ffe0da', contrast: '#ffffff' },
  { id: 'forest', label: 'Forest', value: '#27835c', strong: '#176344', soft: '#d9f3e6', contrast: '#ffffff' },
  { id: 'amber', label: 'Amber', value: '#c97900', strong: '#945600', soft: '#ffedc2', contrast: '#ffffff' },
  { id: 'plum', label: 'Plum', value: '#8c4ab7', strong: '#66328a', soft: '#f1ddff', contrast: '#ffffff' },
];

const ARCHIVE_SPEEDS = [
  { id: 'relaxed', label: 'Relaxed', multiplier: 0.72 },
  { id: 'standard', label: 'Standard', multiplier: 1 },
  { id: 'swift', label: 'Swift', multiplier: 3 },
];

const BACKGROUNDS = [
  { id: 'classic', label: 'Classic' },
  { id: 'cork-board', label: 'Cork board' },
  { id: 'linen-board', label: 'Linen board' },
  { id: 'grid-paper', label: 'Grid paper' },
  { id: 'green-board', label: 'Green board' },
];

const FONTS = [
  { id: 'dm-sans', label: 'DM Sans', stack: "'DM Sans', ui-sans-serif, system-ui, sans-serif" },
  { id: 'inter', label: 'Inter', stack: "Inter, ui-sans-serif, system-ui, sans-serif" },
  { id: 'space-grotesk', label: 'Space Grotesk', stack: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif" },
  { id: 'playfair-display', label: 'Playfair Display', stack: "'Playfair Display', Georgia, serif" },
  { id: 'lora', label: 'Lora', stack: "Lora, Georgia, serif" },
];

function playPaperCrumple() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const now = context.currentTime;
    const duration = 0.24;
    const buffer = context.createBuffer(
      1,
      Math.ceil(context.sampleRate * duration),
      context.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      const time = index / context.sampleRate;
      const burst = (
        Math.exp(-170 * Math.max(0, time - 0.015))
        + 0.75 * Math.exp(-220 * Math.abs(time - 0.075))
        + 0.55 * Math.exp(-250 * Math.abs(time - 0.14))
      );
      samples[index] = (Math.random() * 2 - 1) * Math.min(1, burst) * (1 - time / duration);
    }

    const paper = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    paper.buffer = buffer;
    filter.type = 'lowpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(4200, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + duration);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    paper.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    paper.start(now);
    paper.addEventListener('ended', () => context.close());
  } catch {
    // Sound is optional enhancement; the archive action must never depend on it.
  }
}

function playRestoreSendSwoosh() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const now = context.currentTime;
    const duration = 0.48;
    const noiseBuffer = context.createBuffer(
      1,
      Math.ceil(context.sampleRate * duration),
      context.sampleRate,
    );
    const noise = noiseBuffer.getChannelData(0);
    for (let index = 0; index < noise.length; index += 1) {
      const envelope = Math.sin(Math.PI * index / noise.length);
      noise[index] = (Math.random() * 2 - 1) * envelope;
    }

    const air = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const airGain = context.createGain();
    air.buffer = noiseBuffer;
    filter.type = 'bandpass';
    filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(3800, now + 0.32);
    airGain.gain.setValueAtTime(0.0001, now);
    airGain.gain.exponentialRampToValueAtTime(0.11, now + 0.06);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    air.connect(filter);
    filter.connect(airGain);
    airGain.connect(context.destination);

    const lift = context.createOscillator();
    const liftGain = context.createGain();
    lift.type = 'sine';
    lift.frequency.setValueAtTime(360, now);
    lift.frequency.exponentialRampToValueAtTime(1180, now + 0.3);
    liftGain.gain.setValueAtTime(0.0001, now);
    liftGain.gain.exponentialRampToValueAtTime(0.025, now + 0.08);
    liftGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    lift.connect(liftGain);
    liftGain.connect(context.destination);

    air.start(now);
    lift.start(now);
    lift.stop(now + 0.42);
    air.addEventListener('ended', () => context.close());
  } catch {
    // Sound is optional enhancement; the restore action must never depend on it.
  }
}

function playBurnPoof() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const now = context.currentTime;
    const duration = 0.18;
    const buffer = context.createBuffer(
      1,
      Math.ceil(context.sampleRate * duration),
      context.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      const time = index / context.sampleRate;
      samples[index] = (Math.random() * 2 - 1) * Math.exp(-24 * time);
    }
    const poof = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    poof.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + duration);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    poof.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    poof.start(now);
    poof.addEventListener('ended', () => context.close());
  } catch {
    // Sound is optional enhancement; permanent deletion must never depend on it.
  }
}

function useReducedMotionPreference() {
  const [reduced, setReduced] = useState(
    () => typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

function ArchiveFlight({ flight, onComplete }) {
  const canvasRef = useRef(null);
  const reducedMotion = useReducedMotionPreference();

  useEffect(() => {
    if (reducedMotion || navigator.userAgent.includes('jsdom')) {
      onComplete(flight.id, false);
      return undefined;
    }
    let disposed = false;
    let cleanup = () => {};
    import('./archiveWebGL')
      .then(({ runArchiveWebGL }) => {
        if (disposed || !canvasRef.current) return;
        cleanup = runArchiveWebGL({
          canvas: canvasRef.current,
          flight,
          onPhase: () => {},
          onComplete: () => onComplete(flight.id, true, flight.speed),
          onFailure: () => onComplete(flight.id, false),
        });
      })
      .catch(() => onComplete(flight.id, false));
    return () => {
      disposed = true;
      cleanup();
    };
  }, [flight, onComplete, reducedMotion]);

  if (reducedMotion) return null;
  return (
    <canvas
      ref={canvasRef}
      className="archive-physics-canvas"
      data-archive-flight={flight.id}
      data-animation-treatment={flight.treatment.id}
      data-animation-family={flight.treatment.family}
      aria-hidden="true"
    />
  );
}

function RestoreFlight({ flight, onComplete }) {
  const canvasRef = useRef(null);
  const reducedMotion = useReducedMotionPreference();

  useEffect(() => {
    if (reducedMotion || navigator.userAgent.includes('jsdom')) {
      onComplete(flight.id);
      return undefined;
    }
    let disposed = false;
    let cleanup = () => {};
    import('./restoreWebGL')
      .then(({ runRestoreWebGL }) => {
        if (disposed || !canvasRef.current) return;
        cleanup = runRestoreWebGL({
          canvas: canvasRef.current,
          flight,
          onPhase: () => {},
          onComplete: () => onComplete(flight.id),
          onFailure: () => onComplete(flight.id),
        });
      })
      .catch(() => onComplete(flight.id));
    return () => {
      disposed = true;
      cleanup();
    };
  }, [flight, onComplete, reducedMotion]);

  if (reducedMotion) return null;
  return (
    <canvas
      ref={canvasRef}
      className="restore-physics-canvas"
      data-restore-flight={flight.id}
      data-animation-treatment={flight.treatment.id}
      data-animation-family={flight.treatment.family}
      aria-hidden="true"
    />
  );
}

function BurnFlight({ flight, onComplete }) {
  const canvasRef = useRef(null);
  const ghostRef = useRef(null);
  const reducedMotion = useReducedMotionPreference();

  useEffect(() => {
    if (reducedMotion || navigator.userAgent.includes('jsdom')) {
      onComplete(flight.id);
      return undefined;
    }
    let disposed = false;
    let cleanup = () => {};
    import('./burnWebGL')
      .then(({ runBurnWebGL }) => {
        if (disposed || !canvasRef.current) return;
        cleanup = runBurnWebGL({
          canvas: canvasRef.current,
          ghost: ghostRef.current,
          flight,
          onComplete: () => onComplete(flight.id),
          onFailure: () => onComplete(flight.id),
        });
      })
      .catch(() => onComplete(flight.id));
    return () => {
      disposed = true;
      cleanup();
    };
  }, [flight, onComplete, reducedMotion]);

  if (reducedMotion) return null;
  return (
    <div className="burn-effect" aria-hidden="true">
      <article
        ref={ghostRef}
        className={`note archived-note burn-note-ghost note-${flight.note.color} note-treatment-${flight.treatment.id} burn-family-${flight.treatment.family}`}
        style={{
          '--note-surface': flight.treatment.surface,
          left: flight.sourceX - flight.width / 2,
          top: flight.sourceY - flight.height / 2,
          width: flight.width,
          height: flight.height,
        }}
      >
        <header className="note-bar"><PinOff size={17} /></header>
        <MarkdownView source={flight.note.content} />
      </article>
      <canvas
        ref={canvasRef}
        className="burn-physics-canvas"
        data-burn-flight={flight.id}
        data-animation-treatment={flight.treatment.id}
        data-animation-family={flight.treatment.family}
      />
    </div>
  );
}

function usePersist() {
  const save = useBoard((state) => state.save);
  const canvases = useBoard((state) => state.canvases);
  const selectedCanvas = useBoard((state) => state.selectedCanvas);

  useEffect(() => {
    const timeout = window.setTimeout(save, 160);
    return () => window.clearTimeout(timeout);
  }, [canvases, selectedCanvas, save]);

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

function Note({ note, treatment, editing, onArchive, onEdit, onFinish }) {
  const animationTreatment = noteAnimationTreatment(treatment, note.color);
  const treatmentStyle = animationTreatment.surfaceOverride
    ? { '--note-surface': animationTreatment.surface }
    : {};
  const updateNote = useBoard((state) => state.updateNote);
  const updateNoteContent = useBoard((state) => state.updateNoteContent);
  const undoNote = useBoard((state) => state.undoNote);
  const redoNote = useBoard((state) => state.redoNote);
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
      className={`note note-${note.color} note-treatment-${treatment} ${editing ? 'is-editing' : ''}`}
      style={{ ...treatmentStyle, left: note.x, top: note.y }}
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
              <button type="button" className="gamepad-button--palette" aria-label="Change note color" disabled={editing}>
                <Palette size={17} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="menu color-menu" sideOffset={6}>
                {COLORS.filter((color) => (
                  color.id !== 'transparent' || noteTreatmentSupportsTransparent(treatment)
                )).map((color) => (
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
            className="gamepad-button--danger"
            aria-label="Archive note"
            disabled={editing}
            onClick={(event) => onArchive(note, event.currentTarget)}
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

function ArchivedNote({
  note,
  treatment,
  archiveSlot,
  onRestore,
  onDelete,
}) {
  const position = archivePosition(archiveSlot);
  const animationTreatment = noteAnimationTreatment(treatment, note.color);
  const treatmentStyle = animationTreatment.surfaceOverride
    ? { '--note-surface': animationTreatment.surface }
    : {};
  const [CrumpleBody, setCrumpleBody] = useState(null);

  useEffect(() => {
    let cancelled = false;
    archivedCrumpleModule
      .then((module) => {
        if (!cancelled) setCrumpleBody(() => module.ArchivedNoteCrumple);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const noteBody = <MarkdownView source={note.content} />;
  const actions = (
    <div className="archived-note-actions">
      <button
        className="delete-note-permanently"
        type="button"
        aria-label="Delete permanently"
        onClick={(event) => onDelete(note, event.currentTarget)}
      >
        <X size={15} />
      </button>
      <button
        className="restore-note"
        type="button"
        aria-label="Restore"
        onClick={(event) => onRestore(note, event.currentTarget)}
      >
        <Pin size={15} />
      </button>
    </div>
  );

  return (
    CrumpleBody ? (
      <CrumpleBody
        as="article"
        className="archived-note"
        style={{ ...position, ...treatmentStyle }}
        seed={note.id}
        surfaceColor={animationTreatment.surface}
        captureKey={`${note.id}:${note.content}:${note.color}:${treatment}`}
        controls={actions}
      >
        <div
          className={`note note-${note.color} note-treatment-${treatment}`}
          style={position}
        >
          <header className="note-bar">
            <PinOff size={17} aria-label="Archived" />
          </header>
          <div className="archived-note-body">
            {noteBody}
          </div>
        </div>
      </CrumpleBody>
    ) : (
      <article
        className={`note archived-note archived-note--loading note-${note.color} note-treatment-${treatment}`}
        style={{ ...position, ...treatmentStyle }}
      >
        <header className="note-bar">
          <PinOff size={17} aria-label="Archived" />
          {actions}
        </header>
        <div className="archived-note-body">{noteBody}</div>
      </article>
    )
  );
}

export function App() {
  usePersist();
  const {
    canvases,
    selectedCanvas,
    addCanvas,
    addNote,
    archiveNote,
    restoreNote,
    deleteNote,
    deleteArchivedNotes,
    replaceBoard,
    selectCanvas,
    updateTheme,
    save,
  } = useBoard();
  const canvas = canvases.find((item) => item.id === selectedCanvas) ?? canvases[0];
  const theme = { ...DEFAULT_THEME, ...canvas.theme };
  const [showArchive, setShowArchive] = useState(false);
  const [archiveLayout, setArchiveLayout] = useState({ slots: {}, columns: 1 });
  const [confirmArchiveDelete, setConfirmArchiveDelete] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [flights, setFlights] = useState([]);
  const [restoreFlights, setRestoreFlights] = useState([]);
  const [burns, setBurns] = useState([]);
  const [binBump, setBinBump] = useState(false);
  const [status, setStatus] = useState('');
  const tabsRef = useRef(null);
  const topbarRef = useRef(null);
  const binRef = useRef(null);
  const archiveCloseRef = useRef(null);
  const importInputRef = useRef(null);
  const [showCanvasScrollCue, setShowCanvasScrollCue] = useState(false);
  const [previewNoteTreatment, setPreviewNoteTreatment] = useState(null);
  const palette = THEMES[theme.mode];
  const accent = ACCENTS.find((item) => item.id === theme.accent) ?? ACCENTS[0];
  const background = BACKGROUNDS.find((item) => item.id === theme.background) ?? BACKGROUNDS[0];
  const font = FONTS.find((item) => item.id === theme.font) ?? FONTS[0];
  const archiveSpeed = ARCHIVE_SPEEDS.find((item) => item.id === theme.archiveSpeed) ?? ARCHIVE_SPEEDS[1];
  const selectedNoteTreatment = resolveNoteTreatment(theme.noteTreatment);
  const visibleNoteTreatment = resolveNoteTreatment(previewNoteTreatment ?? selectedNoteTreatment.id);
  const css = useMemo(
    () => ({
      '--canvas': palette.canvas,
      '--ink': palette.ink,
      '--chrome': palette.chrome,
      '--accent': accent.value,
      '--accent-strong': accent.strong,
      '--accent-soft': accent.soft,
      '--accent-contrast': accent.contrast,
      '--app-font': font.stack,
    }),
    [accent, font, palette],
  );
  const notesInArchiveFlight = new Set(flights.map((flight) => flight.noteId));
  const notesInRestoreFlight = new Set(restoreFlights.map((flight) => flight.noteId));
  // The store changes immediately so the action is durable, but the moving note
  // is withheld from its destination until the transient effect has finished.
  const visibleNotes = canvas.notes.filter((note) => note.pinned && !notesInRestoreFlight.has(note.id));
  const archivedNotes = canvas.notes.filter((note) => !note.pinned && !notesInArchiveFlight.has(note.id));

  const beginEdit = (id) => {
    save();
    setEditingNoteId(id);
  };

  const createNote = (point = { x: 160, y: 130 }) => {
    if (showArchive) return;
    const renderedNotes = [...document.querySelectorAll('.board > .note')];
    const occupiedNotes = visibleNotes.map((note, index) => ({
      ...note,
      width: renderedNotes[index]?.offsetWidth || 300,
      height: renderedNotes[index]?.offsetHeight || 210,
    }));
    const id = addNote(
      point,
      { width: window.innerWidth, height: window.innerHeight },
      occupiedNotes,
    );
    setEditingNoteId(id);
  };

  const updateCanvasScrollCue = () => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    setShowCanvasScrollCue(tabs.scrollWidth - tabs.clientWidth - tabs.scrollLeft > 2);
  };

  useLayoutEffect(() => {
    updateCanvasScrollCue();
    window.addEventListener('resize', updateCanvasScrollCue);
    return () => window.removeEventListener('resize', updateCanvasScrollCue);
  }, [canvases.length]);

  const openArchive = () => {
    save();
    setEditingNoteId(null);
    const archived = canvas.notes.filter((note) => !note.pinned);
    setArchiveLayout({
      slots: Object.fromEntries(archived.map((note, index) => [note.id, index])),
      columns: Math.max(1, Math.min(ARCHIVE_COLUMNS, archived.length)),
    });
    setShowArchive(true);
  };

  const closeArchive = useCallback(() => {
    setShowArchive(false);
    setConfirmArchiveDelete(false);
    window.requestAnimationFrame(() => binRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!showArchive) return undefined;
    archiveCloseRef.current?.focus();
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') closeArchive();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [closeArchive, showArchive]);

  const archiveWithFlight = (note, origin) => {
    const sourceNote = origin.closest('.note');
    const source = sourceNote?.getBoundingClientRect();
    const bin = binRef.current?.getBoundingClientRect();
    const id = `${note.id}-${Date.now()}-${Math.random()}`;
    if (source && bin) {
      const readableLines = note.content
        .split('\n')
        .map((line) => line.replace(/^#{1,6}\s+|^[-*+]\s+|^>\s?/, '').replace(/[*_`~]/g, '').trim())
        .filter(Boolean);
      setFlights((current) => [...current, {
        id,
        noteId: note.id,
        // Capture computed CSS before removal so authored surfaces survive the flight.
        treatment: {
          ...noteAnimationTreatment(selectedNoteTreatment.id, note.color),
          surface: getComputedStyle(sourceNote).backgroundColor,
        },
        color: note.color,
        title: readableLines[0] ?? 'Untitled note',
        excerpt: readableLines.slice(1, 3).join(' · '),
        seed: window.__CRUMPLE_ARCHIVE_SEED__ ?? id,
        sourceX: source.left + source.width / 2,
        sourceY: source.top + source.height / 2,
        binX: bin.left + bin.width / 2,
        binY: bin.top + bin.height / 2,
        width: source.width,
        height: source.height,
        speed: archiveSpeed.multiplier,
      }]);
    }
    if (theme.effectsSound) playPaperCrumple();
    archiveNote(note.id);
    save();
    setEditingNoteId(null);
    setStatus('Note archived');
  };

  const restoreWithFlight = (note, origin) => {
    const sourceNote = origin.closest('.archived-note') ?? origin.closest('.note');
    const source = sourceNote?.getBoundingClientRect();
    const topbar = topbarRef.current?.getBoundingClientRect();
    const id = `restore-${note.id}-${Date.now()}-${Math.random()}`;
    if (source && topbar) {
      const readableLines = note.content
        .split('\n')
        .map((line) => line.replace(/^#{1,6}\s+|^[-*+]\s+|^>\s?/, '').replace(/[*_`~]/g, '').trim())
        .filter(Boolean);
      setRestoreFlights((current) => [...current, {
        id,
        noteId: note.id,
        treatment: {
          ...noteAnimationTreatment(selectedNoteTreatment.id, note.color),
          surface: noteAnimationTreatment(selectedNoteTreatment.id, note.color).surface,
        },
        color: note.color,
        title: readableLines[0] ?? 'Untitled note',
        excerpt: readableLines.slice(1, 3).join(' · '),
        seed: window.__CRUMPLE_RESTORE_SEED__ ?? id,
        sourceX: source.left + source.width / 2,
        sourceY: source.top + source.height / 2,
        targetX: topbar.left + topbar.width / 2,
        targetY: topbar.top + topbar.height / 2,
        width: source.width,
        height: source.height,
        speed: archiveSpeed.multiplier,
      }]);
    }
    if (theme.effectsSound) playRestoreSendSwoosh();
    restoreNote(note.id);
    save();
    setStatus('Note restored');
  };

  const deleteWithBurn = (note, origin) => {
    const sourceNote = origin.closest('.archived-note') ?? origin.closest('.note');
    const source = sourceNote?.getBoundingClientRect();
    const id = `burn-${note.id}-${Date.now()}-${Math.random()}`;
    if (source) {
      setBurns((current) => [...current, {
        id,
        note,
        treatment: {
          ...noteAnimationTreatment(selectedNoteTreatment.id, note.color),
          surface: noteAnimationTreatment(selectedNoteTreatment.id, note.color).surface,
        },
        seed: window.__CRUMPLE_BURN_SEED__ ?? id,
        sourceX: source.left + source.width / 2,
        sourceY: source.top + source.height / 2,
        width: source.width,
        height: source.height,
        speed: archiveSpeed.multiplier,
      }]);
    }
    if (theme.effectsSound) playBurnPoof();
    deleteNote(note.id);
    save();
    setStatus('Note permanently deleted');
  };

  const deleteAllArchived = () => {
    if (!archivedNotes.length) return;
    deleteArchivedNotes();
    save();
    setConfirmArchiveDelete(false);
    setStatus(`${archivedNotes.length} archived ${archivedNotes.length === 1 ? 'note' : 'notes'} permanently deleted`);
  };

  const exportBoard = () => {
    const archive = createBoardArchive({ canvases, selectedCanvas });
    const url = URL.createObjectURL(new Blob([archive], { type: 'application/zip' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `crumple-backup-${new Date().toISOString().slice(0, 10)}.zip`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus('Board exported');
  };

  const importBoard = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      replaceBoard(readBoardArchive(await file.arrayBuffer()));
      save();
      setShowArchive(false);
      setEditingNoteId(null);
      setStatus('Board imported');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not import this backup.');
    }
  };

  const completeFlight = useCallback((id, animated = true, speed = 1) => {
    setFlights((current) => current.filter((flight) => flight.id !== id));
    if (animated) {
      setBinBump(true);
      window.setTimeout(() => setBinBump(false), 260 / speed);
    }
  }, []);

  const completeRestoreFlight = useCallback((id) => {
    setRestoreFlights((current) => current.filter((flight) => flight.id !== id));
  }, []);

  const completeBurn = useCallback((id) => {
    setBurns((current) => current.filter((burn) => burn.id !== id));
  }, []);

  return (
    <main className={`app app--${theme.mode}`} style={css}>
      <header
        ref={topbarRef}
        className={`topbar board-background-${background.id}`}
      >
        <div className="brand">
          <img className="brand-mark" src="/pinned-note-logo.png" alt="" />
          <span>crumple</span>
        </div>
        <div className="canvas-switcher">
          <nav
            ref={tabsRef}
            className="canvas-tabs"
            aria-label="Canvases"
            onScroll={updateCanvasScrollCue}
          >
            {canvases.map((item) => (
              <button
                key={item.id}
                className={`canvas-tab ${item.id === selectedCanvas ? 'is-selected' : ''}`}
                type="button"
                aria-pressed={item.id === selectedCanvas}
                onClick={() => {
                  save();
                  selectCanvas(item.id);
                  setShowArchive(false);
                  setEditingNoteId(null);
                }}
              >
                {item.name}
              </button>
            ))}
            <button
              className="canvas-tab canvas-add"
              type="button"
              aria-label="New canvas"
              onClick={() => {
                const name = window.prompt('Name this canvas');
                if (name !== null) addCanvas(name);
              }}
            >
              <CirclePlus size={16} />
            </button>
          </nav>
          {showCanvasScrollCue && <span className="canvas-scroll-cue" aria-hidden="true"><ChevronRight size={18} /></span>}
        </div>
        <div className="top-actions">
          <Button variant="primary" onClick={() => createNote()}>
            <CirclePlus size={17} />New note
          </Button>
          <Button variant="icon" aria-label="Export board backup" onClick={exportBoard}>
            <span className="transfer-icon transfer-icon--export" aria-hidden="true">
              <Download size={20} strokeWidth={2.1} />
            </span>
          </Button>
          <Button variant="icon" aria-label="Choose board backup to import" onClick={() => importInputRef.current?.click()}>
            <span className="transfer-icon transfer-icon--import" aria-hidden="true">
              <Upload size={20} strokeWidth={2.1} />
            </span>
          </Button>
          <input ref={importInputRef} className="sr-only" type="file" aria-label="Import board backup" accept="application/zip,.zip" onChange={importBoard} />
          <DropdownMenu.Root
            onOpenChange={(open) => {
              if (!open) setPreviewNoteTreatment(null);
            }}
          >
            <DropdownMenu.Trigger asChild>
              <Button variant="icon" className="palette-button" aria-label="Choose accent color">
                <span className="palette-button-icon" aria-hidden="true">
                  <Paintbrush size={18} strokeWidth={2.2} />
                </span>
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="menu" sideOffset={8} align="end">
                {ACCENTS.map((item) => (
                  <DropdownMenu.Item
                    key={item.id}
                    className="menu-item"
                    onSelect={() => updateTheme({ accent: item.id })}
                  >
                    <span className="accent-swatch" style={{ background: item.value }} />
                    {item.label}{accent.id === item.id && <Check size={14} />}
                  </DropdownMenu.Item>
                ))}
                <DropdownMenu.Separator className="menu-divider" />
                <DropdownMenu.Item
                  className="menu-item"
                  onSelect={() => updateTheme({ effectsSound: !theme.effectsSound })}
                >
                  Effects sound{theme.effectsSound && <Check size={14} />}
                </DropdownMenu.Item>
                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger className="menu-item">
                    Archive speed
                    <span className="menu-value">{archiveSpeed.label}</span>
                    <ChevronRight size={14} />
                  </DropdownMenu.SubTrigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.SubContent className="menu" sideOffset={6} alignOffset={-5}>
                      {ARCHIVE_SPEEDS.map((item) => (
                        <DropdownMenu.Item
                          key={item.id}
                          className="menu-item"
                          onSelect={() => updateTheme({ archiveSpeed: item.id })}
                        >
                          {item.label}
                          {archiveSpeed.id === item.id && <Check size={14} />}
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.SubContent>
                  </DropdownMenu.Portal>
                </DropdownMenu.Sub>
                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger className="menu-item">
                    Background
                    <span className="menu-value">{background.label}</span>
                    <ChevronRight size={14} />
                  </DropdownMenu.SubTrigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.SubContent className="menu" sideOffset={6} alignOffset={-5}>
                      {BACKGROUNDS.map((item) => (
                        <DropdownMenu.Item
                          key={item.id}
                          className="menu-item"
                          onSelect={() => updateTheme({ background: item.id })}
                        >
                          <span className={`background-swatch background-swatch--${item.id}`} aria-hidden="true" />
                          {item.label}
                          {background.id === item.id && <Check size={14} />}
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.SubContent>
                  </DropdownMenu.Portal>
                </DropdownMenu.Sub>
                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger className="menu-item">
                    Typography
                    <span className="menu-value">{font.label}</span>
                    <ChevronRight size={14} />
                  </DropdownMenu.SubTrigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.SubContent className="menu" sideOffset={6} alignOffset={-5}>
                      {FONTS.map((item) => (
                        <DropdownMenu.Item
                          key={item.id}
                          className="menu-item"
                          onSelect={() => updateTheme({ font: item.id })}
                        >
                          {item.label}
                          {font.id === item.id && <Check size={14} />}
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.SubContent>
                  </DropdownMenu.Portal>
                </DropdownMenu.Sub>
                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger className="menu-item">
                    Note style
                    <span className="menu-value">{selectedNoteTreatment.label}</span>
                    <ChevronRight size={14} />
                  </DropdownMenu.SubTrigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.SubContent className="menu treatment-menu" sideOffset={6} alignOffset={-5}>
                      <DropdownMenu.Item
                        className="menu-item"
                        onSelect={() => updateTheme({ noteTreatment: 'classic' })}
                        onPointerMove={() => setPreviewNoteTreatment('classic')}
                        onFocus={() => setPreviewNoteTreatment('classic')}
                      >
                        Classic
                        {selectedNoteTreatment.id === 'classic' && <Check size={14} />}
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator className="menu-divider" />
                      {NOTE_TREATMENT_GROUPS.map((group) => {
                        const treatments = NOTE_TREATMENTS.filter((item) => (
                          item.group === group.id && item.id !== 'classic'
                        ));
                        return (
                          <DropdownMenu.Sub key={group.id}>
                            <DropdownMenu.SubTrigger className="menu-item">
                              {group.label}
                              {treatments.some((item) => item.id === selectedNoteTreatment.id) && (
                                <span className="menu-value">{selectedNoteTreatment.label}</span>
                              )}
                              <ChevronRight size={14} />
                            </DropdownMenu.SubTrigger>
                            <DropdownMenu.Portal>
                              <DropdownMenu.SubContent className="menu treatment-menu" sideOffset={6} alignOffset={-5}>
                                {treatments.map((item) => (
                                  <DropdownMenu.Item
                                    key={item.id}
                                    className="menu-item"
                                    onSelect={() => updateTheme({ noteTreatment: item.id })}
                                    onPointerMove={() => setPreviewNoteTreatment(item.id)}
                                    onFocus={() => setPreviewNoteTreatment(item.id)}
                                  >
                                    {item.label}
                                    {selectedNoteTreatment.id === item.id && <Check size={14} />}
                                  </DropdownMenu.Item>
                                ))}
                              </DropdownMenu.SubContent>
                            </DropdownMenu.Portal>
                          </DropdownMenu.Sub>
                        );
                      })}
                    </DropdownMenu.SubContent>
                  </DropdownMenu.Portal>
                </DropdownMenu.Sub>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          <Button
            variant="icon"
            className={`theme-button theme-button--${theme.mode === 'light' ? 'dark' : 'light'}`}
            aria-label={`Use ${theme.mode === 'light' ? 'dark' : 'light'} mode`}
            onClick={() => updateTheme({ mode: theme.mode === 'light' ? 'dark' : 'light' })}
          >
            {theme.mode === 'light' ? (
              <span className="theme-button-icon" aria-hidden="true">
                <Moon className="theme-button-moon" size={19} strokeWidth={2.2} />
                <span className="theme-button-star theme-button-star--large" />
                <span className="theme-button-star theme-button-star--small" />
              </span>
            ) : (
              <span className="theme-button-icon" aria-hidden="true">
                <Sun className="theme-button-sun" size={20} strokeWidth={2.1} />
                <Paintbrush className="theme-button-brush" size={10} strokeWidth={2.4} />
              </span>
            )}
          </Button>
        </div>
      </header>

      <section
        className={`board board-background-${background.id}`}
        aria-label={`${canvas.name} canvas`}
        onClick={(event) => {
          if (event.target === event.currentTarget) setEditingNoteId(null);
        }}
        onDoubleClick={(event) => {
          if (event.target !== event.currentTarget) return;
          createNote({ x: event.clientX - 145, y: event.clientY - 40 });
        }}
      >
        {visibleNotes.map((note) => (
          <Note
            key={note.id}
            note={note}
            treatment={visibleNoteTreatment.id}
            editing={editingNoteId === note.id}
            onArchive={archiveWithFlight}
            onEdit={() => beginEdit(note.id)}
            onFinish={() => setEditingNoteId((current) => (current === note.id ? null : current))}
          />
        ))}
        {!visibleNotes.length && (
          <button className="empty-board-action" type="button" onClick={() => createNote()}>
            <CirclePlus size={20} />Create your first note
          </button>
        )}
      </section>
      <Dustbin
        binRef={binRef}
        onOpenArchive={openArchive}
        bump={binBump}
        speed={archiveSpeed.multiplier}
        type="basket"
        basketVariant="enamel"
      />
      {showArchive && (
        <div className="archive-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeArchive();
        }}>
          <section
            className="archive-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-modal-title"
          >
            <header className="archive-modal-header">
              <div>
                <h1 id="archive-modal-title">Archive</h1>
                <p>{canvas.name} canvas</p>
              </div>
              <div className="archive-modal-actions">
                {archivedNotes.length > 0 && !confirmArchiveDelete && (
                  <button
                    className="delete-all-archived"
                    type="button"
                    onClick={() => setConfirmArchiveDelete(true)}
                  >
                    <Trash2 size={16} /> Delete all
                  </button>
                )}
                {confirmArchiveDelete && (
                  <div className="archive-delete-confirmation" role="group" aria-label="Confirm delete all archived notes">
                    <span>Delete all archived notes?</span>
                    <button type="button" className="secondary-button" onClick={() => setConfirmArchiveDelete(false)}>Cancel</button>
                    <button type="button" className="delete-all-archived" onClick={deleteAllArchived}>Delete all</button>
                  </div>
                )}
                <button
                  ref={archiveCloseRef}
                  className="icon-button archive-modal-close"
                  type="button"
                  aria-label="Close archive"
                  onClick={closeArchive}
                >
                  <X size={20} />
                </button>
              </div>
            </header>
            <div
              className="archive-board"
              style={{ '--archive-columns': archiveLayout.columns }}
              role="region"
              aria-label={`${canvas.name} archive canvas`}
            >
              {archivedNotes.map((note) => (
                <ArchivedNote
                  key={note.id}
                  note={note}
                  treatment={visibleNoteTreatment.id}
                  archiveSlot={archiveLayout.slots[note.id] ?? canvas.notes.indexOf(note)}
                  onRestore={restoreWithFlight}
                  onDelete={deleteWithBurn}
                />
              ))}
              {!archivedNotes.length && <p className="empty-board">No archived notes.</p>}
            </div>
          </section>
        </div>
      )}
      <div className="archive-flight-layer" aria-hidden="true">
        {flights.map((flight) => <ArchiveFlight key={flight.id} flight={flight} onComplete={completeFlight} />)}
        {restoreFlights.map((flight) => (
          <RestoreFlight
            key={flight.id}
            flight={flight}
            onComplete={completeRestoreFlight}
          />
        ))}
        {burns.map((burn) => (
          <BurnFlight key={burn.id} flight={burn} onComplete={completeBurn} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{status}</p>
    </main>
  );
}
