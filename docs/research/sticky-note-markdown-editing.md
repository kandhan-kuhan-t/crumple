# Sticky-note Markdown viewing and editing

Researched on 2026-07-31. The question was deliberately narrow: for a React
canvas whose primary loop is “read rendered Markdown, activate a note, edit its
raw Markdown,” which product conventions and libraries are supported by current
first-party documentation?

## Recommendation

Use two explicit modes backed by one Markdown string:

1. **Reading mode:** render with `react-markdown` and `remark-gfm`.
2. **Editing mode:** replace the rendered body with a native controlled
   `<textarea>` containing the exact Markdown source.

Do not use `contentEditable`, `document.execCommand`, HTML as stored content, or
a WYSIWYG editor framework for this use case. Those solve a different problem
and create lossy HTML/Markdown conversion, selection, focus, and security work
that the requested raw-source interaction does not need.

The interaction should be:

- Clicking the rendered note body enters source editing immediately. This is the
  product-specific shortcut the request calls for.
- Clicking a rendered link follows the link and does **not** enter editing.
- Dragging starts only from a clearly discoverable note handle/header (or from
  the selected note's non-content rim), never from the textarea or rendered
  Markdown body. This removes the central edit-versus-drag ambiguity.
- A focused/selected note enters editing with `Enter`; `Escape` exits editing;
  a visible `Done` button provides the same exit for pointer/touch users.
- Changes update local note state on every input. Persist on a short debounce and
  flush on blur, `Escape`, `Done`, unmount, and page visibility change. `Escape`
  means “finish editing,” not “silently discard my work.” Undo is the way to
  reverse a change.
- `Enter` remains a newline in the textarea. `Cmd/Ctrl+Enter` may be an additional
  “Done” shortcut, but must not replace the visible control.
- Only one note edits at a time. Activating another note flushes the current
  draft before switching.

This combines the requested one-click directness with the keyboard model that
Miro, Notion, Milanote, and Apple Notes document. It also preserves a clean
rendered canvas whenever the user is not actively typing.

## What current products document

| Product | First-party behavior | Useful lesson for this app |
| --- | --- | --- |
| Miro sticky notes | Select a sticky and start typing. Its shortcut reference says `Enter` edits the selected item and `Esc` deselects/quits editing/switches to the cursor. Miro also separates select (`V`) and hand/pan (`H`) tools. ([Sticky notes](https://help.miro.com/hc/en-us/articles/360017572054-Sticky-notes), [shortcuts](https://help.miro.com/hc/en-us/articles/360017731033-Shortcuts-and-hotkeys)) | Selection and text editing are explicit states; `Enter`/`Escape` are strong conventions. Editing must suppress canvas manipulation. |
| Miro keyboard navigation | A keyboard user tabs to objects and presses `Enter`; Miro explicitly documents `Enter` to edit a sticky. ([Keyboard navigation](https://help.miro.com/hc/en-us/articles/11997028019858-Keyboard-navigation-while-working-on-boards)) | Pointer-only editing is insufficient. Every note needs a reachable keyboard path into editing. |
| Apple Freeform | Items are selected before being dragged; `Space`+drag pans the board. Apple documents double-clicking a shape to edit its text and supports locking items against accidental movement/modification. ([Move items](https://support.apple.com/en-al/guide/freeform/frfm220e044a/mac), [shape text](https://support.apple.com/guide/freeform/add-a-shape-or-line-frfm8479c716/mac), [lock items](https://support.apple.com/en-mide/guide/freeform/frfmf86d53af/mac)) | Do not let the same undifferentiated pointer-down both move and edit content. A move handle/rim is simpler than timing a double-click. Locking is useful later, not part of the basic editing loop. |
| Apple Freeform sticky notes | New stickies accept text immediately; selecting the note or selected text reveals formatting. Return extends lists, while Tab/Shift-Tab changes nesting. ([Sticky notes](https://support.apple.com/en-ca/guide/freeform/frfm6b59871e/mac)) | Once editing starts, standard text keys belong to the editor, not the canvas. |
| Apple Notes | With a note selected in list/gallery view, `Return` begins typing; `Command-Return` returns to the list. ([Notes shortcuts](https://support.apple.com/en-lamr/guide/notes/apd46c25187e/mac)) | A selected-reading state and an editing state can coexist cleanly; keyboard users need a deterministic way back out. |
| Milanote | Double-clicking empty canvas creates a note. `Escape` is “Deselect / Stop editing”; arrows nudge selected objects; long-press then drag moves a card on iPad. ([Keyboard shortcuts](https://help.milanote.com/en/articles/111393-keyboard-shortcuts)) | Escape-to-exit is expected, and moving should be unavailable while text input owns the interaction. Long-press/handle behavior is preferable on touch. |
| Notion | `Escape` selects/leaves the current block, arrow keys navigate selected blocks, and `Enter` edits text in a selected block. ([Keyboard shortcuts](https://www.notion.com/help/keyboard-shortcuts)) | Mirror `Enter` to edit and `Escape` to leave. Do not steal arrow keys from the textarea while editing. |
| Obsidian | Reading view hides Markdown syntax. Source mode exposes plain Markdown; Live Preview reveals syntax around the cursor. ([Views and editing mode](https://obsidian.md/help/edit-and-read)) | The requested read/source split is an established Markdown model. Obsidian’s Live Preview is more complex than needed: a whole-note source swap gives the user the exact raw Markdown they asked for. |

The first-party pages do **not** consistently document blur/save details or an
exact click-versus-double-click rule for every sticky-note implementation.
Therefore, claims such as “all state-of-the-art canvases save on blur” would be
unsupported. The save and drag rules above are a deliberate synthesis: immediate
local updates prevent loss, explicit flushing makes persistence deterministic,
and a dedicated move affordance makes the requested single-click editing
unambiguous.

## Library decision

### Render: `react-markdown` + `remark-gfm`

`react-markdown` parses Markdown into a syntax tree and React elements rather
than injecting an HTML string. It supports component overrides and a URL
transform, and it normally escapes or ignores embedded HTML because raw HTML is
dangerous. ([Official repository and API](https://github.com/remarkjs/react-markdown))

`remark-gfm` adds the familiar GitHub extensions: autolink literals,
strikethrough, tables, task lists, and footnotes. ([Official
repository](https://github.com/remarkjs/remark-gfm))

Recommended baseline:

```jsx
<ReactMarkdown
  remarkPlugins={[remarkGfm]}
  skipHtml
  components={safeMarkdownComponents}
>
  {note.content}
</ReactMarkdown>
```

Keep raw HTML disabled (`skipHtml`). Do not add `rehype-raw` unless embedded HTML
becomes an explicit requirement. If that requirement ever appears, place
`rehype-sanitize` after raw HTML parsing and use an intentionally small schema;
the sanitizer drops anything not explicitly allowed. ([Official
`rehype-sanitize` documentation](https://github.com/rehypejs/rehype-sanitize),
[official raw-HTML pipeline example](https://github.com/remarkjs/remark-rehype))

Also keep `react-markdown`'s safe default URL transform or implement a stricter
one. Do not restore arbitrary protocols. Customize anchors so link activation
stops propagation to the note's edit handler. If links open a new tab, add
`rel="noopener noreferrer"` and communicate that behavior accessibly.

### Edit: native `<textarea>` first

A `<textarea>` already has the implicit `textbox` role, multiline input
behavior, native selection, IME, spellcheck, mobile keyboard support, undo, and
screen-reader semantics. ([MDN element reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/textarea))
Give it a real accessible label such as “Edit note: {title or short preview}”
and associate concise shortcut help with `aria-describedby`.

Use CodeMirror 6 only if source editing later needs material code-editor
features such as Markdown syntax highlighting, search/replace, or code folding.
CodeMirror documents screen-reader/keyboard accessibility, native mobile
selection, and a Markdown language package, but it adds state synchronization
and styling complexity that is not justified for the basic sticky-note loop.
([CodeMirror official site](https://codemirror.com/))

### Why not a rich editor framework

- **Lexical** is a capable accessible editor framework, but its own overview says
  it does not directly provide UI, toolbars, rich-text features, or Markdown;
  those are plugin concerns. ([Lexical](https://lexicaljs.org/))
- **Tiptap Markdown** currently labels its Markdown extension beta, warns about
  edge cases, and documents unsupported comments and structural table limits.
  ([Tiptap Markdown](https://tiptap.dev/docs/editor/markdown))
- **MDXEditor** is designed for WYSIWYG Markdown authoring and performs
  bidirectional conversion between Markdown AST and Lexical AST. Its docs also
  say ordinary read-only Markdown is better handled by a Markdown renderer.
  ([MDXEditor overview](https://mdxeditor.dev/editor/docs/overview))

Those tools are appropriate if the product changes to WYSIWYG or Live Preview.
For exact raw Markdown on click, they increase the surface area and risk source
round-trip changes without improving the requested interaction.

## Detailed state model

Treat mode as a state machine, not as incidental focus:

```text
rendered --click body / Enter--> editing
rendered --drag handle---------> moving --------pointer up--> rendered/selected
editing  --input---------------> editing + dirty/persist queued
editing  --blur / Escape / Done / Cmd+Enter--> flush --> rendered/selected
```

Implementation invariants:

- The canonical content is always a Markdown string. Never store rendered HTML.
- Opening the editor copies that string to a draft and focuses the textarea after
  it mounts. Reopening a note restores its last caret position when practical.
- While editing, note dragging, canvas panning from inside the textarea,
  selection shortcuts, and delete-note shortcuts are disabled.
- Do not close or trigger shortcuts while an IME composition is active
  (`event.isComposing` / composition state).
- Pointer-down on the rendered body must not immediately move the card. If the
  whole surface remains draggable, enter editing only on pointer-up after a
  movement threshold; however, a dedicated handle is less error-prone.
- Blur caused by pressing toolbar/Done must still flush exactly once. Moving
  between controls within the editor should not accidentally close it.
- Empty content renders a clear, clickable “Click to write…” placeholder, not a
  zero-sized target.
- Rendered content may grow the card within sensible minimum/maximum dimensions.
  Editing should not cause a large layout jump; the textarea fills the same note
  body and scrolls only when the maximum is reached.

## Accessibility requirements

- Use native buttons for Edit, Done, drag/move, delete, and any menu. A generic
  `div` with ARIA does not acquire keyboard behavior automatically; WAI notes
  that authors must implement keyboard support for custom GUI components.
  ([WAI keyboard interface guidance](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/))
- Do not make the Markdown container a single nested “button”: rendered Markdown
  can itself contain links and other interactive elements. Prefer a note
  `group`, a real Edit button available on focus/hover, and pointer click on
  non-interactive body content as a convenience.
- Show persistent, high-contrast focus and editing outlines. WCAG requires a
  visible focus indicator for keyboard-operable UI.
  ([WCAG Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible))
- Controls need at least a 24×24 CSS-pixel target (larger is preferable on
  touch), or must meet WCAG's spacing/equivalent-control exceptions.
  ([WCAG Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum))
- Dragging cannot be the only way to reposition notes. WCAG 2.2 requires a
  single-pointer alternative to authored dragging. A “Move…” action with numeric
  position fields or directional buttons satisfies the underlying need; keyboard
  arrow nudging should also be available.
  ([WCAG Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html))
- Announce persistence failures with a live status message and retain the local
  draft for retry. Do not announce every successful keystroke/save.
- Respect reduced motion and never use transparency as the primary indication of
  selected, focused, disabled, saving, or editing state.

## Minimum test contract

The experience is not “done” until these are automated at the component and
integration/E2E levels:

1. Markdown is rendered by default: headings, emphasis, links, lists, fenced
   code, GFM table, strikethrough, and task-list syntax.
2. The DOM contains no raw executable HTML from Markdown; scripts/event
   attributes and unsafe URL protocols do not execute or become active.
3. One click on non-interactive rendered body swaps it for a textarea containing
   the **exact** source string and focuses it.
4. Clicking a rendered link activates the link without opening the editor.
5. `Enter` on a focused/selected note enters editing. `Escape`, `Done`, blur, and
   `Cmd/Ctrl+Enter` flush the latest source and return to rendered mode.
6. Plain `Enter`, arrows, selection shortcuts, paste, undo/redo, and IME
   composition work inside the textarea without moving/deleting the note or
   panning the canvas.
7. Pointer movement from the drag handle moves the note and does not enter
   editing. Pointer activity in the textarea never drags the note.
8. Switching directly from note A to note B persists A before B opens.
9. Empty notes expose a visible placeholder and remain keyboard and pointer
   editable.
10. A failed persistence attempt keeps the draft, shows an accessible retry
    state, and succeeds without duplicated writes when retried.
11. Tab order reaches each note's actions; focus is visibly indicated and returns
    to the same note after editing.
12. Touch tests cover tap-to-edit, long-press/handle-to-move, scrolling a long
    textarea, and controls meeting the minimum target size.

## Bottom line

The state-of-the-art part is not a heavy editor. It is a disciplined,
lossless mode switch with no ambiguity:

**rendered Markdown at rest → one direct activation → exact raw Markdown in a
native editor → autosaved exit back to the same rendered note.**

`react-markdown` + `remark-gfm` + a native `<textarea>` is the smallest and
strongest fit for that loop. A dedicated move affordance, keyboard parity,
deterministic persistence, safe rendering, and the test contract above are what
make it feel finished.
