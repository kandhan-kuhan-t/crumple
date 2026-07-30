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

  it('shows rendered Markdown by default, then one click exposes the exact raw source and focuses it', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Project plan' })).toBeInTheDocument();

    await user.click(screen.getByText(/bold/).closest('p'));
    const editor = screen.getByRole('textbox', { name: /edit note in markdown/i });
    expect(editor).toHaveValue(markdown);
    await waitFor(() => expect(editor).toHaveFocus());
    expect(screen.queryByRole('heading', { name: 'Project plan' })).not.toBeInTheDocument();
  });

  it('saves exact Markdown and renders the new meaning on Done', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('heading', { name: 'Project plan' }));
    const editor = screen.getByRole('textbox', { name: /edit note in markdown/i });
    const next = '# Changed\n\n- exact\n- Markdown\n\n';
    await user.clear(editor);
    await user.type(editor, next);
    await user.click(screen.getByRole('button', { name: 'Done' }));

    expect(screen.getByRole('heading', { name: 'Changed' })).toBeInTheDocument();
    expect(screen.getByText('exact')).toHaveProperty('tagName', 'LI');
    expect(useBoard.getState().canvases[0].notes[0].content).toBe(next);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).canvases[0].notes[0].content).toBe(next);
  });

  it('treats Escape and Command+Enter as save-and-finish shortcuts', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('heading', { name: 'Project plan' }));
    const editor = screen.getByRole('textbox', { name: /edit note in markdown/i });
    await user.clear(editor);
    await user.type(editor, 'Saved with Escape');
    await user.keyboard('{Escape}');
    expect(screen.getByText('Saved with Escape')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /sticky note: saved with escape/i })).toHaveFocus();

    await user.click(screen.getByText('Saved with Escape'));
    await user.type(screen.getByRole('textbox'), '{Meta>}{Enter}{/Meta}');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('saves when focus leaves the editor and lets only one note edit at a time', async () => {
    resetBoard([
      { id: 'one', content: '# One', color: 'sun', x: 30, y: 90, pinned: true, updatedAt: 1 },
      { id: 'two', content: '# Two', color: 'sky', x: 370, y: 90, pinned: true, updatedAt: 1 },
    ]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('heading', { name: 'One' }));
    await user.type(screen.getByRole('textbox'), '\n\nUpdated');
    await user.click(screen.getByRole('heading', { name: 'Two' }));
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(useBoard.getState().canvases[0].notes[0].content).toContain('Updated');
    expect(screen.getByRole('textbox')).toHaveValue('# Two');
  });

  it('supports Enter-to-edit from the note and does not drag from the textarea', async () => {
    const user = userEvent.setup();
    render(<App />);
    const note = screen.getByRole('group', { name: /sticky note: project plan/i });
    note.focus();
    await user.keyboard('{Enter}');
    const editor = screen.getByRole('textbox');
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

  it('creates a new Markdown note and opens it immediately', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /new note/i }));
    expect(screen.getByRole('textbox')).toHaveValue('# Untitled note\n\nStart writing…');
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
