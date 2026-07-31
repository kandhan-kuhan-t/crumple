# Crumple v2 block editor architecture

Status: accepted on 2026-07-31.

Implementation and review must follow the active
[engineering quality contract](quality.md). This document owns product and
state-machine decisions; the quality contract owns how changes are proved.

## Product invariant

The note is one canonical Markdown string. At rest, the whole string is rendered.
During editing, only the activated parser-derived source range is replaced by one
auto-growing native textarea; every other block remains rendered.

```text
rendered note
    │ click a non-interactive Markdown block
    ▼
rendered note + one raw source-slice editor
    │ Escape / blur / Command-Ctrl+Enter
    ▼
rendered note + persisted Markdown string
```

## Source ranges

`react-markdown` component nodes expose unist source positions. Headings and
paragraphs use their AST block range. Lists activate the deepest clicked
`listItem`; block quotes, fenced code, and tables activate the whole construct.
The editor splices only those one-indexed source lines back into `note.content`.
Rendered HTML never becomes data.

While a slice is active, rendering uses the captured pre-edit source so changing
Markdown delimiters cannot unmount the focused editor mid-keystroke. In-memory
note content still updates on every input. Finishing reparses the latest canonical
string.

## Note history

Each note keeps a persisted undo and redo journal of compact source patches.
`note.content` remains the only canonical Markdown string; journal entries only
describe how to move between its prior versions. Consecutive insertions or
deletions within one block and a short typing window form one undo step, while
structural edits and block changes start a new step. A new edit after undo clears
that note's redo journal. Journals are isolated per note and retain up to 20,000
steps.

## Keyboard contract

- `Tab` / `Shift+Tab` indent or outdent every physical line in an active list
  item. Outside lists, Tab retains its native focus-navigation behavior.
- `Enter` continues unordered, ordered, and task-list markers.
- Enter on an empty list marker removes the marker and exits the list.
- `Shift+Enter` remains a literal newline.
- `Up` and `Down` move immediately to the previous or next editable block,
  regardless of the caret position within the active source slice.
- `Shift+Up` and `Shift+Down` extend the active selection by one whole adjacent
  block; the selected source range remains one native textarea.
- Backspace on an empty block removes it and opens the previous editable block
  with the caret at its end.
- `Escape` and `Command/Ctrl+Enter` save and finish.
- `Command/Ctrl+Z` undoes the latest note edit. `Shift+Command/Ctrl+Z` and
  `Ctrl+Y` redo it. Undo and redo finish the active block before showing the
  restored rendered version.
- Structural commands are ignored during IME composition.

## Visual contract

The inline control inherits the block's width and relevant type scale, grows
from its scroll height, and has no border, resize handle, internal scrollbar, or
editor footer. It has no edit-only focus ring, font, foreground, or background;
the caret is the editing affordance. The note card does not change border width
when a block becomes editable.

Presentation preferences belong to `canvas.theme`, not to global board state or
individual notes. Mode, accent, background, font, note treatment, effects sound,
and archive speed therefore travel with the selected canvas. Each board background
also supplies one fixed, solid, lighter top-navigation shade rather than a
separately configurable navigation material. Hydration folds a
legacy root-level theme into every canvas before applying canvas-specific
values. Unknown values fall back to `DEFAULT_THEME`; presentation never alters
canonical Markdown.

New notes request the nearest non-overlapping placement to the user's chosen
point within the available board bounds. Existing pinned notes are obstacles;
archived notes are not. When no collision-free candidate exists, placement uses
the candidate with the least overlap. This is a convenience rule only and does
not change the stored note geometry model.

## Archive-effect subsystem

Archiving commits the store transition and accessible status immediately. When
motion is allowed and source/destination geometry is available, the moving note
is temporarily withheld from its destination render list while a transient
`aria-hidden` canvas lazy-loads the archive-effect chunk:

```text
archive control
    -> transient flight descriptor (visual fields + measured centres + seed)
        -> fixed-step connected paper simulation
            -> frozen local mesh + target-solved rigid flight
                -> dispose WebGL resources and bounce dustbin
```

