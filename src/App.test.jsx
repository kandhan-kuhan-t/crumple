import React from 'react';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App, MarkdownView } from './App';
import { crumpleFilterId } from './archivedNoteCrumple.jsx';
import { DEFAULT_THEME, STORAGE_KEY, useBoard } from './store';

const markdown = [
  '# Project plan',
  '',
  'A **bold** idea with _emphasis_ and [a link](https://example.com).',
  '',
  '- First',
  '- Second',
  '',
  '- [x] Shipped',
  '',
  '~~obsolete~~',
  '',
  '| Item | Owner |',
  '| --- | --- |',
  '| Editor | Me |',
  '',
  '`inline`',
].join('\n');

const resetBoard = (notes = [{
  id: 'welcome',
  content: markdown,
  color: 'sun',
  x: 40,
  y: 100,
  pinned: true,
  updatedAt: 1,
}]) => {
  localStorage.clear();
  useBoard.setState({
    canvases: [{ id: 'default', name: 'Default', notes, theme: { ...DEFAULT_THEME } }],
    selectedCanvas: 'default',
  });
};

describe('Markdown viewing', () => {
  beforeEach(() => resetBoard());

  it('renders semantic Markdown instead of raw source', () => {
    render(<MarkdownView source={markdown} onEdit={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Project plan', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('bold')).toHaveProperty('tagName', 'STRONG');
    expect(screen.getByText('emphasis')).toHaveProperty('tagName', 'EM');
    expect(screen.getByRole('link', { name: 'a link' })).toHaveAttribute('href', 'https://example.com');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByText('obsolete')).toHaveProperty('tagName', 'DEL');
    expect(screen.queryByText('# Project plan')).not.toBeInTheDocument();
  });

  it('keeps raw HTML and unsafe URLs inert', () => {
    const { container } = render(
      <MarkdownView
        source={'<script>window.pwned = true</script>\n\n[bad](javascript:alert(1))\n\n<img src=x onerror="window.pwned=true">'}
        onEdit={vi.fn()}
      />,
    );
    expect(container.querySelector('script')).not.toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(screen.getByText('bad').closest('a')).toHaveAttribute('href', '');
    expect(window.pwned).toBeUndefined();
  });

  it('keeps link clicks separate from edit activation', async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    render(<MarkdownView source="[Open](#target)" onEdit={onEdit} />);
    await user.click(screen.getByRole('link', { name: 'Open' }));
    expect(onEdit).not.toHaveBeenCalled();
  });
});

