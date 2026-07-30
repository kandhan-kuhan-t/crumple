# Current sticky-note viewing/editing audit

Audit scope: the implementation present at the start of the 2026-07-31 repair pass, specifically `src/App.jsx`, `src/store.js`, `src/styles.css`, the component/store tests and snapshot, `package.json`, and the README. This is an implementation audit, not a claim that the current UI meets the target experience.

## Executive finding

The primary experience is built on the wrong content model. The product copy promises “rendered Markdown → click → raw Markdown” (`README.md:7-10`, `README.md:62-65`), while the application stores HTML, displays it with `dangerouslySetInnerHTML`, and edits it as browser-controlled rich text (`src/store.js:10-16`, `src/App.jsx:20-29`). There is no raw Markdown editor in the inspected application.

That mismatch cascades into nearly every reported problem:

- Users cannot see or directly edit Markdown syntax.
- Editing is browser-dependent because it relies on deprecated `document.execCommand` and `contentEditable`.
- Pasted or persisted HTML is injected into both active and archived views without sanitization.
- The whole note is also a drag target, so selecting/clicking content competes with moving the note.
- Draft text is not durable until blur/Done, while dragging writes the entire board to `localStorage` on every pointer-move update.
- The tests prove that an editor element opens, but do not prove a single successful view → edit → save → render round trip.

The correct target is much simpler: Markdown is the canonical persisted value; read mode renders it; click/Enter swaps the same content region to a labelled native `<textarea>` containing the exact source; blur or an explicit Save commits it; Escape cancels it. Dragging belongs only to a visibly distinct handle and never to note content.

## Evidence: what went wrong

### 1. The shipped editor contradicts the promised use case

- Starter and new-note content are HTML strings (`src/store.js:10-16`).
- Read mode injects that HTML (`src/App.jsx:29`); archived notes do the same (`src/App.jsx:53`).
- Edit mode injects the HTML into a `contentEditable` element and saves `innerHTML` (`src/App.jsx:20-29`).
- The formatting buttons call `document.execCommand` (`src/App.jsx:29`), so formatting is rich-text DOM mutation, not Markdown authoring.
- The README additionally claims a live Markdown editor, side-by-side rendered output, task lists, links, and dynamic loading (`README.md:9-10`, `README.md:64`, `README.md:89-91`). None of those behaviors exists in the inspected `App.jsx`.

This is not a polish issue. The data model and editor are for a different product interaction.

### 2. Viewing, selecting text, editing, and dragging contend for the same surface

- `pointerdown`, `pointermove`, and `pointerup` are registered on the entire `<article>` (`src/App.jsx:17-23`), although the UI visually suggests that only `.drag-hint` is the drag area (`src/App.jsx:24`, `src/styles.css:15`).
- In read mode, pressing anywhere in content starts a drag session before the later click opens the editor. There is no movement threshold, so small pointer jitter updates note coordinates and then also enters edit mode.
- Pointer capture plus `touch-action: none` applies to the entire note (`src/App.jsx:17`, `src/styles.css:14`), making text selection and touch behavior unnecessarily hostile.
- There is no `pointercancel` handler. A cancelled gesture can leave the in-memory drag ref active until another pointer-up path happens.
- Drag movement has no viewport bounds. Notes can be moved fully behind an edge; the board uses `overflow: hidden`, so off-screen content cannot be recovered by scrolling (`src/App.jsx:18`, `src/styles.css:13`).
- Notes with long rendered or editable content can extend below the clipped board; neither read view nor the note has a usable maximum height/scroll strategy (`src/styles.css:13-15`).
- The note is raised only on hover/edit with a fixed `z-index: 3`; stacking order is not persisted or intentionally advanced on selection, so overlapping notes remain awkward (`src/styles.css:14`).

Creation has similar coordinate and input problems:

