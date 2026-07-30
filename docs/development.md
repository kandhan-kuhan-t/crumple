# Development and release workflow

Follow the active [engineering quality contract](quality.md) for inspection,
implementation, coverage, snapshot review, and handoff. This document describes
the commands; the quality contract describes the standard of proof.

## Enter the project correctly

The repository is pinned to Node 22.23.1. The shell may otherwise select an obsolete global Node, so always use nvm:

```bash
cd /Users/kk/Projects/personal/stickstick-web
source /Users/kk/.nvm/nvm.sh
nvm use
node --version
```

The printed Node version must be `v22.23.1`.

## Daily loop

```bash
npm install
npx playwright install chromium
npm run dev
```

For a returning session, first run `git status --short` and `git log -5
--oneline`, then read the root [decision record](../decisions.md). It captures
the durable product, architecture, storage, visual-system, and workflow choices
that are easy to lose between sessions. Update it in the same commit whenever a
major choice changes.

Run the component catalog separately with:

```bash
npm run storybook
```

Before changing behavior, read:

- [quality.md](quality.md) for the mandatory working and review contract;
- [component-library.md](component-library.md) for component and Storybook conventions;
- [v2-architecture.md](v2-architecture.md) for active binding decisions and non-goals;
- [research/block-markdown-editor-interactions.md](research/block-markdown-editor-interactions.md) for product/library evidence;
- the existing tests for the executable interaction contract.

For a focused change:

```bash
npm test -- --run src/App.test.jsx
```

For store changes:

```bash
npm test -- --run src/store.test.js
```

## Required release gate

Run:

```bash
npm run check
```

`npm run check` runs repository policy, Vitest, the production build, the bundle
budget, the static Storybook build, and the managed-Chromium Playwright suite.
All six are mandatory. Do not tag, release,
or hand off a change unless this exact command is green. `npm run check:full`
is retained as an alias for the same gate.

The repository-policy stage checks the Node pins and release-gate composition,
rejects focused or skipped tests, prevents known unsafe editor APIs and raw-HTML
dependencies from entering production, and verifies that active documentation
links to the quality contract. Run it alone for fast documentation/configuration
feedback:

```bash
npm run check:policy
```

If Playwright reports that Chromium is missing, run:

```bash
npx playwright install chromium
```

Do not skip the browser suite. Intentional visual changes require:

1. run `npm run test:visual:update`;
2. inspect every changed image in `e2e/visual.spec.js-snapshots/` and
   `docs/screenshots/`;
3. confirm the change is expected rather than masking a regression;
4. rerun `npm run check` without the update flag.

Then manually verify in a real browser:

1. Clear site data to start from the v1 Markdown store.
2. Confirm the welcome note is rendered.
3. Click ordinary content and confirm only that source block appears and is focused.
4. Confirm neighboring headings, paragraphs, and list items remain rendered and do not jump.
5. Use Tab/Shift-Tab on a list item and Enter to continue its marker.
6. Press Up and Down from the middle of a source slice and confirm the adjacent
   block opens on the first press.
7. Use Shift+Up and Shift+Down to select adjacent blocks, delete the selection,
   and repeat by dragging across rendered blocks with the mouse.
8. Clear a block, press Backspace, and confirm the previous block opens at its end.
9. Repeat finishing with Escape, click-away, and `Command/Ctrl + Enter`.
10. Reload and confirm the last exact source persisted.
11. Confirm a link navigates without opening editing.
12. Confirm dragging works only from the handle.
13. Confirm arrow keys move a focused handle.
14. Check long content, an empty note, archive, and restore.
15. In the paintbrush menu, verify Relaxed, Standard, and Swift archive speeds
    remain physically identical, differ in duration, and persist after reload.
    Confirm reduced-motion mode skips all three.
16. Confirm editing adds no focus ring, font, foreground, or background change,
    and that no note becomes unreachable offscreen.

Keep release-critical browser behavior encoded in Playwright. The manual pass is
supplementary and cannot replace `npm run check`.

## Review checklist

Reject a change if it:

- changes `note.content` away from plain Markdown;
- adds an HTML storage/rendering path;
- makes view and edit visible at the same time;
- adds another editor instance;
- lets body or textarea events start dragging;
- weakens raw-HTML/unsafe-URL tests;
- changes save semantics without updating architecture, UI help, and tests together;
- adds visual controls without a concrete benefit to the core note loop;
- updates snapshots without inspecting the visual diff and asserting the
  associated user-observable behavior.
- weakens `scripts/check-repository.mjs` merely to make a feature pass;
- leaves focused/skipped tests, debugging output, stale comments, or unrelated
  formatting churn in the final diff.

## Dependency workflow

Use nvm for package operations:

```bash
source /Users/kk/.nvm/nvm.sh
nvm use
npm install <package>
```

Prefer the smallest dependency that owns a real problem. For this app:

- `react-markdown` owns Markdown-to-React rendering;
- `remark-gfm` owns GFM syntax;
- the browser owns textarea editing;
- Radix owns the accessible dropdown behavior;
- app code owns the small view/edit/move state machine.

Do not adopt a full editor or UI framework just to replace these narrow responsibilities.
For reusable interface patterns, follow
[component-library.md](component-library.md): build on the current native,
Radix, Lucide, and CSS stack, and document meaningful variants in Storybook.

## Release versioning

`package.json`, Git tags, and release notes must agree. Releases use:

```text
release: v5.0
package version: 5.0.0
Git tag: v5.0
```

For v5.1 npm metadata, the corresponding release identifiers are:

```text
release: v5.1
package version: 5.1.0
Git tag when cut: v5.1
```

Release notes should state user-observable changes, the exact quality gates run, and any browser checks that remain manual.
