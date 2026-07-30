# Component library and Storybook

Status: active. This document defines Stickstick's current component-library
standard and review workflow.

All work described here also follows the
[engineering quality contract](quality.md).

## Standard

Stickstick uses the libraries and visual language already present in the app:

- React owns component composition and state;
- Radix Dropdown Menu owns accessible popup-menu behavior;
- Lucide supplies interface icons;
- the native browser controls text editing and focus;
- `src/styles.css` owns the current visual tokens and component variants.

Do not introduce a second UI framework or a parallel styling system. New
components should first reuse these primitives and existing CSS patterns. Add a
new dependency only when the current stack cannot correctly own the required
behavior.

Storybook is the browsable specification for this system. It documents existing
patterns without changing the production app or creating a separate theme.
Current stories live in `src/stories/` and cover:

- note and accent colors;
- Markdown typography;
- primary, icon, selected, and disabled controls;
- canvas tabs;
- the Radix color menu;
- sticky-note colors and interaction states;
- empty canvas and assembled workspace examples.

The paintbrush menu owns the selected canvas's background, color, sticky-note
style, typography, and optional effects preferences. Its **Note style** submenu
exposes the same shared style catalog
used by Storybook, grouped into the catalog's ten visual categories, with
**Classic** directly available as the default and fallback. Hovering or
keyboard-focusing a style previews it on the board without persistence;
selection commits it, while closing the menu restores the saved choice. Archive motion
exposes three textual presets—**Relaxed**, **Standard**, and **Swift**—rather
than a precision slider. The selected preset is shown in the parent menu and
checked in its submenu. Their playback multipliers are 0.72×, 1×, and 3×
respectively. These are playback-rate choices over one fixed-step simulation,
not separate visual variants.

Every note style supports all five note colors through its own surface palette.
Archive, restore, and permanent-delete effects capture that resolved surface and
use the style's material family, so Candy Gummy and other styles do not revert
to generic yellow paper while moving or disappearing. A style whose recognizable
resting surface is not yellow, such as Candy Gummy or CRT Terminal, keeps that
surface as its default color slot and derives the other four choices from it.

The story catalog includes small story-only compositions where production
components are currently private to `App.jsx`. These compositions must mirror
production markup and classes exactly. When a pattern becomes reusable in the
application, extract it once into `src/` and make both the app and its story
import that implementation.

## Run locally

Use the pinned Node version:

```bash
source /Users/kk/.nvm/nvm.sh
nvm use
npm run storybook
```

Open `http://localhost:6006`. Use the Storybook toolbar to review light/dark
themes and all five accent palettes.

Build the static catalog with:

```bash
npm run build-storybook
```

The output goes to ignored `storybook-static/`. The static build is part of
`npm run check`, so broken stories, imports, Docs, or addon configuration block
handoff.

## Adding or changing a component

1. Start from an existing Radix/native primitive and current CSS class.
2. Define the component's semantic role, accessible name, keyboard behavior,
   states, and variants before styling additions.
3. Add a focused story for every user-visible variant and meaningful state.
4. Keep application behavior assertions in Vitest or Playwright; Storybook is
   not a substitute for the release-critical test suite.
5. For visual application changes, follow the golden-snapshot workflow in
   [development.md](development.md).
6. Run `npm run build-storybook`, then the complete `npm run check` gate.

The current catalog is a review surface, not permission to redesign existing
components. Visual changes still require an explicit product decision and
reviewed application snapshots.
