import { describe, expect, it } from 'vitest';
import {
  adjustIndent,
  blockSource,
  continueList,
  removeBlockSource,
  replaceBlockSource,
} from './markdownEditing';

describe('Markdown block source editing', () => {
  it('extracts and replaces only the requested one-indexed line range', () => {
    const source = '# Title\n\nFirst\n\n- One\n- Two';
    const block = { startLine: 5, endLine: 6 };
    expect(blockSource(source, block)).toBe('- One\n- Two');
    expect(replaceBlockSource(source, block, '- Changed')).toBe('# Title\n\nFirst\n\n- Changed');
  });

  it('removes a block with one adjacent Markdown separator', () => {
    const source = '# Title\n\nFirst\n\nLast';
    expect(removeBlockSource(source, { startLine: 3, endLine: 3 })).toBe('# Title\n\nLast');
    expect(removeBlockSource(source, { startLine: 1, endLine: 1 })).toBe('First\n\nLast');
  });

  it('indents and outdents every selected line without losing the selection', () => {
    const indented = adjustIndent('- One\n- Two', 0, 11);
    expect(indented).toEqual({
      value: '  - One\n  - Two',
      selectionStart: 2,
      selectionEnd: 15,
    });
    expect(adjustIndent(
      indented.value,
      indented.selectionStart,
      indented.selectionEnd,
      true,
    ).value).toBe('- One\n- Two');
  });

  it('continues bullets, ordered markers, and unchecked task markers', () => {
    expect(continueList('- One', 5, 5)?.value).toBe('- One\n- ');
    expect(continueList('9. Nine', 7, 7)?.value).toBe('9. Nine\n10. ');
    expect(continueList('- [x] Done', 10, 10)?.value).toBe('- [x] Done\n- [ ] ');
  });

  it('removes an empty list marker to leave the list', () => {
    expect(continueList('- One\n- ', 8, 8)).toEqual({
      value: '- One\n',
      selectionStart: 6,
      selectionEnd: 6,
    });
  });
});
