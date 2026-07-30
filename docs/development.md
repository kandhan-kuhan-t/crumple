# Development and release workflow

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
npm run dev
```

Before changing behavior, read:

- [architecture.md](architecture.md) for binding decisions and non-goals;
- [research/sticky-note-markdown-editing.md](research/sticky-note-markdown-editing.md) for product/library evidence;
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

Do not tag or release unless tests, the production build, and the bundle budget are all green.

Then manually verify in a real browser:

1. Clear site data to start from the v1 Markdown store.
2. Confirm the welcome note is rendered.
3. Click ordinary content and confirm the exact raw Markdown appears and is focused.
4. Change a heading and list, then finish with Done.
5. Repeat with Escape, click-away, and `Command/Ctrl + Enter`.
6. Reload and confirm the last exact source persisted.
7. Confirm a link navigates without opening editing.
8. Confirm dragging works only from the handle.
9. Confirm arrow keys move a focused handle.
10. Repeat creation/editing at a narrow mobile-sized viewport.
11. Check long content, an empty note, archive, and restore.
12. Check visible focus rings and that no note becomes unreachable offscreen.

If browser automation is connected, encode these as automated browser tests instead of relying solely on the manual pass.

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
- updates snapshots instead of asserting user-observable behavior.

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

## Release versioning

`package.json`, Git tags, and release notes must agree. v1 uses:

```text
package version: 1.0.0
Git tag: v1.0.0
```

Release notes should state user-observable changes, the exact quality gates run, and any browser checks that remain manual.
