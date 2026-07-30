# Stickstick

Stickstick is a local-first canvas for Markdown-native sticky notes. Its v1 product contract is intentionally narrow:

> Notes are rendered Markdown at rest. Click one and the same surface becomes a focused textarea containing the exact raw Markdown. Finish editing and it becomes rendered Markdown again.

That view/edit loop is the primary use case. Features that make it less direct are out of scope.

## v1 interaction

- **View:** notes always open as rendered Markdown.
- **Edit:** click non-interactive note content, or focus the note and press `Enter`.
- **Write:** edit the exact source in a native textarea. There is no rich-text conversion.
- **Finish:** click **Done**, click outside, press `Escape`, or press `Command/Ctrl + Enter`. Every finish path saves.
- **Links:** rendered links remain links and do not open the editor.
- **Move:** drag only the handle in the note header. Arrow keys on the handle provide a non-drag alternative.
- **Create:** use **New note**, double-click blank canvas space, or use the empty-board action.
- **Archive:** use the × action; restore from the archive workspace.
- **Persist:** the board saves to browser `localStorage` under `stickstick-markdown-board`.

Markdown rendering supports CommonMark plus GitHub-flavored tables, task lists, autolinks, and strikethrough. Raw HTML is ignored.

## Technical shape

- React 18 and Vite
- Zustand for the local board
- `react-markdown` + `remark-gfm` for rendered notes
- A controlled native `<textarea>` for exact raw Markdown
- Radix Dropdown Menu for accessible canvas/color menus
- Vitest, Testing Library, and user-event for the release-critical interaction suite
- Vite PWA for installability and offline assets

The architecture and binding decisions are documented in [docs/architecture.md](docs/architecture.md). The development and release workflow is in [docs/development.md](docs/development.md).

## Requirements

- nvm
- Node.js 22.23.1, pinned in `.nvmrc`
- npm

Always enter the project through nvm:

```bash
source /Users/kk/.nvm/nvm.sh
nvm use
```

## Install and run

```bash
npm install
npm run dev
```

Vite normally serves the app at `http://localhost:5173`.

On macOS, `npm run restart` builds the app, restarts the project-owned Vite process at `127.0.0.1:5173`, and opens it.

## Quality gates

```bash
npm run check
```

This runs:

1. the behavioral test suite;
2. the production build;
3. the JavaScript bundle budget.

The suite is assertion-based rather than snapshot-based. Its v1 contract covers:

- semantic Markdown and GFM rendering;
- inert HTML and unsafe URLs;
- exact source exposure and round-trip preservation;
- focus, `Enter`, `Escape`, Done, blur, and `Command/Ctrl + Enter`;
- only one active editor;
- links that do not trigger editing;
- editor/drag isolation and keyboard movement;
- empty notes, creation, archive, and restore;
- exact persistence with no transient editor state.

## Project map

```text
src/App.jsx                  Note state machine and board UI
src/store.js                 Markdown-native board state and persistence
src/styles.css               Opaque visual system and responsive layout
src/App.test.jsx             View/edit/security/integration contract
src/store.test.js            Store and persistence contract
docs/architecture.md         v1 decisions, non-goals, and regression rules
docs/development.md          nvm workflow and release checklist
docs/research/               Baseline audit, product research, test strategy
scripts/check-bundle.mjs     Initial JavaScript budget
scripts/rebuild-and-launch.sh macOS local restart helper
```

## Data policy

v1 is a clean break from the discarded HTML/contentEditable prototype. There is deliberately no HTML migration or legacy storage compatibility. Clearing site data resets the app.
