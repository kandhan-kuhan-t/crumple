# Crumple decision record

Status: active. Last reconstructed and reviewed on 2026-07-31.

This is the durable, cross-session index of major project choices. It records
decisions evidenced by the repository and its 2026-07-31 Git history; it cannot
recover discussion that was never committed or written into the workspace.
Detailed implementation contracts remain in
[docs/v2-architecture.md](docs/v2-architecture.md), while
[docs/quality.md](docs/quality.md) defines how changes are proved.

Add a dated entry in the same commit whenever a major product, architecture,
storage, dependency, visual-system, or release-workflow choice changes. Do not
use this file as a task backlog or copy minor implementation details into it.

## 2026-07-31 — Keep the product a private Markdown pinboard

- **Decision:** Optimize for quickly creating, reading, editing, and spatially
  placing Markdown notes. Drawing, connectors, databases, nested navigation, AI
  panels, and general whiteboard features remain out of scope.
- **Why:** A narrow interaction promise keeps capture immediate and lets spatial
  placement be the organizing model.
- **Alternatives considered:** A general-purpose whiteboard, diagrammer, or
  “second brain.”
- **Notes:** The supported runtime is a Safari-installed PWA on a 15-inch
  MacBook. Product positioning and naming directions remain exploratory.
- **Evidence:** `17090ee`, [README.md](README.md).

## 2026-08-01 — Rename the product to Crumple without losing local boards

- **Decision:** Use Crumple in the product UI, PWA metadata, package metadata,
  exported backup names, and documentation. Read the prior Stickstick local
  storage key and backup format for backward compatibility; write only the new
  Crumple names.
- **Why:** The public product name must be consistent, while a local-first app
  must not strand data held only in a user's browser or existing backup files.
- **Alternatives considered:** Renaming internal identifiers without a user
  visible rebrand, or changing formats without legacy readers.
- **Notes:** The repository directory retains its existing filesystem name to
  avoid breaking developer paths.

## 2026-07-31 — Store one canonical Markdown string per note

- **Decision:** `note.content` is the only canonical content. Render through
  `react-markdown` and `remark-gfm`; never reconstruct source from the DOM.
- **Why:** Markdown must round-trip exactly, while raw HTML and unsafe URLs stay
  inert.
- **Alternatives considered:** HTML persistence, `contentEditable`, a parallel
  AST document model, and migration from the discarded HTML prototype.
- **Notes:** The Markdown-native store is a deliberate clean break; clearing
  site data resets it.
- **Evidence:** `17090ee`, [docs/architecture.md](docs/architecture.md).

## 2026-07-31 — Edit one parser-derived block in place

- **Decision:** Keep the note rendered and mount at most one native textarea for
  the active parser-derived source range. Splice only that range back into the
  canonical string.
- **Why:** This preserves reading context, native input behavior, and exact
  source outside the active block.
- **Alternatives considered:** A whole-note editor, per-block document storage,
  `contentEditable`, and a full editor framework.
- **Notes:** Links, checkboxes, controls, selection, and dragging are isolated
  from block activation. Tab is structural only for list items.
- **Evidence:** `2a9aec6`,
  [docs/v2-architecture.md](docs/v2-architecture.md).

## 2026-07-31 — Persist compact history per note

- **Decision:** Keep undo and redo journals as compact text patches alongside
  each note, capped at 20,000 steps. Group natural typing but make structural
  edits and block changes distinct steps.
- **Why:** Persistent, isolated history supports long-lived local notes without
  duplicating full content snapshots or replacing canonical Markdown.
- **Alternatives considered:** Session-only history, board-wide history, and
  storing a full string for every step.
- **Notes:** Divergent edits clear redo; history survives reload.
- **Evidence:** `ce918d1`.

## 2026-07-31 — Make one complete release gate mandatory

- **Decision:** `npm run check` is the sole handoff gate: repository policy,
  Vitest, production build, initial bundle budget, static Storybook build, and
  managed-Chromium interaction/visual tests.
- **Why:** Source preservation, browser interaction, performance, and visual
  geometry fail in different ways and need one reproducible proof.
- **Alternatives considered:** Treating unit tests, a production build, manual
  browser review, or snapshot regeneration as sufficient.
- **Notes:** Node is pinned to 22.23.1. Snapshot changes require inspection and a
  final comparison-mode gate.
- **Evidence:** `2e1814d`, `5bf2f16`,
  [docs/quality.md](docs/quality.md).

## 2026-07-31 — Use Storybook as the visual component specification

- **Decision:** Document meaningful reusable states and variants in Storybook,
  using the production React, native, Radix, Lucide, and CSS stack.
