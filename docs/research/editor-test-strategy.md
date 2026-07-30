# Sticky-note Markdown editor test strategy

_Repository inspection date: 31 July 2026._

## Decision and scope

The primary product contract should be deliberately small:

1. A note is **rendered Markdown by default**.
2. Activating that note replaces the rendered view with **one plain-text editor containing the exact raw Markdown source**.
3. Finishing the edit returns to rendered mode and preserves the exact source locally.

This is a two-state interaction, not a rich-text editor:

```text
VIEW (semantic rendered Markdown)
  -- click / Enter --> EDIT (focused textarea with exact Markdown)
  <-- blur / explicit Done -- commit draft and render
  <-- Escape ------------ cancel draft and render original
```

The strategy below treats that state machine as the release-critical path. Moving, colouring, archiving, canvas switching, and appearance remain integration checks only where they can interfere with editing.

## What the current tests do not prove

The inspected implementation and tests have several important mismatches:

- `src/store.js` stores HTML strings and seeds new notes with HTML. The requested contract requires Markdown to be the canonical stored value.
- `src/App.jsx` renders saved content through `dangerouslySetInnerHTML` and edits it through `contentEditable` plus deprecated/poorly testable `document.execCommand`. The existing test only proves that a textbox and toolbar appear; it never proves raw Markdown, text entry, commit, cancel, or round-trip fidelity.
- The current whole-application DOM snapshot is large and coupled to Radix-generated IDs and Lucide SVG markup. It can change while the experience is still broken, and it can stay unchanged while focus, browser layout, persistence, or pointer behavior is broken.
- There is no test that a heading/list/link is actually rendered with the right semantics or that unsafe Markdown cannot execute.
- There is no test of the click-away behavior described in the README, including clicking another note or a note action.
- Store tests cover only note placement and theme contrast. They do not cover Markdown updates, `updatedAt`, hydration, save/reload, canvas isolation, or migration from existing HTML-shaped data.
- There is no real-browser runner. Consequently no existing test covers actual focus transfer, textarea sizing, pointer capture/drag conflicts, link navigation, CSS overflow, mobile viewport behavior, or screenshots.
- The checked-in dependency set is not currently reproducible as a green suite. Under the required Node 22.23.1, `npm test` fails before collection because `@testing-library/react@16` has an undeclared-in-this-project runtime peer on `@testing-library/dom` and that package is absent. The shell's default Node is also v14.17.0, which cannot parse Vitest's `||=` syntax; contributors must use `.nvmrc`.
- `react-markdown` and `remark-gfm` are now declared, but there are no tests defining their accepted syntax or safety boundary.

## Test architecture

Use three layers. Do not duplicate every assertion at every layer.

| Layer | Runner | Purpose | Target time |
| --- | --- | --- | --- |
| Unit/component | Vitest + jsdom + React Testing Library | Markdown semantics, the VIEW/EDIT state machine, keyboard behavior, store actions | under 2 seconds |
| App integration | Vitest + jsdom | Multiple-note coordination, autosave wiring, archive/canvas interactions | under 2 seconds |
| Critical-path browser | Playwright Chromium, with a WebKit smoke run in CI | Real focus, pointer, layout, persistence/reload, keyboard, and visual regressions | under 30 seconds |

