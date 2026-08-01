# Crumple repository instructions

## Working standard

- Read [`docs/quality.md`](docs/quality.md) before making any change. It defines
  the required inspection, implementation, test, snapshot, review, and handoff
  workflow.
- Read the implementation and nearest tests before editing. Search all callers
  before changing a function, state shape, storage shape, CSS hook, accessible
  name, or build command.
- Check `git status` first and preserve unrelated work already in the tree.
- Keep the change narrowly tied to the requested outcome. Do not mix in
  speculative refactors, dependency upgrades, or repository-wide formatting.
- Add a regression test for every bug fix. Test user-visible behavior and exact
  source/data preservation rather than private implementation details.
- Never bypass a failing check with `.only`, `.skip`, weaker assertions,
  broader mocks, a relaxed screenshot threshold, or unreviewed snapshot updates.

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

1. Repository policy checks.
2. Vitest behavior and source-preservation tests.
3. Production build.
4. Initial JavaScript performance budget.
5. Static Storybook catalog build.
6. Playwright interaction and visual-regression tests in managed Chromium.

Do not report completion after running only Vitest or only a production build.
If Chromium is missing, install it; do not skip the Playwright portion.
Run the gate after the final edit, and report the exact blocker if any stage
cannot pass.

For documentation-only changes (including Markdown files such as `README.md`,
`AGENTS.md`, and files under `docs/`) that do not alter executable code,
configuration, dependencies, build commands, release instructions, or snapshot
workflows, do not run `npm run check` or any browser tests. Review the diff and
run only lightweight checks relevant to the edited documentation, such as
`git diff --check` and verification of changed links or commands. This exception
overrides any general documentation-only verification guidance elsewhere in the
repository.

## Visual snapshots

- Playwright specifications live in `e2e/`.
- Golden comparisons live in `e2e/visual.spec.js-snapshots/`.
- Human-reviewable full-page captures live in `docs/screenshots/`.
- Any change to note editing, keyboard behavior, typography, spacing, note
  geometry, desktop layout, or editor focus treatment must include or update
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
Read `docs/component-library.md` before adding or changing a reusable visual
pattern, component variant, Storybook story, or UI dependency.
Record any major product, architecture, data, dependency, or workflow decision
in [`decisions.md`](decisions.md). Include the decision, its reason, material
alternatives, and follow-up notes in the same change that implements it.

The policy gate automatically rejects focused/skipped tests, a mismatched Node
pin, an incomplete release gate, raw-HTML editor APIs, and other known
architectural regressions. Do not weaken the policy to land a feature; change a
policy only alongside an explicit architecture decision and tests.