- **Why:** A browsable catalog makes the visual system reviewable without
  introducing a second application or styling system.
- **Alternatives considered:** Ad hoc demo routes, a second UI framework, or
  undocumented CSS-only variants.
- **Notes:** Story-only compositions must mirror production markup and classes;
  shared production patterns should be extracted once.
- **Evidence:** `5bf2f16`,
  [docs/component-library.md](docs/component-library.md).

## 2026-07-31 — Commit archive state before optional physical effects

- **Decision:** Archive, restore, and permanent delete update canonical state and
  accessibility status immediately. Archive and restore temporarily withhold the
  moving note from its destination render list until the lazy, `aria-hidden`
  Three.js effect completes; the effect can never own or reverse the action.
- **Why:** Data correctness and accessibility must not depend on WebGL, motion
  preference, animation completion, page visibility, or audio availability.
- **Alternatives considered:** Delaying store mutation until animation end,
  CSS-only approximations, and a continuously loaded 3D runtime.
- **Notes:** This prevents a destination note from appearing behind its flight
  animation. Reduced motion skips effects and shows the completed state
  immediately. Three.js stays outside the initial chunk. Solvers are
  deterministic and renderers own GPU cleanup.
- **Evidence:** `5bf2f16`, `6534336`, `d0d0727`.

## 2026-07-31 — Reuse one fixed-step simulation across speed presets

- **Decision:** Relaxed, Standard, and Swift multiply presentation time over the
  same deterministic simulation; they do not change solver timesteps or shapes.
- **Why:** Users can choose duration without changing the physical result or
  making tests nondeterministic.
- **Alternatives considered:** A free-form precision slider and separate
  animation variants per speed.
- **Notes:** Speed is canvas-specific in v5.1, and reduced motion overrides it.
- **Evidence:** `a0a14af`, `080d394`.

## 2026-07-31 — Map note styles to shared physical material families

- **Decision:** Resolve the style catalog into paper, soft, elastic, glass,
  organic, or rigid families for archive, restore, and burn effects. Capture the
  resolved style and color when an action starts.
- **Why:** Effects should preserve the recognizable resting material without
  requiring a bespoke solver for every visual treatment.
- **Alternatives considered:** Generic yellow paper for every effect and one
  physics/rendering implementation per style.
- **Notes:** Every style supports five opaque colors. Transparent is restricted
  to glass and explicitly translucent film treatments.
- **Evidence:** `0822c98`, `dda1de6`.

## 2026-07-31 — Scope presentation preferences to each canvas

- **Decision:** Persist mode, accent, background, font, note treatment, effects
  sound, and archive speed under `canvas.theme`.
- **Why:** Canvases are separate workspaces and should retain independent visual
  identities and effect preferences.
- **Alternatives considered:** One root-level board theme and per-note theme
  settings.
- **Notes:** Hydration merges legacy root-level values into canvas themes.
  Unknown values fall back to the default theme.
- **Evidence:** `dda1de6`.

## 2026-08-03 — Cache shader-ready archived-note captures without flashing a plain card

- **Decision:** Keep the existing DOM-derived shader texture for archived notes,
  but cache each decoded capture in memory by note content, color, treatment,
  rendered dimensions, and device pixel ratio. A cold cache reserves the card
  geometry while hidden until the texture is ready; a warm cache renders the
  shader in the first paint. A failed capture falls back to a readable, usable
  unshaded note.
- **Why:** The archive must retain the established crumpled appearance and
  source text without visibly changing from a plain sticky note after opening.
  Reusing a decoded texture removes repeat capture work without persisting
  derived images or changing canonical Markdown.
- **Alternatives considered:** A CSS crumple placeholder, an always-on shader
  over live DOM content, storing rendered images in board data, and delaying
  the archive state transition until capture completion.
- **Notes:** The cache is intentionally session-only and bounded to 50 images.
  Its key invalidates on source, surface, treatment, dimensions, or pixel-ratio
  changes. Playwright covers cold, warm, and failed-capture behavior alongside
  the visual baseline.


## 2026-07-31 — Place new notes in the nearest available space

- **Decision:** Search outward from the requested point for a bounded position
  that does not overlap pinned notes; use the least-overlapping candidate only
  when no open candidate exists.
- **Why:** Creation should preserve the user's spatial intent without hiding an
  existing note.
- **Alternatives considered:** Always stacking at the exact click/default point
  and implementing a global auto-layout.
- **Notes:** Archived notes do not reserve board space. Stored geometry remains
  simple note coordinates.
- **Evidence:** `dda1de6`.
