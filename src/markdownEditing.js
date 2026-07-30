const INDENT = '  ';

const lineStartAt = (value, offset) => value.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;

const lineEndAt = (value, offset) => {
  const end = value.indexOf('\n', offset);
  return end === -1 ? value.length : end;
};

export function blockSource(source, block) {
  return source.split('\n').slice(block.startLine - 1, block.endLine).join('\n');
}

export function replaceBlockSource(source, block, replacement) {
  const lines = source.split('\n');
  lines.splice(block.startLine - 1, block.endLine - block.startLine + 1, ...replacement.split('\n'));
  return lines.join('\n');
}

export function removeBlockSource(source, block) {
  const lines = source.split('\n');
  let start = block.startLine - 1;
  let count = block.endLine - block.startLine + 1;

  if (start > 0 && lines[start - 1] === '') {
    start -= 1;
    count += 1;
  } else if (start + count < lines.length && lines[start + count] === '') {
    count += 1;
  }

  lines.splice(start, count);
  return lines.join('\n');
}

export function adjustIndent(value, selectionStart, selectionEnd, outdent = false) {
  const start = lineStartAt(value, selectionStart);
  let end = lineEndAt(value, selectionEnd);
  if (selectionEnd > selectionStart && selectionEnd === lineStartAt(value, selectionEnd)) {
    end = Math.max(start, selectionEnd - 1);
  }

  const selected = value.slice(start, end);
  const lines = selected.split('\n');
  let firstDelta = 0;
  let totalDelta = 0;

  const changed = lines.map((line, index) => {
    if (!outdent) {
      if (index === 0) firstDelta = INDENT.length;
      totalDelta += INDENT.length;
      return `${INDENT}${line}`;
    }

    const match = line.match(/^(?: {1,2}|\t)/);
    const removed = match?.[0].length ?? 0;
    if (index === 0) firstDelta = -removed;
    totalDelta -= removed;
    return line.slice(removed);
  }).join('\n');

  return {
    value: `${value.slice(0, start)}${changed}${value.slice(end)}`,
    selectionStart: Math.max(start, selectionStart + firstDelta),
    selectionEnd: Math.max(start, selectionEnd + totalDelta),
  };
}

export function continueList(value, selectionStart, selectionEnd) {
  if (selectionStart !== selectionEnd) return null;

  const start = lineStartAt(value, selectionStart);
  const end = lineEndAt(value, selectionStart);
  const line = value.slice(start, end);
  const beforeCaret = value.slice(start, selectionStart);
  const match = beforeCaret.match(/^(\s*)([-+*]|\d+[.)])(\s+)(\[[ xX]\]\s+)?(.*)$/);
  if (!match) return null;

  const [, indent, marker, spacing, task, body] = match;
  if (!body.trim() && selectionStart === end) {
    const next = `${value.slice(0, start)}${indent}${value.slice(end)}`;
    const caret = start + indent.length;
    return { value: next, selectionStart: caret, selectionEnd: caret };
  }

  const ordered = marker.match(/^(\d+)([.)])$/);
  const nextMarker = ordered ? `${Number(ordered[1]) + 1}${ordered[2]}` : marker;
  const prefix = `${indent}${nextMarker}${spacing}${task ? '[ ] ' : ''}`;
  const next = `${value.slice(0, selectionStart)}\n${prefix}${value.slice(selectionEnd)}`;
  const caret = selectionStart + prefix.length + 1;
  return { value: next, selectionStart: caret, selectionEnd: caret };
}