- Creation is only exposed through a right-click context menu (`src/App.jsx:58`, `src/App.jsx:61-63`). This is undiscoverable or unavailable for keyboard and many touch users.
- The context-menu handler is on `<main>` and does not require blank canvas, so right-clicking a note also offers “Pin new note.”
- New-note `y` receives a viewport coordinate but is later used as a position relative to the board below the 68 px top bar (`src/App.jsx:58-63`, `src/styles.css:13`), so a created note is vertically offset from the requested canvas point.
- `noteAt` only clamps the minimum edge and knows nothing about board/note dimensions (`src/store.js:16`); it cannot prevent right/bottom overflow.
- A newly created note is not opened or focused for typing. The main user must create, find, and click it again.

### 3. Save semantics are fragile and expensive

- Draft changes live only in component state. The store receives content only on Done/blur (`src/App.jsx:15`, `src/App.jsx:20-21`, `src/App.jsx:29`). Closing/reloading the app during an active edit loses the draft.
- Blur is treated as save unless focus remains inside `.note-content` (`src/App.jsx:29`). Toolbar/color/archive interactions therefore couple saving to browser-specific `relatedTarget` behavior. A `null` related target also commits.
- Escape silently discards the entire current editing session (`src/App.jsx:29`) with no dirty-state signal.
- “Done” and formatting handlers are attached to `onMouseDown`, not `onClick` (`src/App.jsx:29`). Native buttons therefore advertise keyboard semantics that their actions do not implement reliably, and touch behavior depends on mouse-event synthesis.
- Every note update changes `canvases`; `usePersist` responds by synchronously serializing the whole state to `localStorage` (`src/App.jsx:9-11`, `src/store.js:25-27`). Dragging calls `updateNote` on every pointer move, producing repeated React/store work and synchronous full-board writes.
- `App` subscribes to the entire Zustand store and `usePersist` also subscribes without a selector (`src/App.jsx:10`, `src/App.jsx:55-56`), increasing re-renders during dragging.
- `localStorage.setItem` errors (quota, unavailable storage) are not caught and there is no visible save state/error (`src/store.js:25`).

For a local-first note app, “saved” must be a deliberate, testable contract. The current code has neither durable drafts nor an observable failure path.

### 4. Existing HTML data is both a migration risk and an injection risk

The only persisted key is `stickstick-state`; the payload has no schema/content version (`src/store.js:18-25`). Hydration accepts any parsed JSON without validation or defaults. Consequences:

- Missing/renamed theme fields or an invalid `selectedCanvas` can crash rendering (`src/App.jsx:56-60`).
- Existing notes contain HTML. Switching the UI directly to raw Markdown would expose tags to users or lose structure if tags are stripped.
- A conversion must preserve at least headings, paragraphs, line breaks, ordered/unordered lists, links, emphasis, and task-list checkboxes. It must also handle plain text and malformed/partial HTML without destroying content.
- Because both read and archive modes use `dangerouslySetInnerHTML` with no sanitizer (`src/App.jsx:29`, `src/App.jsx:53`), pasted HTML with event-handler attributes or other active markup becomes persisted injection. “Local only” does not make arbitrary DOM injection safe.

Required migration approach:

1. Add a top-level schema version and a per-note content format (or make the new version unambiguously Markdown).
2. Before first migration, preserve the original serialized payload under a dated backup key.
3. Convert only legacy HTML notes, using a deterministic HTML-to-Markdown converter configured for the supported subset; do not use regex.
4. Validate and normalize canvas, note, theme, selection, coordinates, color, pinned state, and timestamps.
5. Write the upgraded payload only after all notes convert; on failure, retain the original and start in a recoverable/read-only state rather than resetting.
6. Unit-test representative real legacy strings and idempotence (running migration twice produces the same result).

After migration, rendering Markdown through React elements should not enable raw HTML. Links need safe URI handling and should not be allowed to inject arbitrary protocols.

### 5. Accessibility failures affect the primary flow

