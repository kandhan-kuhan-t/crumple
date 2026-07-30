import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App, MarkdownView } from './App';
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
    canvases: [{ id: 'default', name: 'Default', notes }],
    selectedCanvas: 'default',
    theme: DEFAULT_THEME,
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
  });

  it('archives and restores rendered Markdown without exposing an editor', async () => {
    const user = userEvent.setup();
    render(<App />);
    const note = screen.getByRole('group', { name: /sticky note/i });
    await user.click(within(note).getByRole('button', { name: /archive note/i }));
    await user.click(screen.getByRole('button', { name: /open archived notes/i }));
    expect(screen.getByRole('heading', { name: 'Project plan' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /restore/i }));
    expect(useBoard.getState().canvases[0].notes[0].pinned).toBe(true);
  });
});
