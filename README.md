# Crumple

Crumple is a local-first canvas for Markdown-native sticky notes. Its core product contract is intentionally narrow:

> Notes stay rendered. Click a Markdown block and only that block reveals its exact source in a seamless inline editor.

The source string remains canonical; the editor replaces only the parser-derived source range that was activated.
The sole supported runtime is a Safari-installed PWA on a 15-inch MacBook.

## Product positioning

This is not a general-purpose whiteboard, drawing tool, diagrammer, database, or
"second brain." It is a private pinboard for Markdown notes: open the board,
double-click where the thought belongs, type, and leave the note pinned there.
Spatial placement is the organization.

The interaction promise is intentionally immediate:

1. Open the board and see the notes where they were left.
2. Double-click blank space to create and place a note in one action.
3. Type without choosing an object type, template, or editing mode.
4. Click one rendered block to change exactly that source.
5. Finish and return to a quiet, readable board.

The product should feel more like a physical desk than an infinite-canvas
workspace. Drawing tools, connectors, object palettes, nested navigation,
databases, AI panels, and elaborate organizational systems are explicit
non-goals. If a feature slows down creating, reading, or repositioning a note,
it probably does not belong.

Working positioning lines:

- **A private pinboard for Markdown notes.**
- **Not a whiteboard. Just a really fast note board.**
- **Open. Pin. Type. Done.**
- **Sticky notes for people who write in Markdown.**
- **Put a thought somewhere before it disappears.**
- **A quiet place to pin your thoughts.**
- **Notes that stay exactly where you left them.**

The rebrand should emphasize immediacy and physical placement rather than
generic productivity. Current naming directions include **Here**, **Plonk**,
**Tack**, **Pinny**, **Notelet**, **Jotboard**, **Quickpin**, **Pinstantly**,
**Put**, **Right Here**, **Dropnote**, **Pinpoint**, and **Little Corner**.
Two especially useful name-and-line combinations are:

- **Here** — Put a thought somewhere before it disappears.
- **Plonk** — Notes, wherever you put them.

## Current release: v1

v1 makes presentation preferences canvas-specific and expands the board
appearance controls. Each canvas now persists its own background, font, accent,
note treatment, archive speed, sound preference, and light/dark mode. The board
offers classic, cork, linen, grid-paper, and green-board backgrounds plus five
font choices. Glass and translucent note styles can use a transparent surface,
and new notes choose the nearest available position instead of covering an
existing pinned note.

The release is identified as `1.0.0` in both npm metadata files. Its interaction
and visual coverage includes every new background, typography persistence,
transparent-style eligibility, canvas theme isolation, and collision-aware note
placement.

## v5.0 release history

v5.0 makes the physical archive, restore, and permanent-delete effects follow
the selected sticky-note style and color. Effects resolve styles into six
material families so paper, gummy, glass, textile, organic, and rigid styles
deform and burn with distinct behavior. CRT Terminal keeps its dark default
surface, Candy Gummy keeps its pink default, and alternate note colors carry
through the live note and every transient effect. The release also expands the
visual treatment catalog and documents the family contract.

The release passed repository policy, 166 Vitest tests, the production build,
the initial JavaScript performance budget, the static Storybook build, and 21
managed-Chromium interaction and visual-regression tests.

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
- **Archive:** use the × action; the note physically crumples and flies into
  the dustbin. Restore it from the archive workspace.
- **Archive effects:** open the paintbrush menu to choose **Relaxed**,
  **Standard**, or **Swift** archive motion and optionally enable effects sound.
  Relaxed runs at 0.72×, Standard at 1×, and Swift at 1.7×.
  The preference is saved with the local board. Reduced-motion mode always
  skips the visual effect regardless of this speed setting.
- **Style-aware effects:** archive, restore, and permanent deletion capture the
  selected note style and rendered color. Material families preserve each
  style's recognizable surface and use family-specific deformation and burn
  behavior.
- **Persist:** the board and each note's compact edit history save to browser `localStorage` under `crumple-markdown-board`. Existing `stickstick-markdown-board` data is read automatically until Crumple has saved its own board.

Markdown rendering supports CommonMark plus GitHub-flavored tables, task lists, autolinks, and strikethrough. Raw HTML is ignored.

## Suggestions, ideas, and next steps

1. Link notes together.
2. Hyperlink a note title from another note.
3. Move notes by dragging the menu bar.
4. Refactor parts of the Crumple main menu bar UI.
5. Add a helper note covering basic Markdown rules.
6. Allow note width and height to be increased.

## Technical shape

- React 18 and Vite
- Zustand for the local board
- `react-markdown` + `remark-gfm` for rendered notes
- One controlled, auto-growing native `<textarea>` for the active Markdown block
- Radix Dropdown Menu for accessible canvas/color menus
- Vitest, Testing Library, and user-event for the release-critical interaction suite
- Vite PWA for installability and offline assets
- Lazy-loaded Three.js plus a deterministic connected paper solver for archive
  crumpling and rigid flight

The active architecture is documented in
[docs/v2-architecture.md](docs/v2-architecture.md). The engineering standard is
in [docs/quality.md](docs/quality.md), the component catalog standard is in
[docs/component-library.md](docs/component-library.md), and the development and
release workflow is in [docs/development.md](docs/development.md). Major
cross-session choices and their rejected alternatives are recorded in
[decisions.md](decisions.md).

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

## Resume work in a later session

Start by reading `AGENTS.md`, `docs/quality.md`, and `decisions.md`, then inspect
the current tree before choosing work:

```bash
git status --short
git log -5 --oneline
source /Users/kk/.nvm/nvm.sh
nvm use
npm install
```

Use `npm run dev` for the app and `npm run storybook` for the component catalog.
Before committing any change, run the complete `npm run check` gate. The
repository intentionally has no separate task backlog at this point; Git status,
the decision log, and the active architecture describe the durable handoff.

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
src/noteTreatments.js        Shared style catalog and animation material mapping
src/noteTreatments.css       Sticky-note treatment implementations
src/*Physics.js              Deterministic archive, restore, and burn solvers
src/*WebGL.js                Lazy Three.js renderers and resource cleanup
src/Dustbin.jsx              Archive entry point and physical bin variants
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
decisions.md                 Chronological major decision record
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
