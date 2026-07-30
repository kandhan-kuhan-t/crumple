# Physically credible sticky-note crumple and archive flight

> Architecture research, not an implementation change. Current work must still
> follow the [active architecture](../v2-architecture.md), [component-library
> contract](../component-library.md), and [engineering quality
> contract](../quality.md).

Researched on 2026-07-31. Narrow question: what browser architecture can make
one rectangular sticky note visibly fold, develop depth, compact into one
irregular self-contacting paper ball, and then fly into the measured dustbin,
with controlled randomness, accessible fallback behavior, reproducible tests,
and acceptable cost for this small React application?

## Decision

Replace the DOM/WAAPI crumple illusion with a **single, transient WebGL
simulation overlay**:

1. Render a low-resolution triangular sheet with **Three.js directly** (not
   React Three Fiber).
2. Simulate the crumple with a small local **XPBD-style deformable-sheet
   solver** using stretch, shear, bend, thickness/self-contact, damping, and a
   shrinking spherical compression cage.
3. When the sheet reaches a compactness threshold, freeze its deformed
   vertex positions relative to its centre of mass and treat the result as one
   rigid visual body.
4. Fly that body with a small local fixed-step ballistic integrator whose
   initial velocity is solved to reach the measured dustbin opening, while
   integrating angular velocity and drag. Use destination homing only in the
   final few frames to absorb layout/rounding error.
5. Seed all variation from an immutable flight id. Randomness changes crease
   bias, compression-centre offset, angular impulse, and flight arc, but never
   the destination or duration bounds.
6. Dynamically import the renderer/simulation chunk on first use (and optionally
   preload on idle). If WebGL creation fails, archive immediately with status
   feedback; do not fall back to the misleading DOM “crumple.”

This is a deliberately bounded visual-effects subsystem. It must not own note
data, editing state, dragging, archive semantics, or focus. The store transition
remains immediate and authoritative; the canvas is an `aria-hidden`,
pointer-events-none duplicate that disposes all GPU resources after arrival.

The recommendation is **not** to add Matter.js, Rapier, cannon-es, React Three
Fiber, or another spring library. Three.js owns the necessary 3D rendering
problem. A small local solver owns the unusually specific single-sheet
deformation better than a general rigid-body dependency.

## Why the current foundation cannot reach the requested result

