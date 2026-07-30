# Block-level Markdown editing: interaction and implementation notes

> Research record, not an implementation checklist. Current changes follow
> [the active architecture](../v2-architecture.md) and
> [engineering quality contract](../quality.md).

Researched on 2026-07-31. This note supersedes the whole-note `<textarea>`
recommendation in `sticky-note-markdown-editing.md` for the v2 interaction.
The narrow question is: how should a rendered Markdown note behave when only
the block under the pointer/caret becomes raw Markdown?

## Recommendation

Keep one canonical Markdown string per note, but expose one source slice at a
time through a native, auto-growing `<textarea>`. Everything outside that slice
remains rendered Markdown. Style the active control so it occupies the same
width, type scale, line height, spacing, and background as the rendered block;
remove its border, inset chrome, resize handle, and internal scrollbar. The user
should perceive a caret appearing in the note, not a form opening.

This combines two first-party precedents:

- Obsidian Live Preview keeps rendered and editable content in one view and
  reveals the underlying syntax when the cursor enters formatted content,
  instead of switching the entire note between edit and preview. ([Obsidian
  editing modes](https://obsidian.md/help/edit-and-read))
- Logseq defines editing as block operations: `Enter` creates a block,
  `Shift+Enter` creates a line inside a block, `Tab` indents, `Shift+Tab`
  outdents, and `Escape` leaves editing. ([Logseq shortcut
  source](https://raw.githubusercontent.com/logseq/logseq/master/src/main/frontend/modules/shortcut/config.cljs),
  [official command
  reference](https://logseq.io/page/d725f627-7fdf-4144-a8aa-3af618cf7886/184bd8ad-4d4e-4241-93c5-1344678d5a11))

Use a native text control rather than `contenteditable`. The textarea preserves
browser-native selection, spellcheck, clipboard, undo, IME, dictation, and
assistive-technology textbox semantics. The HTML Standard also provides
`selectionStart`, `selectionEnd`, `setSelectionRange`, and `setRangeText` for
selection-preserving edits. ([WHATWG text-control selection
API](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#textFieldSelection))
The textarea can be visually invisible without removing its semantics.

## Define “block” from the Markdown parse tree

Do not implement block discovery with `source.split('\n\n')` or “the clicked
line.” CommonMark blocks can span physical lines: paragraphs wrap, fenced code
and block quotes are multi-line, tables are multi-line, and list items can have
continuation blocks. CommonMark also makes list nesting depend on the marker
width and following indentation, while tabs count as four-column tab stops in
structural contexts. ([CommonMark tabs](https://spec.commonmark.org/0.31.2/#tabs),
[list items](https://spec.commonmark.org/0.31.2/#list-items))

Derive ephemeral block descriptors from the same CommonMark/GFM parse used for
rendering:

```text
{ startOffset, endOffset, nodeType, listDepth, sourceSlice }
```

The unified syntax-tree conventions provide `position.start/end` with optional
source offsets, and `react-markdown` component overrides receive the original
HAST `node`. ([unist position
model](https://github.com/syntax-tree/unist#position),
[`react-markdown` component API](https://github.com/remarkjs/react-markdown#components))
Attach those ranges to rendered block wrappers and replace the selected range
in the canonical string on input. Never serialize rendered HTML and never
re-stringify the entire AST: either can change Markdown the user did not touch.

Recommended editing units:

- headings and paragraphs: the entire AST block;
- list content: the deepest clicked `listItem`, with its marker and source
  indentation visible;
- fenced code, block quote, table, thematic break, and HTML block: the entire
  construct, because editing a single physical line can temporarily invalidate
  its delimiters;
- blank space between blocks: a real empty block target, so clicking the gap
  creates text there instead of activating an unrelated neighbor.

After every structural edit, reparse and rerender. Preserve active focus by
mapping the intended next source offset into the new tree, not by holding a
stale array index.

## Interaction contract

| Input | Behavior |
| --- | --- |
| Click/tap rendered block | Replace only that block with raw source; focus the textarea and put the caret nearest the activation point when feasible. |
| Click a rendered link/checkbox/control | Perform that control's action; do not enter block editing through event bubbling. |
| `Enter` | Split at the selection/caret into a new sibling block. In a list item, continue the current marker/indentation. |
| `Shift+Enter` | Insert a literal newline inside the current block. |
| `Backspace` at offset 0 | Merge with the previous compatible block and put the caret at the join. At any other offset, retain native deletion. |
| `Delete` at the end | Optionally merge the next compatible block; otherwise retain native deletion. |
| `Tab` in a list item | Indent the current item one level only when it has a valid preceding sibling/parent context. Preserve the list marker style. |
| `Shift+Tab` in a list item | Outdent one level; at root, leave unchanged and allow a clear exit path. |
| `Tab` outside a list | Move focus normally. Do not turn every paragraph into indented code and do not trap keyboard users. |
| `ArrowUp` on the textarea's first visual/source line | Move to the previous block and place the caret at the closest column. Otherwise use native caret movement. |
| `ArrowDown` on the last visual/source line | Move to the next block at the closest column. Otherwise use native caret movement. |
| `Escape` | Commit the current source slice, return it to rendered form, and restore visible focus to that block. |
| Click another block | Commit the old slice before activating the new one. Exactly one block editor exists per note. |
| Blur outside the note | Commit. Moving among controls owned by the same note should not race, discard, or double-save. |

These are editor commands, not raw string prefixes. For `Tab`/`Shift+Tab`,
transform every physical line owned by the selected list item so nested content
remains valid. Use spaces for newly authored indentation for predictable source
appearance; continue to preserve existing literal tabs outside the changed
range. CommonMark permits tabs structurally but does not expand internal tabs in
ordinary text. ([CommonMark tabs](https://spec.commonmark.org/0.31.2/#tabs))
Logseq's first-party handler follows the same structural approach: it prevents
the browser event and invokes block indent/outdent operations; it also implements
block splitting, adjacent-block arrow navigation, and Backspace-at-start merge
behavior. ([Logseq editor
handler](https://raw.githubusercontent.com/logseq/logseq/master/src/main/frontend/handler/editor.cljs))

Do not intercept structural keys during IME composition (`isComposing` or an
active composition session). Do not use a timeout to infer an edit command.
Apply the source replacement and resulting caret selection as one operation; the
HTML selection APIs are designed to preserve and update selection around text
replacement. ([WHATWG text-control selection
API](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#textFieldSelection))

## Seamless visual contract

The active block should not cause its neighbors or note card to jump. Before
focus, measure the rendered block; when the textarea mounts, give it the same
inline size and at least the same block size, then auto-grow from `scrollHeight`
on input and width changes. `field-sizing: content` can progressively enhance
this, but it should have a JavaScript/CSS fallback for older engines. ([MDN
`field-sizing`](https://developer.mozilla.org/en-US/docs/Web/CSS/field-sizing))

Required styling invariants:

- `display: block; width: 100%; min-height: <rendered height>`;
- `box-sizing: border-box; padding/margin` matched to the rendered node;
- `font: inherit; letter-spacing: inherit; line-height: inherit; color: inherit`;
- `background: transparent; border: 0; outline` supplied on the block wrapper;
- `resize: none; overflow: hidden; white-space: pre-wrap; overflow-wrap:
  anywhere`;
- a visible caret and a quiet but perceivable editing/focus treatment;
- no editor footer, “Markdown” badge, Done button, or full-note chrome appearing
  inside the note merely because a block was clicked.

Raw markers will change line length. That is expected and is the only local
reflow that should occur. Keeping typography and surrounding geometry stable is
what makes the control disappear perceptually.

## Accessibility

- Give the textarea a specific name, for example “Edit block 3 in note Project
  ideas,” and associate concise shortcut help with `aria-describedby`. A native
  textarea already exposes a multiline textbox; custom editable elements need
  correct `textbox`/`aria-multiline` semantics. ([WAI-ARIA
  `aria-multiline`](https://www.w3.org/TR/wai-aria-1.2/#aria-multiline))
- Because native multiline textboxes normally use `Enter` for a line break,
  explicitly describe this editor's `Enter` to split / `Shift+Enter` for newline
  behavior. Do not add `aria-multiline="false"` to a native textarea merely to
  conceal the override; its accessibility state must match what it actually is.
- Each rendered block needs a keyboard activation path. A focusable block can
  enter editing on `Enter`; avoid `role="button"` around headings, links, lists,
  or checkboxes because that misrepresents rich content. Keep DOM reading order
  and keyboard order aligned. ([WCAG focus-order
  guidance](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html))
- If every block is tabbable, long notes become tedious. Prefer roving focus:
  one selected block is in the tab sequence, Up/Down selects adjacent blocks,
  and `Enter` edits. Descendant links and controls retain their normal tab stops.
- Because `Tab` is consumed only for list indentation, `Escape` must always exit
  edit mode and non-list Tab must move away. W3C requires users to be able to
  leave a focused component using the keyboard and to be told about any
  non-standard exit method. ([WCAG no keyboard
  trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html))
- Preserve a visible focus indicator on both the selected rendered block and
  the active editor. Do not rely only on a caret, color, hover, or transparency.
- Restore focus to the same logical block after `Escape`, commit, or a reparse.
  If that block was deleted/merged, move to the nearest surviving block and
  announce the result with a brief status message.

## Release-critical tests

1. Clicking a paragraph, heading, nested list item, block quote, table, and
   fenced code exposes exactly that source slice while all other blocks remain
   rendered.
2. Editing one slice preserves every byte before and after its source range,
   including blank lines, Unicode, trailing newline, literal tabs, and malformed
   Markdown.
3. `Enter` splits plain and list blocks; `Shift+Enter` stays in the block;
   empty-list Enter exits the list according to the chosen rule.
4. Backspace-at-start merges and restores the caret at the exact join; ordinary
   Backspace remains native.
5. Tab/Shift+Tab change only the current list subtree, retain ordered/unordered
   marker style, and round-trip through `remark-gfm` without becoming a code
   block. Non-list Tab exits the editor.
6. First/last-line Up/Down navigation works, while arrows within a wrapped
   textarea remain native.
7. Link activation and task-checkbox activation never open an editor; editor
   pointer/keyboard events never drag or nudge the note.
8. Exactly one editor is mounted; switching blocks commits once and does not
   lose selection, composed text, undo, or the last character.
9. Keyboard-only flow covers note → selected block → Enter → edit → Escape →
   same block, with a visible focus indicator and no trap.
10. Browser screenshots compare view and edit states for every block type at
    the supported desktop note width. The note's outer box and unaffected block
    positions should remain stable within a small pixel tolerance.
11. Browser tests cover paste, native undo/redo, spellcheck-friendly input,
    IME composition, zoom to 200%, and reduced motion.

## Implementation order

1. Introduce parser-derived source ranges and source-slice replacement tests.
2. Render one transparent auto-growing native textarea at the active range.
3. Add click/link boundaries, Escape/blur commit, focus restoration, and
   structural `Enter`/Backspace.
4. Add list-aware Tab/ShiftTab based on the parsed item range.
5. Add block keyboard navigation and browser screenshot/a11y coverage.

Defer rich syntax highlighting, slash commands, multi-block selection, drag
reordering, and collaborative cursors. They are not required to make the first
version feel physical and seamless.
