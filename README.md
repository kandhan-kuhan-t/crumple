# Stickstick

Stickstick is a local-first canvas for Markdown-native sticky notes. Its core product contract is intentionally narrow:

> Notes stay rendered. Click a Markdown block and only that block reveals its exact source in a seamless inline editor.

The source string remains canonical; the editor replaces only the parser-derived source range that was activated.
The sole supported runtime is a Safari-installed PWA on a 15-inch MacBook.

## v2.2 release

v2.2 adds persistent, note-level undo and redo with compact patch history for up
to 20,000 edit steps per note. Natural typing is grouped into predictable undo
steps, histories remain isolated between notes, redo is cleared by divergent
edits, and both note content and its history survive reloads. The release also
includes continuous cross-block navigation and selection refinements. It is
covered by Vitest, production and bundle checks, and managed-Chromium interaction
and visual-regression tests.

## v2 interaction

- **View:** notes always open as rendered Markdown.
- **Edit:** click a paragraph, heading, deepest list item, quote, code fence, or table. The rest of the note stays rendered.
- **Write:** edit the exact source slice in an auto-growing native control with no full-note editor chrome.
- **Navigate:** `Up` and `Down` move immediately to the previous or next editable block.
- **Lists:** `Tab` and `Shift + Tab` indent and outdent the active item. `Enter` continues bullets, ordered markers, and task markers; Enter on an empty marker exits the list.
- **Finish:** click outside, press `Escape`, or press `Command/Ctrl + Enter`. Every finish path saves.
- **History:** use the note controls or `Command/Ctrl + Z` to undo. Use `Shift + Command/Ctrl + Z` or `Ctrl + Y` to redo.
- **Links:** rendered links remain links and do not open the editor.
- **Move:** drag only the handle in the note header. Arrow keys on the handle provide a non-drag alternative.
- **Create:** use **New note**, double-click blank canvas space, or use the empty-board action.
- **Archive:** use the × action; restore from the archive workspace.
- **Persist:** the board and each note's compact edit history save to browser `localStorage` under `stickstick-markdown-board`.

Markdown rendering supports CommonMark plus GitHub-flavored tables, task lists, autolinks, and strikethrough. Raw HTML is ignored.

## Technical shape

- React 18 and Vite
- Zustand for the local board
- `react-markdown` + `remark-gfm` for rendered notes
- One controlled, auto-growing native `<textarea>` for the active Markdown block
- Radix Dropdown Menu for accessible canvas/color menus
- Vitest, Testing Library, and user-event for the release-critical interaction suite
- Vite PWA for installability and offline assets

The active architecture is documented in
[docs/v2-architecture.md](docs/v2-architecture.md). The engineering standard is
in [docs/quality.md](docs/quality.md), the component catalog standard is in
[docs/component-library.md](docs/component-library.md), and the development and
release workflow is in [docs/development.md](docs/development.md).

## Requirements

- nvm
- Node.js 22.23.1, pinned in `.nvmrc`
- npm
- Playwright's managed Chromium build

Always enter the project through nvm:

```bash
source /Users/kk/.nvm/nvm.sh
nvm use
```

## Install and run

```bash
npm install
npx playwright install chromium
npm run dev
```

Vite normally serves the app at `http://localhost:5173`.

On macOS, `npm run restart` builds the app, restarts the project-owned Vite process at `127.0.0.1:5173`, and opens it.

To browse existing components, states, colors, and assembled examples:

```bash
npm run storybook
```

Storybook runs at `http://localhost:6006`.

## Quality gates

```bash
npm run check
```

This runs:

1. repository policy checks for architectural and workflow regressions;
2. Vitest behavior and source-preservation tests;
3. the production build;
4. the JavaScript bundle budget;
5. the static Storybook catalog build;
6. Playwright interaction and visual-regression tests in managed Chromium.

`npm run check` is the complete required release gate. Do not substitute
`npm test`, `npm run build`, or a manual browser pass for it. `npm run
test:e2e` remains available for a focused Chromium run.

Reviewed full-page captures are written to `docs/screenshots/`; golden visual
snapshots live beside the Playwright spec. Regenerate intentional visual changes
with `npm run test:visual:update`, inspect every changed PNG, and then rerun
`npm run check` in comparison mode. Never update snapshots only to silence a
failure.

The Vitest suite uses behavioral assertions, while Playwright adds real-browser
assertions and reviewed visual snapshots. Together they cover:

- semantic Markdown and GFM rendering;
- inert HTML and unsafe URLs;
- parser-position source slices for paragraphs, headings, nested list items, quotes, fenced code, and tables;
- exact outside-range preservation and round-trip persistence;
- focus, list continuation, indentation, `Escape`, blur, and `Command/Ctrl + Enter`;
- only one active editor;
- links that do not trigger editing;
- editor/drag isolation and keyboard movement;
- empty notes, creation, archive, and restore;
- exact persistence with no transient editor state.

## Project map

```text
src/App.jsx                  Note state machine and board UI
src/markdownEditing.js       Lossless source-range and list-key transforms
src/store.js                 Markdown-native board state and persistence
src/styles.css               Desktop visual system
src/App.test.jsx             View/edit/security/integration contract
src/markdownEditing.test.js  Source-splice and structural keyboard contract
e2e/visual.spec.js           Chromium behavior and visual-regression contract
playwright.config.js         Deterministic local browser configuration
docs/screenshots/            Reviewed 15-inch MacBook desktop captures
src/store.test.js            Store and persistence contract
docs/v2-architecture.md      Active block-editor decisions and regression rules
docs/quality.md              Required engineering, testing, and handoff standard
docs/component-library.md    Storybook and component-library standard
docs/architecture.md         Preserved v1 whole-note editor decisions
docs/development.md          nvm workflow and release checklist
AGENTS.md                    Required agent workflow and product invariants
docs/research/               Baseline audit, product research, test strategy
scripts/check-bundle.mjs     Initial JavaScript budget
scripts/check-repository.mjs Enforced repository and architecture policy
scripts/rebuild-and-launch.sh macOS local restart helper
src/stories/                 Existing component and variant catalog
.storybook/                  Storybook React–Vite configuration
```

## Data policy

v1 is a clean break from the discarded HTML/contentEditable prototype. There is deliberately no HTML migration or legacy storage compatibility. Clearing site data resets the app.
