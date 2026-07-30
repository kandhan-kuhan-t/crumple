# Engineering quality contract

Canonical path: `docs/quality.md`.

Status: active. This is the operational standard for every code, behavior,
styling, dependency, test, documentation, and build-workflow change.

The product is intentionally small, but its editing behavior is not simple.
Treat existing architecture decisions and tests as constraints, not suggestions.
Prefer a narrow, well-proved change over a broad cleanup.

## Before editing

1. Read `AGENTS.md`, this document, and the active architecture section related
   to the change.
2. Inspect `git status` and preserve unrelated user changes.
3. Read the implementation and its nearest tests before proposing a replacement.
4. State the user-observable outcome and identify which product invariants it
   could affect.
5. Search for all callers and duplicated assumptions. Do not change a public
   function, state shape, storage shape, CSS hook, or accessible name from one
   file in isolation.

If the behavior is unclear, derive it from this priority order:

1. the user's current request;
2. `AGENTS.md` and [v2-architecture.md](v2-architecture.md);
3. executable tests;
4. current implementation;
5. historical documents in `docs/architecture.md` and `docs/research/`.

Historical documents explain prior decisions; they do not override the active
v2 contract.

## Implementation rules

- Keep the diff limited to the requested outcome. Do not combine feature work
  with speculative refactors, dependency upgrades, or formatting churn.
- Preserve `note.content` as the only canonical Markdown string. Never derive
  saved content from rendered DOM.
- Keep editor state transient. Persist only the board data explicitly defined
  by the store.
- Reuse the parser-derived ranges and source-splice helpers. Do not find a block
  by searching for its displayed text.
- Maintain one native textarea at most, mounted only for the active range.
- Keep editing, links, controls, checkboxes, selection, and dragging isolated.
- Preserve accessible roles, names, focus restoration, and keyboard equivalents
  when changing controls.
- Keep raw HTML and unsafe URLs inert. Do not add `rehype-raw`,
  `dangerouslySetInnerHTML`, `contentEditable`, `execCommand`, or DOM-to-source
  conversion.
- Avoid a dependency unless it owns a necessary problem better than a small
  local implementation. Explain new runtime dependencies in the handoff.
- Do not silence errors with empty catches, broad mocks, disabled assertions,
  `.only`, `.skip`, relaxed screenshot thresholds, or snapshot regeneration.

## Required coverage by change surface

| Change surface | Minimum proof |
| --- | --- |
| Source slicing, structural keys, history patches | Focused Vitest unit cases including boundaries and exact unchanged source |
| Rendering, activation, saving, security, store behavior | Testing Library behavior test |
| Focus, pointer, selection, reload, or browser keyboard behavior | Playwright interaction assertion |
| Typography, spacing, geometry, color, focus treatment | Playwright assertion plus reviewed golden and full-page captures |
| Dependency or build configuration | Repository policy, production build, bundle budget, complete gate |
| Reusable component or component variant | Story for each meaningful state, static Storybook build, and applicable behavior/visual coverage |
| Documentation or comments only | Repository policy and link/command verification; run the complete gate if instructions or workflows change |

For every bug fix, first add or identify a test that fails for the reported
behavior and passes for the fix. Assert what the user observes or what data is
preserved, not private implementation details.

## Verification sequence

During development, run the narrowest relevant test for fast feedback. Before
handoff, always run the exact complete gate from the pinned Node environment:

```bash
source /Users/kk/.nvm/nvm.sh
nvm use
npm run check
```

`npm run check` must retain all of these stages:

1. repository policy;
2. Vitest behavior and source-preservation tests;
3. production build;
4. initial JavaScript bundle budget;
5. static Storybook catalog build;
6. managed-Chromium interaction and visual-regression tests.

Do not claim that a change is complete if any stage was skipped, failed, or was
run before the final edit. Report the exact failure and remaining uncertainty.

## Snapshot discipline

A screenshot mismatch is evidence to inspect, not a baseline-update instruction.
For an intentional visual change:

1. run `npm run test:visual:update`;
2. inspect every changed golden image and full-page capture;
3. confirm the corresponding behavior assertion describes the intended change;
4. rerun `npm run check` in comparison mode.

Never weaken the screenshot threshold or update unrelated images to obtain a
green result.

## Review and handoff

Review the final diff for accidental scope, stale comments, debug output,
unhandled edge cases, and test assertions that could pass without the feature.
The handoff must say:

- what changed in user terms;
- which files or contracts changed;
- which tests were added or updated;
- that `npm run check` passed, or the exact blocker if it did not;
- whether snapshots, dependencies, storage, or architecture changed.

Do not report completion based on confidence. Report it based on current,
reproducible evidence.
