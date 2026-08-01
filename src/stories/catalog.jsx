import React, { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Check,
  ChevronRight,
  CirclePlus,
  Download,
  GripHorizontal,
  Moon,
  Palette,
  Paintbrush,
  Pin,
  PinOff,
  Upload,
  Redo2,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { MarkdownView } from '../App';
import { Button } from '../Button';
import { NOTE_TREATMENTS } from '../noteTreatments';
export { NOTE_TREATMENTS } from '../noteTreatments';

export const NOTE_COLORS = [
  { id: 'sun', label: 'Yellow', value: '#ffec99' },
  { id: 'blush', label: 'Pink', value: '#ffc6c0' },
  { id: 'sky', label: 'Blue', value: '#bce5fa' },
  { id: 'mint', label: 'Green', value: '#c8ebcd' },
  { id: 'lilac', label: 'Purple', value: '#dbcafa' },
];

export const ACCENTS = [
  { id: 'indigo', label: 'Indigo', value: '#4f46e5', soft: '#e0e7ff' },
  { id: 'coral', label: 'Coral', value: '#e85d4a', soft: '#ffe0da' },
  { id: 'forest', label: 'Forest', value: '#27835c', soft: '#d9f3e6' },
  { id: 'amber', label: 'Amber', value: '#c97900', soft: '#ffedc2' },
  { id: 'plum', label: 'Plum', value: '#8c4ab7', soft: '#f1ddff' },
];

export const sampleMarkdown = [
  '# Product direction',
  '',
  'Keep the canvas **calm** and the note source exact.',
  '',
  '- One focused editor',
  '- Render everything else',
  '',
  '> The interface should feel physical, not modal.',
].join('\n');

export function PrimaryButton({ children = 'New note' }) {
  return (
    <Button variant="primary">
      <CirclePlus size={17} />
      {children}
    </Button>
  );
}

export function SecondaryButton({ children = 'Secondary action' }) {
  return (
    <button className="secondary-button" type="button">
      {children}
    </button>
  );
}

export function DestructiveButton({ children = 'Archive note' }) {
  return (
    <button className="destructive-button" type="button">
      <X size={17} />
      {children}
    </button>
  );
}

export function IconButton({ label = 'Pin note', pressed = false, disabled = false }) {
  return (
    <Button
      variant="icon"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
    >
      <Pin size={17} />
    </Button>
  );
}

export function TransferButton({ direction = 'export' }) {
  const isExport = direction === 'export';

  return (
    <Button
      variant="icon"
      aria-label={isExport ? 'Export board backup' : 'Choose board backup to import'}
    >
      <span className={`transfer-icon transfer-icon--${direction}`} aria-hidden="true">
        {isExport
          ? <Download size={20} strokeWidth={2.1} />
          : <Upload size={20} strokeWidth={2.1} />}
      </span>
    </Button>
  );
}

export function ThemeButton({ mode = 'dark' }) {
  const isDark = mode === 'dark';

  return (
    <Button variant="icon" className={`theme-button theme-button--${mode}`} aria-label={`Use ${isDark ? 'dark' : 'light'} mode`}>
      {isDark ? (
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
  );
}

export function CanvasTabs({
  initialCanvases = ['Product', 'Research'],
  initialSelectedCanvas = 'Product',
  showScrollCue = false,
  highlight = 'filled',
}) {
  const [canvases, setCanvases] = useState(initialCanvases);
  const [selectedCanvas, setSelectedCanvas] = useState(initialSelectedCanvas);

  return (
    <div className="canvas-switcher">
      <nav className={`canvas-tabs canvas-tabs--${highlight}`} aria-label="Canvases">
        {canvases.map((canvas) => (
          <button
            className={`canvas-tab ${canvas === selectedCanvas ? 'is-selected' : ''}`}
            type="button"
            aria-pressed={canvas === selectedCanvas}
            key={canvas}
            onClick={() => setSelectedCanvas(canvas)}
          >
            {canvas}
          </button>
        ))}
        <button
          className="canvas-tab canvas-add"
          type="button"
          aria-label="New canvas"
          onClick={() => {
            const nextCanvas = `Untitled ${canvases.length + 1}`;
            setCanvases((current) => [...current, nextCanvas]);
            setSelectedCanvas(nextCanvas);
          }}
        >
          <CirclePlus size={16} />
        </button>
      </nav>
      {showScrollCue && <span className="canvas-scroll-cue" aria-hidden="true"><ChevronRight size={18} /></span>}
    </div>
  );
}

export function ColorMenu() {
  const [selectedColor, setSelectedColor] = useState(NOTE_COLORS[0].id);
  const selectedLabel = NOTE_COLORS.find((color) => color.id === selectedColor)?.label;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button className="icon-button palette-button" type="button" aria-label={`Choose note color: ${selectedLabel}`}>
          <Palette size={17} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu color-menu" sideOffset={6}>
          {NOTE_COLORS.map((color) => (
            <DropdownMenu.Item
              className="menu-item"
              key={color.id}
              onSelect={() => setSelectedColor(color.id)}
            >
              <span className={`color-swatch note-${color.id}`} />
              {color.label}
              {selectedColor === color.id && <Check size={15} />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function AppearanceMenu() {
  const [speed, setSpeed] = useState('standard');
  const selectedSpeed = { relaxed: 'Relaxed', standard: 'Standard', swift: 'Swift' }[speed];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button className="icon-button palette-button" type="button" aria-label="Choose accent color">
          <span className="palette-button-icon" aria-hidden="true">
            <Paintbrush size={18} strokeWidth={2.2} />
          </span>
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu" sideOffset={6}>
          <DropdownMenu.Item className="menu-item">Indigo <Check size={14} /></DropdownMenu.Item>
          <DropdownMenu.Separator className="menu-divider" />
          <DropdownMenu.Item className="menu-item">Effects sound</DropdownMenu.Item>
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger className="menu-item">
              Archive speed
              <span className="menu-value">{selectedSpeed}</span>
              <ChevronRight size={14} />
            </DropdownMenu.SubTrigger>
            <DropdownMenu.Portal>
              <DropdownMenu.SubContent className="menu" sideOffset={6} alignOffset={-5}>
                {[
                  ['relaxed', 'Relaxed'],
                  ['standard', 'Standard'],
                  ['swift', 'Swift'],
                ].map(([id, label]) => (
                  <DropdownMenu.Item className="menu-item" key={id} onSelect={() => setSpeed(id)}>
                    {label}{speed === id && <Check size={14} />}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.SubContent>
            </DropdownMenu.Portal>
          </DropdownMenu.Sub>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function NotePreview({
  color = 'sun',
  state = 'resting',
  treatment = 'classic',
  content = sampleMarkdown,
}) {
  const editing = state === 'editing';
  const archived = state === 'archived';

  return (
    <article
      className={`note note-${color} note-treatment-${treatment} ${editing ? 'is-editing' : ''} ${archived ? 'archived-note' : ''}`}
      aria-label={`${color} note, ${state}, ${treatment}`}
    >
      <header className="note-bar">
        {archived ? (
          <span>Archived note</span>
        ) : (
          <button className="move-handle" type="button" aria-label="Move note" disabled={editing}>
            <GripHorizontal size={18} />
          </button>
        )}
        <div className="note-actions">
          <button type="button" aria-label="Undo note edit" disabled>
            <Undo2 size={16} />
          </button>
          <button type="button" aria-label="Redo note edit" disabled>
            <Redo2 size={16} />
          </button>
          {!archived && (
            <button type="button" className="gamepad-button--palette" aria-label="Change note color">
              <Palette size={17} />
            </button>
          )}
          {archived ? (
            <>
              <button type="button" className="delete-note-permanently" aria-label="Delete permanently">
                <X size={15} />
              </button>
              <button type="button" className="restore-note" aria-label="Restore">
                <Pin size={15} />
              </button>
            </>
          ) : (
            <button type="button" className="gamepad-button--danger" aria-label="Archive note">
              <X size={17} />
            </button>
          )}
        </div>
      </header>
      {editing ? (
        <div className="markdown-view">
          <h1>Product direction</h1>
          <p className="active-markdown-block">
            <textarea
              className="inline-block-editor"
              aria-label="Edit Markdown block"
              rows={2}
              readOnly
              value="Keep the canvas **calm** and the note source exact."
            />
          </p>
          <ul>
            <li>One focused editor</li>
            <li>Render everything else</li>
          </ul>
        </div>
      ) : (
        <MarkdownView source={content} onEdit={() => {}} />
      )}
    </article>
  );
}

export function EmptyBoardAction() {
  return (
    <button className="empty-board-action" type="button">
      <CirclePlus size={18} />
      Create your first note
    </button>
  );
}