Testing Library recommends queries by accessible role/name and `user-event` for interactions because it performs the focus/input/event sequence a user action causes, rather than dispatching a single synthetic event ([query priority](https://testing-library.com/docs/queries/about/), [`user-event` introduction](https://testing-library.com/docs/user-event/intro/)). Tests should therefore use `getByRole`, `getByLabelText`, `user.click`, `user.keyboard`, `user.clear`, and `user.type`; `data-testid` should be reserved for the note's stable ID or drag surface when no user-facing selector exists.

### Component boundaries worth extracting

These boundaries make the core behavior directly testable without mounting the entire board:

- `MarkdownView({ source })`: Markdown-to-React rendering policy.
- `NoteEditor({ value, onCommit, onCancel })`: labelled native `textarea`, focus, draft, commit/cancel.
- `StickyNote({ note, ...actions })`: VIEW/EDIT state and action/drag event boundaries.
- A store factory or exported initial-state/reset helper: isolated store tests without sharing the module singleton or accidentally removing Zustand actions during reset.

The implementation may keep these in one source file initially, but tests should address the responsibilities separately.

## Exact component cases

### P0 — `MarkdownView`

Use one compact fixture containing:

````md
# Heading

A **bold** and _emphasized_ [safe link](https://example.com).

- first
- second

- [x] done
- [ ] next

| A | B |
| - | - |
| 1 | 2 |

`inline` and:

```js
const answer = 42
```
````

Assert:

- The source syntax itself (`#`, `**`, link destination markup) is not displayed as editor text in VIEW mode.
- Heading, paragraph, strong, emphasis, link, list/list items, GFM task checkboxes/table, inline code, and code block have their expected semantic elements.
- The source string is not mutated. Rendering and then entering EDIT returns the byte-for-byte fixture, including blank lines, trailing newline, Unicode/emoji, and Markdown punctuation.
- Empty source renders a stable empty-note affordance that can still be activated; whitespace-only source does not crash.
- Malformed/incomplete Markdown (`**open`, unmatched backticks, incomplete link) renders as text without throwing and remains exactly editable.
- Raw HTML such as `<script>`, `<img onerror=...>`, and `javascript:`/`data:` URLs do not execute or produce unsafe navigable attributes. `react-markdown` is safe by default because it does not use `dangerouslySetInnerHTML`; adding raw-HTML or transform plugins changes that boundary, and its maintainers recommend sanitization if plugins can introduce unsafe HTML ([react-markdown security notes](https://github.com/remarkjs/react-markdown#security)).
- Decide and lock link behavior: clicking a link must follow/open the link and must **not** enter edit mode. Clicking other rendered note content enters edit. This event boundary needs its own test.

Do not snapshot the complete renderer DOM. Prefer explicit semantic assertions; if a snapshot is retained, scope it only to the small Markdown fixture.

### P0 — `NoteEditor`

Assert:

- It is a native multiline textbox with a unique accessible name such as `Edit note: <derived title or id>`.
- On mount it receives focus and contains the exact raw Markdown string.
- `user.clear()` and `user.type()` change only the local draft until the documented commit event.
- Newlines, tabs, Markdown punctuation, Unicode, emoji, and pasted multi-line Markdown remain exact. Include CRLF input only if the product promises to preserve rather than normalize it.
- `Escape` calls cancel once with no update; the original rendered content returns.
- Explicit Done, if present, commits once. The chosen click-away behavior commits once on blur.
- Blur caused by moving focus to a note-owned action does not double-commit or archive stale text. Specify whether colour/archive first commits the draft or requires leaving edit; test that chosen order.
- Composition is not committed mid-composition: `compositionstart` → input → `compositionend` retains the composed text. The real-browser suite must verify at least one IME-style sequence.
- An unmount caused by canvas/archive switching has an explicit policy: commit the current draft before switching, or cancel it. Silent data loss is forbidden.
- No formatting toolbar or rich-text command is present. The textbox exposes raw Markdown and normal browser undo/redo.

### P0 — `StickyNote` state machine

Assert:

- Initial state contains rendered Markdown and no textbox.
- Mouse click on rendered body enters EDIT; keyboard focus plus `Enter` also enters EDIT. If Space is supported, test it; do not steal Space while a descendant link/control is focused.
- EDIT contains raw source and no simultaneously visible rendered preview unless the product explicitly adds one later.
- Commit replaces source and renders the changed semantics (for example, changing `plain` to `# Title` produces a level-one heading).
- Escape restores the original view and source.
- VIEW → EDIT → Done with no changes does not update `updatedAt` unnecessarily.
- Rapid double activation does not mount two editors or lose characters.
- Only one edit session exists per note. Rerenders caused by colour/theme/position do not reset the draft.
- Clicking/typing inside the textarea never starts dragging. Dragging the dedicated handle never enters EDIT.
- Archive/colour controls do not bubble into the edit activator.
- A note stays operable when content is empty, extremely long, or contains a long unbroken token.

### P1 — accessibility component checks

- VIEW affordance and textbox have stable roles/names; icon-only controls keep action-oriented accessible names.
- Focus is visibly returned to the note activation target after Done/Escape (visual focus appearance itself is a browser/manual assertion).
- Tabbing from the textbox reaches any Done/control in a predictable order and never traps focus.
- Run `axe` on VIEW and EDIT states, while recognizing automated accessibility checks are incomplete; Playwright's own guidance recommends combining axe, manual assessment, and inclusive testing ([Playwright accessibility testing](https://playwright.dev/docs/next/accessibility-testing)).

## Exact store cases

The store suite should use fake deterministic IDs and fake time where needed, and a fresh store/localStorage per test.

### P0

- `noteAt(point)` creates canonical Markdown (for example `# Untitled note\n\nClick to write…`), not HTML.
- `updateNote(id, { content })` changes only the target note on the selected canvas, preserves other note fields, and advances `updatedAt` only when content actually changes.
- Updating one note does not affect a note with a different ID or notes on another canvas.
- An empty Markdown string is a valid saved value; it must not be replaced by starter content through a truthiness fallback.
- `save()` serializes the exact Markdown, selected canvas, positions, pin state, colours, and theme. Parse the stored JSON and assert values, not a whole-string snapshot.
- Hydration recreates the same rendered/editable source after a fresh store/app instance.
- Malformed JSON, missing storage, and storage write failure leave a usable default board and do not crash editing.
- Persistence does not serialize transient UI state such as `editing` or `draft`.

### Migration contract

Existing users currently have HTML-shaped `content`. Introduce a versioned persisted schema and test all supported inputs:

- current version + Markdown passes through unchanged;
- old unversioned starter HTML converts to expected Markdown once, including headings, paragraphs, lists, emphasis, and links;
- plain legacy text remains plain text;
- malformed/hostile legacy HTML cannot become executable content;
- migration is idempotent;
- unknown/newer schema version fails safely without overwriting the only stored copy.

A migration test fixture should be copied from the currently shipped welcome note so future refactors cannot accidentally discard real local data.

## Exact app integration cases in jsdom

These tests mount `App` with a known board and exercise responsibilities crossing components/store:

1. **Golden round trip:** rendered heading/list → click note → raw Markdown textbox → replace with new Markdown → click neutral canvas area → new heading/list rendered → store contains exact source.
2. **Cancel:** edit → type → Escape → original rendered and store unchanged.
3. **Two notes:** edit first → type → activate second. First commits exactly once; only second has a textbox; both stored values are correct.
4. **Action isolation:** while viewing/editing, colour change and archive do not accidentally activate a hidden editor, drag a note, or lose/double-save text.
5. **Canvas isolation:** commit on canvas A, switch to B and back, and find A's rendered update intact.
6. **Archive/restore:** edited Markdown remains semantic in archive view and after restore.
7. **Autosave:** after commit, inspect `localStorage`; remount with a fresh store/module and confirm the rendered update survives.
8. **Keyboard-only:** Tab to note, Enter to edit, type, commit/cancel using the documented keys, and confirm focus restoration.
9. **No unsafe DOM:** hydrate hostile Markdown and verify no script/event handler/unsafe URL is present.

Replace the existing full-App snapshot with these assertions. A small ARIA snapshot can be added later at the browser layer for VIEW and EDIT; Playwright documents ARIA snapshots as accessibility-tree contracts and warns that targeted assertions remain easier to diagnose for specific values ([ARIA snapshot guidance](https://playwright.dev/docs/aria-snapshots)).

## What jsdom cannot validate

Vitest describes jsdom as an emulated browser environment running inside Node; it is not a real browser ([Vitest environments](https://vitest.dev/guide/environment)). Keep the following out of jsdom-only acceptance:

- Geometry and paint: note overlap, textarea `scrollHeight`, auto-grow behavior, clipping/overflow, shadows, opacity, focus-ring visibility, responsive layout, and text wrapping.
- Real pointer behavior: pointer capture, drag thresholds, coordinate transforms, touch/pen input, native text selection versus drag.
- Browser focus edge cases: actual focus timing around pointerdown/click/blur, link navigation, reload, PWA/offline lifecycle, and OS/browser keyboard shortcuts.
- Native editing fidelity: selection, clipboard, undo/redo, IME composition, spellcheck, and mobile virtual keyboard resizing.
- CSS visual state: jsdom can expose classes/styles but does not prove what the user sees.

Likely shims for component tests:

- Stub `requestAnimationFrame` deterministically or await a `findByRole`/`waitFor` focus assertion.
- Provide a minimal `ResizeObserver` only if textarea autosizing uses it; assert the callback contract, not pixels.
- Stub pointer-capture methods only for the unit event-boundary test.
- Clear localStorage and restore all spies/mocks after every test.
- Avoid testing `document.execCommand`; it is absent/incomplete in jsdom and should leave the product with the rich-text implementation.

Vitest Browser Mode could fill some gaps, but this app also needs full reload/localStorage, pointer, screenshot, and cross-browser flows; one Playwright E2E layer is simpler than adding a second browser runner. Vitest itself distinguishes Node/jsdom environments from native Browser Mode ([Vitest Browser Mode](https://main.vitest.dev/guide/browser/)).

## Playwright critical-path suite

Add `tests/e2e/note-editing.spec.js` and seed localStorage with a stable fixture before navigation. Use accessible locators, not CSS implementation selectors; Playwright locators provide retryability/auto-waiting ([locator guidance](https://playwright.dev/docs/locators)).

### P0 browser cases

1. **Rendered by default**
   - Open at desktop viewport.
   - Assert a semantic heading/list/link and absence of textbox/raw syntax.
   - Assert note body is not covered/clipped with a targeted screenshot.

2. **Click, edit raw Markdown, commit**
   - Click non-link rendered text.
   - Assert textarea focus and exact source value.
   - Replace content with a fixture containing heading, list, task item, link, Unicode, and trailing newline.
   - Click empty board.
   - Assert textbox disappears and semantic result appears.

3. **Reload persistence**
   - Reload the page after case 2.
   - Assert rendered update remains.
   - Re-enter edit and assert exact source, including blank/trailing lines.

4. **Cancel**
   - Type a destructive change, press Escape, assert original render/value and focus return.

5. **Two-note handoff**
   - Edit note A then click note B.
   - Assert A committed, B focused, and exactly one textbox exists.

6. **Drag/edit separation**
   - Drag only the handle and assert position changes without editor opening.
   - Drag/select/type inside the textarea and assert note position does not change.

7. **Link isolation and safety**
   - A safe rendered link triggers the documented navigation behavior without edit mode.
   - Hostile URL/raw HTML fixtures cannot execute (`window` sentinel remains unchanged) or navigate.

8. **Narrow viewport**
   - Repeat the core edit/commit flow around 390×844.
   - Assert the focused editor and action controls remain within viewport and are not obscured.

9. **Keyboard-only**
   - Reach the note with Tab, Enter EDIT, type, Escape/Done, and verify focus.

Run the P0 path on Chromium for every change and a smaller VIEW → EDIT → commit → reload smoke path on WebKit. Do not use arbitrary sleeps. Use Playwright's web-server configuration to start Vite and its `baseURL` support for relative navigation ([web server configuration](https://playwright.dev/docs/test-webserver)).

### Visual and accessibility coverage

- Keep small element screenshots for one note in VIEW and EDIT at desktop and narrow widths; avoid whole-page baselines containing dynamic IDs or coordinates.
- Mask/disable animations and use the same CI OS/browser image for baselines. Playwright warns screenshot results vary with OS, browser, hardware, settings, and headless mode ([visual comparisons](https://playwright.dev/docs/test-snapshots)).
- Add `@axe-core/playwright` scans for the board in VIEW and EDIT. Also manually test screen reader announcements, zoom, text selection, IME, touch drag, and focus visibility.
- Record traces on first retry in CI; Playwright recommends traces for CI failure diagnosis ([best practices](https://playwright.dev/docs/best-practices)).

## Tooling gaps and recommended scripts

Add or repair:

- `@testing-library/dom@^10` — required peer for the installed React Testing Library; without it no test file currently collects.
- `@playwright/test` plus pinned Chromium/WebKit browser installation.
- `@axe-core/playwright` for automated browser accessibility smoke tests.
- Optionally `@vitest/coverage-v8`; Vitest's coverage provider is a separate package ([Vitest coverage](https://vitest.dev/guide/coverage.html)).
- A package-manager/Node guard (`engines.node`, existing `.nvmrc`, and CI setup pinned to 22.23.1). The current default shell's Node 14 fails before Vitest starts.

Recommended scripts:

```json
{
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage",
  "test:e2e": "playwright test",
  "test:e2e:update": "playwright test --update-snapshots",
  "check": "npm test && npm run build && npm run test:e2e"
}
```

Coverage is a backstop, not the target. If thresholds are introduced, apply them to the small editor/store modules (suggested initial gate: 90% statements/branches there), not to generated PWA or visual shell code.

## Release gates

### Pull request

- Node 22.23.1 clean install succeeds.
- Vitest component, integration, store, and security tests pass.
- Production build succeeds.
- Chromium P0 E2E, axe scan, and stable note screenshots pass.

### Main/release

- Chromium full suite plus WebKit smoke suite pass from a clean browser profile.
- Manual desktop and narrow-viewport smoke passes for focus, text selection, IME, undo/redo, link behavior, and drag/edit separation.
- A real existing HTML-shaped localStorage fixture migrates without data loss.

The sticky-note experience is ready only when all of these observable statements are true:

- Notes open rendered, not as raw syntax or HTML.
- One action exposes the exact Markdown source in a focused native editor.
- Commit, cancel, note-to-note handoff, canvas switching, archive/restore, and reload have tested data-loss semantics.
- Markdown rendering is semantic and hostile content is inert.
- Editing never drags the note, and dragging never opens the editor.
- The same core path passes in a real desktop browser and a narrow viewport.
- The suite is reproducibly green from a clean install on the pinned Node version.