describe('sticky note editor', () => {
  beforeEach(() => resetBoard());
  afterEach(() => vi.unstubAllGlobals());

  it('edits only the clicked block while the rest of the note stays rendered', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Project plan' })).toBeInTheDocument();

    await user.click(screen.getByText(/bold/).closest('p'));
    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue('A **bold** idea with _emphasis_ and [a link](https://example.com).');
    await waitFor(() => expect(editor).toHaveFocus());
    expect(screen.getByRole('heading', { name: 'Project plan' })).toBeInTheDocument();
    expect(screen.getByText('First').closest('li')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  it('updates exact Markdown and renders the changed block on Escape', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText(/bold/).closest('p'));
    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    await user.clear(editor);
    await user.type(editor, 'A **changed** block.');
    await user.keyboard('{Escape}');

    expect(screen.getByText('changed')).toHaveProperty('tagName', 'STRONG');
    const next = markdown.replace(
      'A **bold** idea with _emphasis_ and [a link](https://example.com).',
      'A **changed** block.',
    );
    expect(useBoard.getState().canvases[0].notes[0].content).toBe(next);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).canvases[0].notes[0].content).toBe(next);
  });

  it('undoes grouped typing across the whole note and supports redo shortcuts', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText(/bold/).closest('p'));
    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    await user.type(editor, ' updated');
    expect(useBoard.getState().canvases[0].notes[0].content).toContain('example.com). updated');

    await user.keyboard('{Meta>}z{/Meta}');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(useBoard.getState().canvases[0].notes[0].content).toBe(markdown);
    expect(screen.getByText(/bold/).closest('p')).not.toHaveTextContent('updated');

    await user.keyboard('{Meta>}{Shift>}z{/Shift}{/Meta}');
    expect(useBoard.getState().canvases[0].notes[0].content).toContain('example.com). updated');
    expect(screen.getByText(/bold/).closest('p')).toHaveTextContent('updated');
  });

  it('offers note-level undo and redo controls and isolates histories by note', async () => {
    resetBoard([
      { id: 'one', content: '# One\n\nFirst body', color: 'sun', x: 30, y: 90, pinned: true, updatedAt: 1 },
      { id: 'two', content: '# Two\n\nSecond body', color: 'sky', x: 370, y: 90, pinned: true, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText('First body'));
    await user.type(screen.getByRole('textbox'), ' changed');
    await user.keyboard('{Escape}');

    const firstNote = screen.getByRole('group', { name: /sticky note: one/i });
    const secondNote = screen.getByRole('group', { name: /sticky note: two/i });
    expect(within(firstNote).getByRole('button', { name: /undo note edit/i })).toBeEnabled();
    expect(within(secondNote).getByRole('button', { name: /undo note edit/i })).toBeDisabled();

    await user.click(within(firstNote).getByRole('button', { name: /undo note edit/i }));
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('# One\n\nFirst body');
    expect(within(firstNote).getByRole('button', { name: /redo note edit/i })).toBeEnabled();

    await user.click(within(firstNote).getByRole('button', { name: /redo note edit/i }));
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('# One\n\nFirst body changed');
  });

  it('uses Tab and Shift+Tab to indent and outdent a Markdown list item', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText('Second'));
    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue('- Second');

    await user.keyboard('{Tab}');
    expect(editor).toHaveValue('  - Second');
    expect(useBoard.getState().canvases[0].notes[0].content).toContain('- First\n  - Second');

    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(editor).toHaveValue('- Second');
  });

  it('does not trap Tab inside a non-list block', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText(/bold/).closest('p'));
    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    const before = editor.value;
    await user.keyboard('{Tab}');
    expect(editor).toHaveValue(before);
    expect(editor).not.toHaveFocus();
  });

  it('moves through note blocks immediately with ArrowDown and ArrowUp', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText(/bold/).closest('p'));
    let editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    await user.type(editor, ' updated');
    editor.setSelectionRange(12, 12);

    await user.keyboard('{ArrowUp}');
    editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue('# Project plan');
    expect(editor.selectionStart).toBe(editor.value.length);

    editor.setSelectionRange(4, 4);
    await user.keyboard('{ArrowDown}');
    editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue(
      'A **bold** idea with _emphasis_ and [a link](https://example.com). updated',
    );
    expect(editor.selectionStart).toBe(0);

    await user.keyboard('{ArrowDown}');
    editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue('- First');
    expect(editor.selectionStart).toBe(0);
    expect(useBoard.getState().canvases[0].notes[0].content).toContain('example.com). updated');

    await user.keyboard('{ArrowUp}');
    editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue(
      'A **bold** idea with _emphasis_ and [a link](https://example.com). updated',
    );
    expect(editor.selectionStart).toBe(editor.value.length);
  });

  it('extends a keyboard selection across blocks and deletes the selected Markdown', async () => {
    resetBoard([{
      id: 'selection',
      content: '# Title\n\nFirst paragraph\n\nLast paragraph',
      color: 'sun',
      x: 40,
      y: 100,
      pinned: true,
      updatedAt: 1,
    }]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText('First paragraph'));
    let editor = screen.getByRole('textbox');
    editor.setSelectionRange(0, 0);
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}');

    editor = screen.getByRole('textbox');
    expect(editor).toHaveValue('# Title\n\nFirst paragraph');
    expect(editor.selectionStart).toBe(0);
    expect(editor.selectionEnd).toBe(editor.value.length);

    await user.keyboard('{Backspace}{Escape}');
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('\n\nLast paragraph');
    expect(screen.getByText('Last paragraph')).toBeInTheDocument();
  });

  it('turns a native mouse-style selection across rendered blocks into one deletable range', async () => {
    resetBoard([{
      id: 'selection',
      content: '# Title\n\nFirst paragraph\n\nLast paragraph',
      color: 'sun',
      x: 40,
      y: 100,
      pinned: true,
      updatedAt: 1,
    }]);
    render(<App />);
    const heading = screen.getByRole('heading', { name: 'Title' });
    const paragraph = screen.getByText('First paragraph');
    const range = document.createRange();
    range.setStart(heading.firstChild, 0);
    range.setEnd(paragraph.firstChild, paragraph.textContent.length);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    fireEvent.pointerUp(paragraph.closest('.markdown-view'));

    const editor = await screen.findByRole('textbox');
    expect(editor).toHaveValue('# Title\n\nFirst paragraph');
    expect(editor.selectionStart).toBe(0);
    expect(editor.selectionEnd).toBe(editor.value.length);
  });

  it('Backspace in an empty block removes it and moves to the previous block', async () => {
    resetBoard([{
      id: 'backspace',
      content: '# Title\n\nRemove me\n\nLast paragraph',
      color: 'sun',
      x: 40,
      y: 100,
      pinned: true,
      updatedAt: 1,
    }]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText('Remove me'));
    let editor = screen.getByRole('textbox');
    await user.clear(editor);
    await user.keyboard('{Backspace}');

    editor = screen.getByRole('textbox');
    expect(editor).toHaveValue('# Title');
    expect(editor.selectionStart).toBe(editor.value.length);
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('# Title\n\nLast paragraph');
  });

  it('continues list markers on Enter and exits an empty list item on the next Enter', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByText('First'));
    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });

    await user.keyboard('{Enter}');
    expect(editor).toHaveValue('- First\n- ');
    await user.type(editor, 'Inserted');
    await user.keyboard('{Enter}{Enter}');
    expect(editor).toHaveValue('- First\n- Inserted\n');
    await user.keyboard('{Escape}');

    expect(screen.getByText('Inserted').closest('li')).toBeInTheDocument();
  });

  it('starts a normal paragraph when Enter is pressed at the end of a heading', async () => {
    resetBoard([{
      id: 'heading',
      content: '# abc',
      color: 'sun',
      x: 40,
      y: 100,
      pinned: true,
      updatedAt: 1,
    }]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('heading', { name: 'abc' }));
    await user.keyboard('{Enter}');

    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue('');
    expect(editor.closest('p')).toHaveClass('active-markdown-block');
    expect(screen.getByRole('heading', { name: 'abc' })).toBeInTheDocument();

    await user.type(editor, 'normal text');
    expect(useBoard.getState().canvases[0].notes[0].content).toBe('# abc\n\nnormal text');
    await user.keyboard('{Escape}');
    expect(screen.getByText('normal text').closest('p')).toBeInTheDocument();
  });

  it('starts a paragraph when the blank note body is clicked', async () => {
    resetBoard([{
      id: 'blank-space',
      content: '# abc',
      color: 'sun',
      x: 40,
      y: 100,
      pinned: true,
      updatedAt: 1,
    }]);
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(container.querySelector('.markdown-view'));
    const editor = screen.getByRole('textbox', { name: /edit markdown block/i });
    expect(editor).toHaveValue('');
    expect(editor.closest('p')).toHaveClass('active-markdown-block');

    await user.type(editor, 'added in empty space');
    expect(useBoard.getState().canvases[0].notes[0].content)
      .toBe('# abc\n\nadded in empty space');
  });

  it('selects the deepest nested list item and whole multi-line Markdown constructs', async () => {
    resetBoard([{
      id: 'complex',
      content: [
        '# Complex',
        '',
        '- Parent',
        '  - Child',
        '- Tail',
        '',
        '> Quoted',
        '> second line',
        '',
        '```js',
        'const answer = 42;',
        '```',
        '',
        '| Name | Value |',
        '| --- | --- |',
        '| answer | 42 |',
      ].join('\n'),
      color: 'lilac',
      x: 40,
      y: 100,
      pinned: true,
      updatedAt: 1,
    }]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText('Child'));
    expect(screen.getByRole('textbox')).toHaveValue('  - Child');
    await user.keyboard('{Escape}');

    await user.click(screen.getByText(/Quoted/));
    expect(screen.getByRole('textbox')).toHaveValue('> Quoted\n> second line');
    await user.keyboard('{Escape}');

    await user.click(screen.getByText('const answer = 42;'));
    expect(screen.getByRole('textbox')).toHaveValue('```js\nconst answer = 42;\n```');
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('cell', { name: '42' }));
    expect(screen.getByRole('textbox')).toHaveValue('| Name | Value |\n| --- | --- |\n| answer | 42 |');
  });

  it('saves on blur and lets only one note expose a block editor at a time', async () => {
    resetBoard([
      { id: 'one', content: '# One\n\nFirst body', color: 'sun', x: 30, y: 90, pinned: true, updatedAt: 1 },
      { id: 'two', content: '# Two\n\nSecond body', color: 'sky', x: 370, y: 90, pinned: true, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText('First body'));
    await user.type(screen.getByRole('textbox'), ' updated');
    await user.click(screen.getByText('Second body'));
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(useBoard.getState().canvases[0].notes[0].content).toContain('First body updated');
    expect(screen.getByRole('textbox')).toHaveValue('Second body');
  });

  it('supports Enter-to-edit from the note and keeps text input separate from dragging', async () => {
    const user = userEvent.setup();
    render(<App />);
    const note = screen.getByRole('group', { name: /sticky note: project plan/i });
    note.focus();
    await user.keyboard('{Enter}');
    const editor = screen.getByRole('textbox');
    expect(editor).toHaveValue('# Project plan');
    const before = useBoard.getState().canvases[0].notes[0];
    fireEvent.pointerDown(editor, { clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(editor, { clientX: 200, clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(editor, { pointerId: 1 });
    const after = useBoard.getState().canvases[0].notes[0];
    expect({ x: after.x, y: after.y }).toEqual({ x: before.x, y: before.y });
  });

  it('moves only from the dedicated handle and keyboard arrows provide a drag alternative', async () => {
    const user = userEvent.setup();
    render(<App />);
    const handle = screen.getByRole('button', { name: /move note/i });
    handle.focus();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(useBoard.getState().canvases[0].notes[0]).toMatchObject({ x: 50, y: 110 });
  });

  it('keeps an empty note visible and editable', async () => {
    resetBoard([{ id: 'empty', content: '', color: 'mint', x: 40, y: 100, pinned: true, updatedAt: 1 }]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /click to write/i }));
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('creates a new Markdown note and opens its first block immediately', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /new note/i }));
    expect(screen.getByRole('textbox')).toHaveValue('# Untitled note');
    expect(screen.getByText('Start writing…')).toBeInTheDocument();
    expect(useBoard.getState().canvases[0].notes).toHaveLength(2);
    const [existing, created] = useBoard.getState().canvases[0].notes;
    expect(
      created.x + 300 + 24 <= existing.x
      || existing.x + 300 + 24 <= created.x
      || created.y + 210 + 24 <= existing.y
      || existing.y + 210 + 24 <= created.y,
    ).toBe(true);
  });

  it('archives and restores rendered Markdown without exposing an editor', async () => {
    const user = userEvent.setup();
    render(<App />);
    const note = screen.getByRole('group', { name: /sticky note/i });
    await user.click(within(note).getByRole('button', { name: /archive note/i }));
    expect(screen.getByText('Note archived')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    expect(screen.getByRole('heading', { name: 'Project plan' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /restore/i }));
    expect(useBoard.getState().canvases[0].notes[0].pinned).toBe(true);
    expect(screen.getByText('Note restored')).toBeInTheDocument();
    expect(document.querySelector('.restore-physics-canvas')).not.toBeInTheDocument();
  });

  it('plays a filtered paper crumple when archiving with sound effects enabled', async () => {
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        theme: { ...canvas.theme, effectsSound: true },
      })),
    }));
    const paper = {
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      addEventListener: vi.fn(),
    };
    const filter = {
      type: '',
      Q: { value: 0 },
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    const audioContext = {
      currentTime: 0,
      sampleRate: 48000,
      destination: {},
      createBuffer: vi.fn(() => ({ getChannelData: vi.fn(() => new Float32Array(11520)) })),
      createBufferSource: vi.fn(() => paper),
      createBiquadFilter: vi.fn(() => filter),
      createGain: vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      })),
      close: vi.fn(),
    };
    vi.stubGlobal('AudioContext', vi.fn(() => audioContext));

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /archive note/i }));

    expect(audioContext.createBufferSource).toHaveBeenCalledOnce();
    expect(filter).toMatchObject({ type: 'lowpass' });
    expect(filter.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(620, 0.24);
    expect(paper.start).toHaveBeenCalledOnce();
    expect(useBoard.getState().canvases[0].notes[0].pinned).toBe(false);
  });

  it('plays a rising send swoosh when restoring with sound effects enabled', async () => {
    resetBoard([{
      id: 'archived',
      content: '# Returning note',
      color: 'sky',
      x: 40,
      y: 100,
      pinned: false,
      updatedAt: 1,
    }]);
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        theme: { ...canvas.theme, effectsSound: true },
      })),
    }));
    const pitchRamps = [];
    const oscillator = {
      type: '',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn((frequency) => pitchRamps.push(frequency)),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    const air = {
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      addEventListener: vi.fn(),
    };
    const filter = {
      type: '',
      Q: { value: 0 },
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    const gain = () => ({
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    });
    const audioContext = {
      currentTime: 0,
      sampleRate: 48000,
      destination: {},
      createBuffer: vi.fn(() => ({ getChannelData: vi.fn(() => new Float32Array(23040)) })),
      createBufferSource: vi.fn(() => air),
      createBiquadFilter: vi.fn(() => filter),
      createOscillator: vi.fn(() => oscillator),
      createGain: vi.fn(gain),
      close: vi.fn(),
    };
    vi.stubGlobal('AudioContext', vi.fn(() => audioContext));

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    await user.click(screen.getByRole('button', { name: /restore/i }));

    expect(audioContext.createBufferSource).toHaveBeenCalledOnce();
    expect(filter).toMatchObject({ type: 'bandpass' });
    expect(pitchRamps).toEqual([1180]);
    expect(air.start).toHaveBeenCalledOnce();
    expect(useBoard.getState().canvases[0].notes[0].pinned).toBe(true);
  });

  it('keeps archived notes in their stable archive slots when another note is restored', async () => {
    resetBoard([
      { id: 'first', content: '# First', color: 'sun', x: 40, y: 100, pinned: false, updatedAt: 1 },
      { id: 'second', content: '# Second', color: 'sky', x: 420, y: 170, pinned: false, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    expect(screen.getByRole('region', { name: /archive canvas/i }))
      .toHaveStyle({ '--archive-columns': '2' });
    const second = screen.getByRole('heading', { name: 'Second' }).closest('article');
    expect(second.parentElement).toHaveStyle({ gridColumn: '2', gridRow: '1' });

    const first = screen.getByRole('heading', { name: 'First' }).closest('article');
    await user.click(within(first).getByRole('button', { name: /restore/i }));
    expect(second.parentElement).toHaveStyle({ gridColumn: '2', gridRow: '1' });
    expect(useBoard.getState().canvases[0].notes).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'first', x: 40, y: 100, pinned: true }),
      expect.objectContaining({ id: 'second', x: 420, y: 170, pinned: false }),
    ]));
  });

  it('uses the dustbin to open the archive and removes the old bottom hint', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const dustbin = screen.getByRole('button', { name: /open archived notes/i });
    expect(dustbin).toHaveClass('dustbin--basket', 'dustbin--basket-enamel');
    expect(dustbin.querySelectorAll('.dustbin-crumple')).toHaveLength(3);
    await user.click(dustbin);
    expect(screen.getByRole('region', { name: /default archive canvas/i })).toBeInTheDocument();
    expect(container.querySelector('.board-hint')).not.toBeInTheDocument();
  });

  it('shows a crumpled texture overlay on archived notes in the archive modal', async () => {
    resetBoard([
      { id: 'crumpled', content: '# Crumpled note', color: 'sun', x: 40, y: 100, pinned: false, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    const archived = screen.getByRole('heading', { name: 'Crumpled note' }).closest('article');
    expect(archived).toHaveClass('archived-note');
    const body = archived.querySelector('.archived-note-body');
    expect(body.querySelector('.archived-note-crush')).toBeInTheDocument();
    expect(body.querySelector('.archived-note-relief')).toBeInTheDocument();
    expect(body.querySelector('.archived-note-shade')).not.toBeInTheDocument();
    expect(crumpleFilterId('crumpled')).toBe('archived-crumple-warp-crumpled');
  });

  it('opens the archive over the current canvas and closes it from the modal header', async () => {
    resetBoard([
      { id: 'current', content: '# Current canvas note', color: 'sun', x: 40, y: 100, pinned: true, updatedAt: 1 },
      { id: 'archived', content: '# Archived note', color: 'sky', x: 420, y: 170, pinned: false, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);

    const canvas = screen.getByRole('region', { name: 'Default canvas' });
    await user.click(screen.getByRole('button', { name: /open archived notes/i }));

    expect(canvas).toBeInTheDocument();
    expect(within(canvas).getByRole('heading', { name: 'Current canvas note' })).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Archive' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Archived note' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close archive' }));
    expect(screen.queryByRole('dialog', { name: 'Archive' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open archived notes/i })).toHaveFocus();
  });

  it('permanently deletes an archived note while preserving the current canvas', async () => {
    resetBoard([
      { id: 'current', content: '# Current note', color: 'sun', x: 40, y: 100, pinned: true, updatedAt: 1 },
      { id: 'archived', content: '# Burn this note', color: 'blush', x: 420, y: 170, pinned: false, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    await user.click(screen.getByRole('button', { name: /delete permanently/i }));

    expect(screen.queryByRole('heading', { name: 'Burn this note' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Current note' })).toBeInTheDocument();
    expect(useBoard.getState().canvases[0].notes).toEqual([
      expect.objectContaining({ id: 'current' }),
    ]);
    expect(screen.getByText('Note permanently deleted')).toBeInTheDocument();
    expect(document.querySelector('.burn-physics-canvas')).not.toBeInTheDocument();
  });

  it('confirms before deleting all archived notes on the current canvas', async () => {
    resetBoard([
      { id: 'current', content: '# Current note', color: 'sun', x: 40, y: 100, pinned: true, updatedAt: 1 },
      { id: 'archived-a', content: '# Archived A', color: 'blush', x: 420, y: 170, pinned: false, updatedAt: 1 },
      { id: 'archived-b', content: '# Archived B', color: 'sky', x: 760, y: 170, pinned: false, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    await user.click(screen.getByRole('button', { name: 'Delete all' }));

    expect(screen.getByRole('group', { name: 'Confirm delete all archived notes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Archived A' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete all' }));

    expect(screen.queryByRole('heading', { name: 'Archived A' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Archived B' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Current note' })).toBeInTheDocument();
    expect(screen.getByText('2 archived notes permanently deleted')).toBeInTheDocument();
  });

  it('plays a filtered poof before permanently deleting when effects sound is enabled', async () => {
    resetBoard([{
      id: 'archived',
      content: '# Burn this note',
      color: 'blush',
      x: 40,
      y: 100,
      pinned: false,
      updatedAt: 1,
    }]);
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        theme: { ...canvas.theme, effectsSound: true },
      })),
    }));
    const source = {
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      addEventListener: vi.fn(),
    };
    const filter = {
      type: '',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    const audioContext = {
      currentTime: 0,
      sampleRate: 48000,
      destination: {},
      createBuffer: vi.fn(() => ({ getChannelData: vi.fn(() => new Float32Array(8640)) })),
      createBufferSource: vi.fn(() => source),
      createBiquadFilter: vi.fn(() => filter),
      createGain: vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      })),
      close: vi.fn(),
    };
    vi.stubGlobal('AudioContext', vi.fn(() => audioContext));

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    await user.click(screen.getByRole('button', { name: /delete permanently/i }));

    expect(filter).toMatchObject({ type: 'lowpass' });
    expect(filter.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(180, 0.18);
    expect(source.start).toHaveBeenCalledOnce();
    expect(useBoard.getState().canvases[0].notes).toHaveLength(0);
  });

  it('persists a chosen accent color and exposes canvases as selectable tabs', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /choose accent color/i }));
    await user.click(screen.getByRole('menuitem', { name: /coral/i }));
    expect(useBoard.getState().canvases[0].theme.accent).toBe('coral');
    expect(screen.getByRole('button', { name: 'Default' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('applies and persists a board background selected from theming', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.querySelector('.board')).toHaveClass('board-background-classic');
    await user.click(screen.getByRole('button', { name: /choose accent color/i }));
    const backgroundMenu = screen.getByRole('menuitem', { name: /background classic/i });
    backgroundMenu.focus();
    await user.keyboard('{ArrowRight}');
    await user.click(screen.getByRole('menuitem', { name: 'Cork board' }));

    expect(document.querySelector('.board')).toHaveClass('board-background-cork-board');
    expect(document.querySelector('.topbar')).toHaveClass('board-background-cork-board');
    expect(useBoard.getState().canvases[0].theme.background).toBe('cork-board');
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      expect(saved.canvases[0].theme.background).toBe('cork-board');
    });
  });

  it('imports a complete board backup, including archived notes and their theme', async () => {
    const user = userEvent.setup();
    const imported = {
      selectedCanvas: 'imported',
      canvases: [{
        id: 'imported', name: 'Imported',
        theme: { ...DEFAULT_THEME, accent: 'plum', background: 'green-board' },
        notes: [{ id: 'archive', content: '# Imported archive', color: 'sky', x: 444, y: 222, pinned: false, updatedAt: 1 }],
      }],
    };
    const { createBoardArchive } = await import('./boardTransfer');
    const archive = createBoardArchive(imported);
    const file = new File([archive], 'crumple-backup.zip', { type: 'application/zip' });
    Object.defineProperty(file, 'arrayBuffer', { value: async () => archive.buffer });
    render(<App />);

    await user.upload(screen.getByLabelText('Import board backup'), file);

    await waitFor(() => expect(screen.getByText('Board imported')).toBeInTheDocument());
    expect(useBoard.getState().canvases).toEqual(imported.canvases);
    expect(useBoard.getState().selectedCanvas).toBe('imported');
    expect(document.querySelector('.board')).toHaveClass('board-background-green-board');
  });

  it('falls back to the classic background for an unknown saved preference', () => {
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        theme: { ...canvas.theme, background: 'unknown-background' },
      })),
    }));
    render(<App />);

    expect(document.querySelector('.board')).toHaveClass('board-background-classic');
  });

  it('applies and persists a sticky-note treatment selected from theming', async () => {
    const user = userEvent.setup();
    render(<App />);
    const note = screen.getByRole('group', { name: /sticky note: project plan/i });

    expect(note).toHaveClass('note-treatment-classic');
    await user.click(screen.getByRole('button', { name: /choose accent color/i }));
    const treatmentMenu = screen.getByRole('menuitem', { name: /note style classic/i });
    treatmentMenu.focus();
    await user.keyboard('{ArrowRight}');
    const glassMenu = screen.getByRole('menuitem', { name: 'Glass' });
    glassMenu.focus();
    await user.keyboard('{ArrowRight}');
    const liquidGlass = screen.getByRole('menuitem', { name: 'Liquid glass' });
    await user.hover(liquidGlass);

    expect(note).toHaveClass('note-treatment-liquid-glass');
    expect(useBoard.getState().canvases[0].theme.noteTreatment).toBe('classic');
    await user.click(liquidGlass);
    expect(useBoard.getState().canvases[0].theme.noteTreatment).toBe('liquid-glass');
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      expect(saved.canvases[0].theme.noteTreatment).toBe('liquid-glass');
    });
  });

  it('lets treatment families translate every note color into their own surface palette', async () => {
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        theme: { ...canvas.theme, noteTreatment: 'candy-gummy' },
      })),
    }));
    const user = userEvent.setup();
    render(<App />);
    const note = screen.getByRole('group', { name: /sticky note: project plan/i });

    expect(note).toHaveStyle({ '--note-surface': '#ff7cbd' });
    await user.click(within(note).getByRole('button', { name: /change note color/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Blue' }));
    expect(note).toHaveStyle({ '--note-surface': '#83cef5' });
    expect(useBoard.getState().canvases[0].notes[0].color).toBe('sky');
  });

  it('keeps the yellow surface when Bubblegum styling is selected', () => {
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        theme: { ...canvas.theme, noteTreatment: 'bubblegum' },
      })),
    }));
    render(<App />);

    const note = screen.getByRole('group', { name: /sticky note: project plan/i });
    expect(note).toHaveClass('note-treatment-bubblegum');
    expect(note).toHaveStyle({ '--note-surface': '#ffec99' });
  });

  it('keeps the yellow surface when Classic styling is selected', () => {
    render(<App />);

    const note = screen.getByRole('group', { name: /sticky note: project plan/i });
    expect(note).toHaveClass('note-treatment-classic');
    expect(note).toHaveStyle({ '--note-surface': '#ffec99' });
  });

  it('offers a transparent color for glass treatments', async () => {
    useBoard.setState((state) => ({
      canvases: state.canvases.map((canvas) => ({
        ...canvas,
        theme: { ...canvas.theme, noteTreatment: 'clear-glass' },
      })),
    }));
    const user = userEvent.setup();
    render(<App />);

    const note = screen.getByRole('group', { name: /sticky note: project plan/i });
    await user.click(within(note).getByRole('button', { name: /change note color/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Transparent' }));

    expect(note).toHaveClass('note-transparent');
    expect(note).toHaveStyle({ '--note-surface': '#ffffff00' });
    expect(useBoard.getState().canvases[0].notes[0].color).toBe('transparent');
  });

  it('persists the selected archive animation speed', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /choose accent color/i }));
    const speedMenu = screen.getByRole('menuitem', { name: /archive speed standard/i });
    speedMenu.focus();
    await user.keyboard('{ArrowRight}');
    await user.click(screen.getByRole('menuitem', { name: 'Swift' }));
    expect(useBoard.getState().canvases[0].theme.archiveSpeed).toBe('swift');
  });

  it('applies and persists a font selected from theming', async () => {
    const user = userEvent.setup();
    render(<App />);
    const note = screen.getByRole('group', { name: /sticky note: project plan/i });

    await user.click(screen.getByRole('button', { name: /choose accent color/i }));
    const typographyMenu = screen.getByRole('menuitem', { name: /typography dm sans/i });
    typographyMenu.focus();
    await user.keyboard('{ArrowRight}');
    await user.click(screen.getByRole('menuitem', { name: 'Playfair Display' }));

    expect(note.closest('main')).toHaveStyle({ '--app-font': "'Playfair Display', Georgia, serif" });
    expect(useBoard.getState().canvases[0].theme.font).toBe('playfair-display');
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      expect(saved.canvases[0].theme.font).toBe('playfair-display');
    });
  });
});
