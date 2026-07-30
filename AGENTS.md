# Stickstick repository instructions

## Environment

- Use Node.js `22.23.1` through the repository's `.nvmrc`.
- Before running npm commands:

  ```bash
  source /Users/kk/.nvm/nvm.sh
  nvm use
  ```

- After the first `npm install`, install Playwright's managed browser:

  ```bash
  npx playwright install chromium
  ```

## Required verification

Run this before handing off any code, behavior, styling, or dependency change:

```bash
npm run check
```

This command is the complete release gate. It must pass all of the following:

1. Vitest behavior and source-preservation tests.
2. Production build.
3. Initial JavaScript performance budget.
4. Playwright interaction and visual-regression tests in managed Chromium.

Do not report completion after running only Vitest or only a production build.
If Chromium is missing, install it; do not skip the Playwright portion.

## Visual snapshots

- Playwright specifications live in `e2e/`.
- Golden comparisons live in `e2e/visual.spec.js-snapshots/`.
- Human-reviewable full-page captures live in `docs/screenshots/`.
- Any change to note editing, keyboard behavior, typography, spacing, note
  geometry, responsive layout, or editor focus treatment must include or update
  relevant Playwright coverage.
- Never update golden snapshots merely to make a failure pass. First inspect the
  diff and decide whether the UI change is intended.
- For an intentional visual change:

  ```bash
  npm run test:visual:update
  ```

  Inspect every changed PNG, then rerun `npm run check` in comparison mode.

## Product invariants

- `note.content` remains the only canonical Markdown string.
- At most one native textarea is mounted, and only for the active Markdown block.
- All unaffected blocks remain rendered while editing.
- Source outside the active parser-derived range is preserved exactly.
- Tab and Shift+Tab are structural only for list items; non-list Tab must not be
  trapped.
- Links, checkboxes, note controls, and editor events must not activate another
  block or move the note.
- Raw HTML and unsafe URLs remain inert.

Read `docs/v2-architecture.md` before changing the editing state machine and
`docs/development.md` before changing release or snapshot workflows.