- Creation has no keyboard/touch equivalent.
- Repositioning is drag-only, with no single-pointer non-drag or keyboard alternative.
- The drag handle is an empty `<span>` with no name, role, focus, or keyboard behavior (`src/App.jsx:24`).
- The formatting/Done buttons have inaccessible activation behavior because their work is mouse-down-only (`src/App.jsx:29`).
- Active note articles have no programmatic note name or selected/editing state; every note content affordance is simply named “Edit note,” which is ambiguous in a list of notes (`src/App.jsx:23-29`).
- The editor’s visible label is absent; `aria-label="Edit note"` does not distinguish notes.
- Archived content is not meaningfully structured/named as a recoverable note (`src/App.jsx:53`).
- Small note controls are nominally 28 px high but can be far narrower and have no explicit touch-size policy (`src/styles.css:15`).
- Focus styling omits `select`, `contenteditable`, Radix menu items, and the toolbar role unless it happens to be a button (`src/styles.css:5`).
- Color mixing, opacity, canvas textures, translucent hover surfaces, and backdrop blur make actual contrast dependent on the pixels beneath them (`src/styles.css:8-17`). The contrast unit tests check only two solid theme pairs, not controls or composited surfaces (`src/store.test.js:13-22`).

The repo already contains the appropriate WCAG-oriented acceptance checklist in `docs/research/a11y-primary-sources.md`; the implementation and tests do not meet it.

### 6. Visual styling works against “simple and dependable”

The design applies texture overlays, translucent color mixing, backdrop blur, multiple layered semi-transparent shadows, rotations, hover translation, and an overlay (`src/styles.css:8-17`). These treatments add compositing/contrast variability and make a moving/editing surface feel unstable. They also obscure the essential distinction between read mode, edit mode, and drag handle.

For the repair:

- Use opaque canvas, toolbar, note, menu, dialog, editor, and control backgrounds.
- Remove `backdrop-filter`, texture pseudo-elements, rotations, and multi-layer theatrical shadows from the default experience.
- Use one restrained shadow/border for note separation.
- Keep motion limited and honor `prefers-reduced-motion`.
- Make read mode look like content, edit mode look like a plain text field, and the handle look draggable.

### 7. Current tests do not protect the major use case

The suite contains four component tests and three small store assertions (`src/App.test.jsx`, `src/store.test.js`). The editing test only clicks the note and asserts that a textbox/toolbar exists, then snapshots the DOM (`src/App.test.jsx:22-29`). It never types or saves.

The snapshot is a 313-line structural dump of a single open-editor state. It captures generated Radix IDs and icon paths but does not prove behavior, rendered appearance, Markdown fidelity, or persistence. It is expensive to review and easy to approve without detecting a broken editor.

Missing coverage:

- Markdown read rendering for headings, paragraphs, emphasis, links, ordered/unordered/task lists, fenced/inline code, and hard/soft line breaks.
- The exact Markdown source appearing in the textarea after click/Enter.
- Click → edit → type → Save/blur → rendered output round trip.
- Escape cancellation and draft behavior.
- Creation that immediately focuses an empty/default Markdown editor.
- Keyboard-only creation, opening, saving/cancelling, archive/restore, and movement alternative.
- Drag only from the handle; content click/selection must not move a note.
- Movement threshold, pointer capture/cancel, bounds, and create-coordinate conversion.
- Long-content viewing/editing and overlapping-note selection.
- Debounced/transactional persistence, reload hydration, storage failure, malformed JSON, partial schema, invalid selected canvas, and quota errors.
- Legacy HTML → Markdown migration, backup, idempotence, malformed HTML, and no data loss.
- No HTML/script/event-handler injection in read or archive mode; safe link protocols.
- Multiple notes/canvases and updating the correct note while selection changes.
- Automated accessibility (`axe`), a real-browser E2E flow, mobile/touch coverage, and visual regression at desktop/narrow widths.

Test execution itself was not healthy at audit time:

- Running under the shell’s default Node 14.17.0 failed before collection because Vitest uses newer syntax; the repo requires Node 22.23.1.
- After `nvm use`, both suites still failed before running any test because `@testing-library/react` could not resolve the missing `@testing-library/dom` peer dependency.

Therefore the current green/red status cannot be used as release evidence.

## Recommended target state

### Interaction contract

1. **Read by default:** every note shows rendered GitHub-Flavored Markdown.
2. **Edit in place:** clicking content or pressing Enter swaps only the content area to a native `<textarea>` containing the exact raw Markdown. No rich-text toolbar and no split preview.
3. **Predictable completion:** `Ctrl/Cmd+Enter` or an explicit Save commits; Escape cancels; blur saves only if that policy is clearly chosen and covered by tests. Do not hide competing semantics in focus quirks.
4. **Create and type:** a visible Add note control plus canvas double-click/context action creates a note inside bounds and immediately focuses the textarea.
5. **Move separately:** only the labelled handle starts drag. Use a small movement threshold, pointer capture/cancel handling, viewport bounds, and a keyboard/non-drag alternative. Clicking/selection in content never moves a note.
6. **Durable local-first behavior:** edits commit atomically; drag persistence is throttled or deferred until drag end; storage failure is surfaced; schema upgrades are validated and backed up.
7. **Readable layout:** opaque surfaces, clear focus, restrained depth, no default texture/blur/rotation, recoverable overlap, and scrollable long content.

### Library shape

The target does not need a rich-text editor framework. Use:

- a maintained Markdown-to-React renderer with GFM support for read mode;
- a native controlled `<textarea>` for edit mode;
- an HTML-to-Markdown converter only for the one-time legacy migration;
- schema validation for hydration/migration;
- DOM/React rendering that keeps raw HTML disabled;
- the existing pointer-event primitives for a small handle-only drag implementation, unless the chosen drag library materially improves keyboard and bounds behavior.

Avoid TipTap/Lexical/ProseMirror for this requirement: they solve structured rich-text editing and would reintroduce the abstraction the user explicitly wants removed.

### Release-gate test pyramid

**Unit**

- Markdown fixtures render to expected semantic elements.
- Legacy HTML migration preserves supported content, backs up data, rejects/recovers malformed state, and is idempotent.
- Coordinate conversion/clamping and persistence scheduling are deterministic.

**Component**

- Render → open exact source → edit → save → render.
- Escape cancel, blur policy, `Cmd/Ctrl+Enter`, focus entry/return, and one-editor-at-a-time.
- Handle-only drag with threshold/cancel/bounds; content interactions never change coordinates.
- Create/focus, archive/restore, multi-canvas correctness, and storage-error UI.
- Accessible names/states and `axe` checks for board, editor, archive, menu, and dialog.

**Real-browser E2E**

- The complete major flow after reload: create, type Markdown, save, see formatted output, reopen exact source, edit, drag by handle, reload, and verify both text and position.
- Keyboard-only equivalent.
- Pointer/touch smoke test.
- Desktop and narrow visual screenshots in light/dark mode, including long content and overlapping notes.

## Definition of done for the requested experience

Do not call the experience complete until all of the following are true:

- Persisted canonical note content is Markdown, including safely migrated legacy HTML.
- Read mode always renders; edit mode always shows the exact raw source in a native textarea.
- The primary E2E round trip passes across a reload.
- Content clicking, text selection, and editing cannot initiate dragging.
- Dragging is handle-only, bounded, cancellable, and does not synchronously save the full board per pointer event.
- Creation works with mouse, touch-accessible controls, and keyboard, and immediately starts editing.
- Long and overlapping notes remain viewable/recoverable.
- Storage/migration failures do not silently discard notes.
- The behavioral, migration, accessibility, and real-browser tests above are green under the documented Node version.
- Default styling uses opaque, stable surfaces with clear focus and no unnecessary blur/texture/rotation.
