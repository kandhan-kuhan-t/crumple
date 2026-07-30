# Archive/delete flight animation

> Research record, not an implementation checklist. Current changes must still
> follow [the active architecture](../v2-architecture.md) and [engineering
> quality contract](../quality.md).

Researched on 2026-07-31. Narrow question: for this React sticky-note board,
what established, minimal approach supports a playful archive/delete effect in
which a note compresses and flies to a fixed dustbin, while respecting reduced
motion and optional sound?

## Recommendation

Add the current **`motion`** package and use its imperative
[`useAnimate` mini entry point](https://motion.dev/docs/react-use-animate) from
`motion/react-mini` for this single interaction. It is the best fit for this
app: the documentation describes `useAnimate` as manual, event-handler-capable
animation control with automatic cleanup, and the mini implementation uses the
Web Animations API (WAAPI). Motion reports it at **2.3 kB** and calls it the
smallest React animation library; the full declarative `motion` component is
reported as 34 kB before feature-loading measures. ([Motion bundle-size
guide](https://motion.dev/docs/react-reduce-bundle-size))

This is deliberately not a board-wide conversion to `motion.*` components. The
app needs one measured, imperative animation between two independently placed
elements, not general layout/drag animation. `useAnimate` accepts a scoped DOM
element or a selector and may be called from event handlers, which keeps the
integration local to an archive-flight overlay. ([Motion `useAnimate`
reference](https://motion.dev/docs/react-use-animate))

Do **not** add GSAP, a second animation library, or the full Motion declarative
surface for this feature. If a later feature needs list reflow or declarative
enter/exit animations, reassess Motion's `LazyMotion` + `m` route; the official
feature packages distinguish basic DOM/exit animation from the larger
layout/drag package. ([Motion feature-loading
guide](https://motion.dev/docs/react-reduce-bundle-size))

## Proposed interaction contract

1. Add a fixed, real `<button>` dustbin in the lower-right corner. Its name is
   `Open archived notes`; clicking it opens the existing archive view. The bin's
   visible crumpled-stickies are decorative, so they must be `aria-hidden`.
2. On any destructive-equivalent action (unpin/archive/close/mark done), first
   capture the source note and dustbin `getBoundingClientRect()` values. Create
   a non-interactive, `aria-hidden` visual-flight copy in a fixed overlay, then
   perform the normal store transition immediately. This preserves the existing
   app's data semantics even though the original note has left the rendered
   canvas.
3. Use the overlay copy for two short awaited `useAnimate` calls: a 100–140 ms
   squash/crumple (transform only: modest `scaleX`, `scaleY`, rotation), then a
   280–360 ms flight to the dustbin centre (computed `x`/`y`, shrinking,
   rotating, and fading). Clean it up after completion. The `useAnimate` docs
   show manual sequential exit composition with `usePresence`; that confirms
   the API is appropriate for controlled multi-step exit work. ([Motion custom
   exit example](https://motion.dev/docs/react-use-animate))
4. Briefly add a class to the dustbin at arrival so its lid/bin gives a small
   CSS-only bounce. Use the same tiny crumpled-note visual as the bin contents;
   it should never be a second archive data model.
5. The user-facing result must be announced independently of the animation
   (for example, a concise status message such as “Note archived”). Do not put
   the animated duplicate in the accessibility tree or move focus to the
   dustbin; retain/restores focus according to the originating control's normal
   behavior.

The optional declarative alternative is `AnimatePresence`, which is designed to
run `exit` animations before React removes keyed children. It is useful if note
cards later need ordinary fade exits, but its documented component surface is
substantially heavier and a direct child needs a stable unique key. ([Motion
`AnimatePresence` reference](https://motion.dev/docs/react-animate-presence))

## Reduced motion and sound

Use Motion's [`useReducedMotion`](https://motion.dev/docs/react-use-reduced-motion)
inside the archive controller. It tracks the device setting and updates when it
changes; Motion specifically recommends replacing potentially problematic
`x`/`y` motion with opacity or disabling the motion. In reduced-motion mode,
commit the archive immediately, skip both the flight and dustbin bounce, and
leave only the status update (or at most an instant opacity change). The CSS
`prefers-reduced-motion` media feature is also standardized for detecting a
user preference to minimize non-essential motion. ([Media Queries Level 5,
`prefers-reduced-motion`](https://www.w3.org/TR/mediaqueries-5/#prefers-reduced-motion))

Treat audio as a separate, persisted **Effects sound** preference, off by
default, and play it only from the user-initiated archive action. Do not claim
to ship Apple's “classic macOS delete” sound: a browser app cannot reliably
invoke a system sound, and bundling a copied system asset would require a
separate licence decision. Prefer a short original “paper crunch / delete”
effect, either as a reviewed, licensed asset or synthesized through the Web
Audio API. The W3C Web Audio specification defines `AudioContext` and its audio
graph / oscillator facilities for generated sound. ([Web Audio API
1.1](https://www.w3.org/TR/webaudio-1.1/)) Sound must not be the only feedback
for completion and should remain independently toggleable.

## Implementation guardrails

- Measure and animate a visual overlay, not the live draggable/editor note.
  This avoids changing the note's position, Markdown content, or one-textarea
  editing invariant while the archive transition runs.
- Animate `transform` and `opacity`; do not animate geometry properties such as
  `top`, `left`, `width`, or `height` for the flight.
- If multiple notes are archived quickly, give every flight its own immutable
  id and source/destination measurement. Never reuse one global timeout.
- The bin remains keyboard reachable and keeps its accessible archive name.
  The arrival bounce is never a substitute for its pressed/focus state.
- Add Playwright coverage for normal and reduced-motion archive paths, dustbin
  keyboard activation, focus/status behavior, and a screenshot with the bin
  contents. Keep the flight deterministic (fixed duration/easing) so visual
  tests can capture before or after it rather than race an in-between frame.

## Decision

Install **`motion`**, but import only `useAnimate` from `motion/react-mini` and
`useReducedMotion` from `motion/react`. This is an established React animation
API with a documented minimal bundle path, supports the measured two-stage
flight directly, and supplies a first-class reduced-motion signal. Build the
dustbin and its crumpled-stickies as regular HTML/CSS/SVG rather than generated
image assets.
