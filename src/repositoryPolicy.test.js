import { describe, expect, it } from 'vitest';
import {
  focusedTestViolations,
  policyViolationsForSource,
} from '../scripts/check-repository.mjs';

describe('repository policy guardrails', () => {
  it.each([
    ['dangerouslySetInnerHTML', '<main dangerouslySetInnerHTML={{ __html: note.content }} />'],
    ['contentEditable', '<div contentEditable />'],
    ['execCommand', "document.execCommand('bold')"],
    ['HTML assignment', 'element.innerHTML = note.content'],
  ])('rejects production use of %s', (_name, source) => {
    expect(policyViolationsForSource(source, 'src/example.jsx')).toHaveLength(1);
  });

  it('allows safe Markdown rendering and textarea editing', () => {
    const source = '<ReactMarkdown skipHtml>{note.content}</ReactMarkdown><textarea value={draft} />';
    expect(policyViolationsForSource(source, 'src/example.jsx')).toEqual([]);
  });

  it.each([
    ['test', '.only', '("focused", () => {})'].join(''),
    ['it', '.skip', '("hidden", () => {})'].join(''),
    ['describe', '.only', '("suite", () => {})'].join(''),
  ])('rejects a focused or skipped test: %s', (source) => {
    expect(focusedTestViolations(source, 'src/example.test.js')).toHaveLength(1);
  });
});