`archivePhysics.js` owns the deterministic connected mesh, constraints,
plastic deformation, self-contact, compaction, and rigid-flight state.
`archiveWebGL.js` owns only Three.js geometry, texture, lighting, rendering, and
GPU cleanup. Neither module reads rendered DOM, mutates board data, or owns
editor state. Three.js is dynamically imported and is not part of the initial
application chunk. Reduced motion, WebGL failure, document hiding, or unmount
skip/terminate the visual effect without changing archive semantics.

`canvas.theme.archiveSpeed` persists one of `relaxed`, `standard`, or `swift`
for that canvas.
The renderer multiplies elapsed presentation time before advancing the same
fixed-step simulation. Speed therefore changes wall-clock duration without
changing solver timestep, constraint ordering, seeded shape, or destination.
Missing/legacy values fall back to `standard`; reduced motion always overrides
the configured speed and skips the effect.

`canvas.theme.noteTreatment` persists the shared Storybook/production sticky-note
style identifier. It is a canvas-wide presentation preference and never
changes a note's canonical Markdown or storage shape. Missing or unknown values
render as `classic`.

Transient archive, restore, and permanent-delete descriptors capture the
resolved style and note color when the action begins. Styles resolve to one of
six deterministic material families—paper, soft, elastic, glass, organic, or
rigid—which parameterize deformation, folding, surface rendering, and burn
character while preserving the existing destination and immediate store
transition. Each family translates the five opaque note colors into surfaces
that keep the selected style recognizable. Transparent is a sixth, deliberately
restricted choice exposed only for glass-family treatments and translucent film
treatments; unsupported styles never persist it through the UI.

Restoring follows the same immediate-store-transition and lazy-rendering
contract: its note remains absent from both the archive and board until the
transient flight completes. A separate deterministic connected-sheet simulation folds the visible
archived note along a center crease into a narrow paper-rocket mesh, then solves
a seeded rigid flight to the measured center of the top navigation. The restore
uses the configured archive playback speed, while reduced motion, rendering
failure, document hiding, and unmount preserve the completed restore and only
skip or terminate its transient visual.

Permanent deletion from the archive follows the same immediate-transition
contract: the selected note is removed from the canonical board before a
transient, `aria-hidden` burn canvas is shown. `burnPhysics.js` advances a
deterministic fixed-step burn front and buoyant ember particles, while
`burnWebGL.js` renders and disposes the paper, char edge, and embers. Reduced
motion, WebGL failure, document hiding, and unmount skip or terminate only the
effect; they never prevent or reverse deletion.

The architecture decision, alternatives, and acceptance criteria are recorded
in
[research/physical-paper-crumple-animation.md](research/physical-paper-crumple-animation.md).

## Regression boundaries

1. Exactly one block editor is mounted.
2. Unaffected Markdown remains rendered while editing.
3. Source outside the active range is byte-for-byte unchanged.
4. The deepest nested list item owns a click.
5. Links, checkboxes, buttons, and editor events do not bubble into activation.
6. List indentation never traps Tab in non-list content.
7. Raw HTML and unsafe URLs remain inert.
8. Empty notes and newly created notes expose a one-line block editor.
9. Moving and editing remain disjoint.
10. Canvas presentation preferences remain isolated between canvases.
11. New-note placement avoids pinned notes when open board space exists.

## Required verification

`npm run check` is the sole complete release gate. It combines repository-policy
enforcement, source-level Vitest coverage, the production build, the JavaScript
budget, and managed Chromium interaction/visual comparisons. Changes to the
editing state machine, keyboard behavior, or visual geometry are incomplete
until the Playwright suite and its reviewed baselines pass.

Golden images may be regenerated only for an intentional UI change. Review the
changed PNGs before accepting them, then rerun `npm run check` without snapshot
update mode to prove the baselines are reproducible.

The implementation research and primary sources are in
[research/block-markdown-editor-interactions.md](research/block-markdown-editor-interactions.md).
