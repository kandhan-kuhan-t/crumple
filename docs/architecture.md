# Crumple v1 architecture and decisions

> This records the v1 whole-note editor. The active design is
> [v2 block editor architecture](v2-architecture.md). Do not implement from
> this historical document; current work follows the
> [engineering quality contract](quality.md).

Status: accepted for v1 on 2026-07-31.

## Product invariant

The sticky-note viewing/editing loop is the product:

```text
rendered Markdown
    ├─ click non-link content ─┐
    └─ focus note + Enter ─────┤
                               ▼
                     raw Markdown textarea
                               │
             Done / blur / Escape / Cmd-Ctrl+Enter
                               ▼
                     rendered Markdown + saved
```

Only one note can edit at a time. Markdown is the sole canonical content format.

## What went wrong in the discarded prototype

The baseline implementation promised Markdown but stored HTML. It rendered with `dangerouslySetInnerHTML`, edited with `contentEditable`, saved `innerHTML`, and invoked deprecated `document.execCommand` formatting operations.

That created four structural failures:

1. The user could never edit raw Markdown.
2. Browser DOM mutation became the data model.
3. Saved HTML was injected without a sanitizer.
4. The entire note was both a drag surface and an edit surface.

The large UI snapshot tested generated DOM, not whether a user could complete a lossless view → edit → save → render round trip. Custom textures, transparency, configurable colors, and rich-text controls added visual and state complexity before the core interaction worked.

The full evidence audit is in [research/current-experience-audit.md](research/current-experience-audit.md).

## Accepted v1 decisions

### One string, two modes

`note.content` is always a Markdown string.

- Read mode uses `react-markdown`.
- GFM syntax comes from `remark-gfm`.
- Edit mode uses a controlled native `<textarea>`.
- Raw HTML is ignored with `skipHtml`.
- `react-markdown` keeps its safe URL transformation.

This avoids HTML/Markdown conversion entirely and preserves exact source.

### Save, do not cancel

Input updates in-memory note state immediately. Persistence is debounced, then explicitly flushed when editing finishes, when a move finishes, before workspace changes, on `pagehide`, and when the document becomes hidden.

`Escape` means “finish and save,” matching the app’s autosave model. There is no hidden discard path. Browser-native undo is available while the textarea is focused.

### Editing and moving are disjoint

Rendered note content activates editing. Only the header handle starts pointer movement. While editing, header actions and the move handle are disabled.

The move handle also supports arrow-key nudging. Dragging is therefore not the only repositioning mechanism.

### Links stay useful

A rendered link stops the note-body edit event. Clicking it remains a link action. Other rendered content opens the raw editor.

### Opaque visual hierarchy

Top chrome, menus, editor surfaces, and state indicators use solid backgrounds and borders. Transparency is limited to minor decoration such as shadows and hover fill; it never communicates state.

Editing uses a strong border and focus ring. Sticky colors remain readable, consistent, and secondary to content.

### Clean data break

The v1 storage key was `stickstick-markdown-board`; Crumple reads it when no
`crumple-markdown-board` data exists so existing local boards remain available.

The user explicitly chose no backward compatibility because the prototype had no real user data. There is no HTML converter, legacy schema branch, backup key, or migration test. Any migration advice in the baseline audit/test-strategy research is superseded by this decision.

## Decisions not to take

Do not:

- store HTML or a rendered AST;
- add `dangerouslySetInnerHTML`, `contentEditable`, or `document.execCommand`;
- add `rehype-raw` or permit embedded HTML without a separately approved, tested requirement;
- introduce a WYSIWYG framework for the raw-Markdown use case;
- make the note body draggable;
- make double-click the only edit action;
- use Escape to silently discard autosaved work;
- reintroduce a formatting toolbar that edits DOM instead of source;
- add visual customization before the core interaction remains green;
- treat snapshots or code coverage as proof that the editing experience works;
- add a compatibility layer without real user data and an explicit product decision.

shadcn/ui is also not a v1 dependency. Its skills and MCP are useful for projects that already use `components.json` and need a broad component system, but they do not solve this editor state machine. This app currently needs one Radix menu primitive, not Tailwind configuration plus generated component wrappers.

## Regression boundaries

Every change to note content or interaction must preserve these invariants:

1. Read mode contains semantic rendered output and no textarea.
2. Edit mode contains one focused textarea with byte-for-byte source.
3. Markdown source remains canonical before, during, and after persistence.
4. Raw HTML and unsafe link protocols stay inert.
5. Link activation cannot enter edit mode.
6. Text input cannot move a note.
7. Handle input cannot enter edit mode.
8. Every documented finish path saves.
9. Empty notes remain visible and editable.
10. Keyboard users can enter editing and reposition notes.

The minimum automated contract lives in `src/App.test.jsx` and `src/store.test.js`. Product research and the larger future test matrix are in [research/sticky-note-markdown-editing.md](research/sticky-note-markdown-editing.md) and [research/editor-test-strategy.md](research/editor-test-strategy.md).

## Future work boundary

A real-browser suite should be added when browser automation is available in the development environment. It should cover actual pointer capture, focus timing, localStorage reload, IME, visual overflow, and screenshots at the supported desktop viewport. These are browser facts and cannot be proven by jsdom.

Do not expand the feature set until the rendered → raw → rendered path is covered in a real browser.