CSS transforms and the Web Animations API animate an element's presentation;
they do not create new deformable geometry, conserve sheet distances, resolve
self-contact, or expose a surface whose normals can catch light. The Web
Animations specification explicitly defines a common timing/playback model for
CSS/SVG animation, and notes that browser-run animations can receive user-agent
performance optimizations. That makes WAAPI excellent for the dustbin reaction
or an ordinary card exit, but it does not make a flat DOM rectangle into a
physical sheet. ([Web Animations Level 1](https://www.w3.org/TR/web-animations-1/))

Decorative nested polygons and crease divs fail perceptually because they are
still independently composited flat layers. A credible paper ball needs:

- a connected surface whose vertices move in three dimensions;
- near-inextensibility, so it folds rather than behaving like rubber;
- bending resistance and persistent crease bias, so it reads as paper rather
  than cloth;
- finite thickness/self-contact, so opposite parts do not pass through each
  other;
- changing normals, occlusion, and lighting, so folds have actual depth;
- one continuous centre of mass after compaction, so the same object flies.

Cloth research treats collision/contact/friction as a substantial subsystem,
not a styling detail. Bridson, Fedkiw, and Anderson's owner-authored work
specifically addresses robust cloth collision, contact, friction, and physical
thickness; the Stanford overview also demonstrates that omitting cloth-cloth
collision produces self-intersecting results.
([SIGGRAPH 2002 paper page](https://graphics.stanford.edu/papers/cloth-sig02/),
[Stanford thin-shell overview](https://graphics.stanford.edu/~mdfisher/cloth.html))

## Alternatives

| Foundation | What it does well | Why it is insufficient or excessive here | Decision |
| --- | --- | --- | --- |
| CSS / WAAPI / current Motion mini | Compositor-friendly transforms, opacity, sequencing, cancellation, and a tiny existing API surface | No connected 3D topology, physical constraints, self-contact, thickness, or mesh normals | Keep only for bin bounce/status-adjacent polish; remove from crumpling and flight |
| Spring animation (Motion full spring or react-spring) | Natural-looking scalar/object interpolation and interruption | A spring is a time curve, not a material model; applying springs to DOM fragments preserves the “multiple small notes” failure. Motion's mini API does not support spring animation, so upgrading also grows the dependency surface without solving deformation. ([Motion note](https://motion.dev/troubleshooting/mini-spring), [react-spring reduced-motion API](https://react-spring.dev/docs/utilities/use-reduced-motion)) | Do not add or upgrade for this effect |
| Canvas 2D | Lightweight immediate-mode drawing and easy overlay integration | Can fake shaded polygons, but has no depth buffer, perspective mesh pipeline, or standard normal/material system; implementing projection, triangle sorting, clipping, and lighting locally recreates a fragile 3D renderer | Reject |
| Matter.js / other 2D rigid-body engine | Collision, constraints, and fixed engine stepping for 2D bodies; `Engine.update` accepts an explicit delta | Models bodies/constraints in a plane. A lattice of 2D bodies still cannot form or shade a volumetric paper ball. Matter's own runner favors smooth display over perfect timekeeping, although direct `Engine.update` can be stepped deterministically. ([Matter Engine](https://brm.io/matter-js/docs/classes/Engine.html), [Matter Runner](https://brm.io/matter-js/docs/classes/Runner.html)) | Reject |
| Rapier or cannon-es rigid-body engine | Robust 3D rigid bodies, contacts, and fixed stepping; useful if the ball must collide with a 3D world | Neither supplies thin-sheet crumpling. cannon-es explicitly separates physics from rendering and describes sphere/box/convex/trimesh rigid bodies; adding it only for a short, target-guaranteed flight duplicates a few vector/integration functions. ([cannon-es guide](https://pmndrs.github.io/cannon-es/docs/), [fixed-step World API](https://pmndrs.github.io/cannon-es/docs/classes/World.html), [Rapier JS rigid-body guide](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/)) | Do not add; reconsider only if the product later has a shared 3D physical world |
| Three.js / WebGL | Indexed dynamic geometry, depth, perspective, materials, normals, transparent canvas, renderer diagnostics, disposal | It renders but does not simulate paper. It is the largest new runtime surface and requires a WebGL failure path | Adopt as a lazy feature chunk |
| General deformable/cloth engine | Potentially sophisticated cloth mechanics | Browser packages tend to bring a broad engine/WASM surface, and generic cloth often looks soft unless tuned for near-inextensible, plastically creased paper. Integration/testing cost remains; none of the rigid engines above owns this problem | Do not adopt without a separately benchmarked prototype |
| Small local PBD/XPBD triangular mesh | Stable, controllable real-time deformation; directly models the required one-sheet topology; fixed-size typed arrays and seeded inputs are testable | Self-contact and paper-like creasing are real engineering work; an oversimplified solver will still look like cloth or implode | Adopt, but require a prototype quality gate before replacing the shipped effect |

Three.js `BufferGeometry` is the correct rendering primitive: it stores vertex
positions, indices, normals, UVs, and custom attributes in GPU-facing buffers,
and indexed triangles reuse vertices. Its renderer exposes draw-call and
triangle counts for profiling, and recommends `setAnimationLoop` for its render
loop. ([Three.js `BufferGeometry`](https://threejs.org/docs/pages/BufferGeometry.html),
[Three.js `WebGLRenderer`](https://threejs.org/docs/pages/WebGLRenderer.html))

React Three Fiber is unnecessary for one short-lived imperative scene. Its
owners describe it as a full React renderer for Three.js that must be paired
with the compatible React major. This feature does not benefit from a second
reconciler or a declarative scene graph; direct Three.js keeps lifecycle and
bundle ownership explicit.
([React Three Fiber repository](https://github.com/pmndrs/react-three-fiber))

## Simulation architecture

### Phase A: capture and hand-off

- On archive activation, synchronously measure the source card and dustbin
  opening with `getBoundingClientRect()`.
- Capture only visual inputs needed for the duplicate: note colour and a
  rasterized/simplified paper-face texture. Do not serialize rendered Markdown
  back into content and do not keep the live editor/card mounted for physics.
- Commit the existing archive action and accessible `"Note archived"` status
  immediately. Restore focus according to the existing control flow.
- Mount one fixed full-viewport transparent canvas over the board. Convert
  measured CSS pixels to an orthographic or perspective camera coordinate
  system that preserves the source rectangle on frame zero.

### Phase B: deformable sheet

Use a regular **triangulated grid in the approximate 17×17 to 25×25 vertex
range**, selected by profiling rather than visual guesswork. Store current
position, previous position, velocity/inverse mass, and rest data in typed
arrays. The core fixed-step loop is:

1. apply damping and small seeded out-of-plane impulses;
2. predict positions;
3. shrink an irregular compression cage toward a target radius;
4. solve constraints for a fixed iteration count;
5. resolve self-contact/thickness;
6. update velocity from corrected positions;
7. update geometry positions and vertex normals;
8. render.

Constraints:

- **stretch/shear:** rest-length constraints on triangle edges and selected
  diagonals; high stiffness makes paper nearly inextensible;
- **bend:** dihedral-angle constraints across adjacent triangles;
- **crease/plasticity:** after bend stress crosses a threshold, move a limited
  amount of the rest angle toward the deformed angle. Seeded spatial thresholds
  create different ridge networks while remaining reproducible;
- **compression cage:** a shrinking, slightly off-centre sphere/ellipsoid
  supplies the missing “hands crushing inward” force. Boundary vertices receive
  a stronger initial inward bias so corners visibly fold first;
- **self-contact:** broad-phase spatial hash at a cell size near paper
  thickness, followed by non-neighbour vertex-triangle (or a carefully
  validated vertex-vertex approximation) separation and friction. Topological
  neighbours are excluded.

PBD directly corrects positions and is widely used where stability,
controllability, and visual plausibility matter. XPBD adds compliance and a
Lagrange-multiplier update so stiffness is much less dependent on timestep and
solver iteration count. That matters for reproducible tuning across 60 Hz and
high-refresh displays.
([PBD survey/course notes](https://matthias-research.github.io/pages/publications/PBDTutorial2017-CourseNotes.pdf),
[XPBD paper](https://matthias-research.github.io/pages/publications/XPBD.pdf),
[author's XPBD page](https://blog.mmacklin.com/2016/09/15/xpbd/))

True paper crumpling is harder than ordinary cloth. Research specifically on
folding/crumpling sheets uses plastic deformation and adaptive refinement to
align mesh edges with folds and creases. A tiny browser effect should not claim
scientific fidelity, but it should preserve those essential visual mechanisms:
stiff stretching, bend/plastic crease behavior, and self-contact.
([Narain et al., *Folding and Crumpling Adaptive Sheets*](https://graphics.berkeley.edu/papers/Narain-FCA-2013-07/))

### Phase C: rigid flight

Do not continue solving hundreds of deformable constraints during travel. Once
the sheet satisfies both a time floor and compactness target:

- compute its centre of mass;
- preserve every vertex offset from that centre (the irregular ball shape);
- stop deformable solving;
- integrate one position, orientation quaternion, linear velocity, and angular
  velocity at the same fixed timestep.

For a bounded travel time `T`, solve the launch velocity from
`v0 = (destination - start - 0.5 * gravity * T²) / T`. Add a seeded lateral
component and compensate it so the endpoint is unchanged. Use modest drag,
seeded angular velocity, and perspective depth. During the final 10–15%,
critically damp the residual toward the freshly measured bin opening so zoom or
minor layout movement cannot create a near miss. Hide only after the projected
centre enters the opening, then trigger the bin reaction.

This flight is physics-based but intentionally directed. A free rigid-body
simulation cannot guarantee entry into a UI target; an unconstrained random
impulse is the wrong product contract. A full rigid-body engine is justified
only if there are meaningful scene collisions beyond the destination.

## Visual requirements

- Use a two-sided physically lit material with a small roughness variation and
  paper thickness cue; avoid a perfect sphere and avoid smooth plastic
  specularity.
- Recompute or approximate normals after mesh updates. Lighting and
  self-occlusion are what make folds read as depth.
- Keep the original rectangular silhouette for the first frames, with face
  content attached to the connected mesh; corners must turn inward before text
  becomes unreadable.
- Randomness must be bounded. Different runs should vary ridge topology and
  spin, not whether the object crumples, reaches the bin, or exceeds motion
  duration.
- Render only one transient flight at first. Queue rapid archive actions, or
  explicitly establish and benchmark a small concurrency cap before supporting
  multiple WebGL sheets.

## Performance and bundle budget

Simulation work runs on the CPU while mesh rendering runs on the GPU. Keep a
fixed simulation budget and degrade geometry/iterations, not destination
correctness:

- fixed `1/60 s` simulation timestep with a capped number of catch-up steps;
- one dynamic indexed geometry and one material;
- typed arrays reused for the entire flight;
- a uniform-grid self-contact broad phase rather than all-pairs checks;
- device-pixel-ratio cap (for example, at most 2, subject to profiling);
- no shadows or post-processing; use one or two inexpensive lights and
  material shading;
- stop the loop and dispose geometry, material, texture, and renderer at
  arrival/unmount;
- profile renderer triangle/draw-call counters plus CPU step time on low-end
  hardware.

`requestAnimationFrame` may be throttled when a page is hidden; elapsed
wall-clock time therefore must not be fed as one enormous physics step.
([W3C animation timing](https://www.w3.org/TR/animation-timing/)) Use an
accumulator with fixed substeps and a maximum catch-up count. If the tab becomes
hidden, complete/clean up the nonessential effect and retain the already
committed archive state.

Three.js is a material bundle addition compared with the existing Motion mini
path. Do not quote an external “minified size” because actual Vite tree-shaking
and compression depend on imports and version. The implementation spike must
record:

- current initial and lazy chunk sizes from the repository production build;
- new initial bundle delta (target: zero or negligible through dynamic import);
- compressed size of the archive-effect chunk;
- first-use load latency and whether idle preload removes visible delay;
- simulation frame time at the chosen mesh/iteration count.

If the repository's initial-JavaScript budget cannot exclude/accept a lazy
feature chunk, that is an architecture constraint to resolve explicitly, not a
reason to silently ship Three.js in the entry bundle.

A Web Worker is **not phase-one architecture**. At one small mesh, copying
positions every frame or coordinating shared memory adds complexity. First
profile the local solver. Move only the solver to a worker if measured main
thread frame time misses budget; rendering remains on the main thread unless a
separate OffscreenCanvas compatibility decision is made.

## Accessibility and failure behavior

The animation is nonessential feedback. The standardized
`prefers-reduced-motion` feature represents a request to minimize nonessential
motion. In reduced-motion mode, do not mount/load the WebGL effect, do not fly
the note, and do not bounce the bin; archive immediately and retain the status
announcement.
([Media Queries Level 5](https://www.w3.org/TR/mediaqueries-5/#prefers-reduced-motion))

Also skip animation when:

- WebGL context creation fails or the context is lost;
- source/destination measurement is invalid;
- the document becomes hidden;
- the component unmounts or the originating canvas changes.

The canvas must be `aria-hidden` and noninteractive. It cannot delay the store
operation, accessible announcement, keyboard availability, or focus
restoration. Context loss and loading failure are silent visual fallbacks, not
archive failures.

## Determinism and tests

Wall-clock screenshots of an unconstrained random simulation will be flaky.
Build determinism into the API:

- `createCrumpleSimulation({ width, height, seed, fixedDt, quality })`;
- local seeded PRNG; never call `Math.random()` inside simulation/render code;
- integer simulation step counter as the authoritative clock;
- fixed constraint ordering and iteration count;
- pure `step()` separate from Three.js buffer upload/rendering;
- injectable source/destination rectangles and a test-only/manual frame driver;
- no assertion against exact floating-point vertex coordinates across browser
  GPU implementations.

Required proof should include:

1. **Vitest simulation tests:** same seed/input gives the same CPU state;
   different seeds remain within defined bounds; edge lengths remain within a
   stretch tolerance; compactness decreases; all values remain finite; the
   phase transition occurs; rigid-flight endpoint enters the destination
   tolerance.
2. **React behavior tests:** archive/store/status/focus behavior is independent
   of renderer success; cleanup and context failure do not restore or duplicate
   notes; reduced motion never loads/mounts the effect.
3. **Playwright interaction tests:** with a fixed seed and manual/deterministic
   clock, the silhouette starts rectangular, becomes materially smaller in
   both projected axes with measurable out-of-plane shading/depth, crosses a
   meaningful screen distance, reaches the measured bin opening, and is
   removed. Test rapid activation according to the chosen queue policy.
4. **Reviewed visual artifacts:** capture named deterministic stages (flat,
   early corner fold, compact ball, mid-flight, arrival), not arbitrary
   millisecond sleeps. Inspect every intended snapshot before updating goldens.
5. **Performance test:** step a representative mesh for a fixed number of
   iterations and enforce a conservative, environment-appropriate budget; use
   production bundle output to enforce the initial-load contract.

WebGL pixel output can differ slightly by GPU/driver. Visual comparisons need
the repository's managed Chromium environment and stable renderer settings,
but thresholds must not be loosened merely to pass. Geometry/endpoint
assertions should carry the behavioral contract; screenshots verify appearance.

## Implementation boundary and staged acceptance

Suggested module boundary:

```text
archive action
  -> ArchiveEffectController (measurement, queue, accessibility, lifecycle)
      -> lazy ArchiveWebGLView (Three.js scene and resource disposal)
          -> PaperSimulation (pure typed-array XPBD stepper)
          -> RigidFlight (pure fixed-step target-directed integrator)
```

The controller receives a visual snapshot and rectangles and emits only
`arrived`/`cancelled`; it never mutates the board store. `PaperSimulation` and
`RigidFlight` have no React or DOM dependency. Rendering reads their state.

Implement behind a short prototype gate before deleting the existing effect.
The prototype passes only if reviewed deterministic frames show:

- one continuous sheet, not detached fragments;
- visible corner/edge folding;
- genuine depth and changing self-occlusion;
- an irregular compact ball without obvious self-intersection;
- continuous travel whose centre enters the actual dustbin opening;
- acceptable production bundle and frame-time measurements.

If a small XPBD mesh cannot meet the self-contact/appearance gate within the
agreed complexity budget, the fallback decision should be a **small set of
artist-authored, precomputed crumple morph sequences** rendered through the
same Three.js overlay, selected and rotated by seed. That preserves connected
3D geometry, depth, deterministic variation, and exact flight while moving the
expensive physics offline. It is more honest and visually reliable than
returning to DOM fragments. It would be physics-authored rather than
runtime-physics-based, so product acceptance should explicitly approve that
trade-off.

## Final recommendation

Build the renderer/controller seam and a fixed-seed XPBD prototype first. Add
only `three`, dynamically imported. Implement the small solver locally and keep
rigid flight local; do not add a spring, 2D engine, rigid-body engine, or React
Three Fiber. Treat self-contact, bend/plastic crease behavior, deterministic
frame control, reduced-motion bypass, GPU cleanup, and measured arrival as
non-negotiable acceptance criteria. This is the minimum architectural change
that addresses the actual complaint—there must be one deforming three-
dimensional sheet that becomes one paper ball and visibly enters the bin.
