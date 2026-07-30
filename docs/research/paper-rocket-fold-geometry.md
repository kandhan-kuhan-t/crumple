# Classic paper-dart geometry for the restore animation

## Question

What geometry makes a folded note read immediately as a classic paper airplane
(`paper rocket` in the product language), and how can that geometry be expressed
as a practical deforming WebGL mesh?

## Recommendation

Use a **classic basic dart**, not an abstract four-triangle rocket. Its
recognition depends on five features being visible together:

1. a sharp, centered nose;
2. bilateral triangular wings with a wide trailing edge;
3. a narrow doubled body/keel on the centerline;
4. a visible center seam and two swept wing-root creases;
5. stacked triangular paper layers around the nose.

The current animation should therefore end as a shallow 3D airplane, viewed from
slightly above and to one side. A flat top-down delta can read as an arrow or
kite; the raised center body and small wing dihedral are what make the same
outline read as folded paper.

## Source-backed fold sequence

Fold'N Fly's owner-authored Basic Dart uses one sheet and five operations:
lengthwise center crease and reopen; bring both top corners to that center;
bring the two new sloping top edges to the center; close the whole model along
the center; then fold both wings down to the body's bottom edge
([interactive instructions](https://www.foldnfly.com/1d.html),
[printable crease plan](https://www.foldnfly.com/images/shop/print_sample.pdf)).
The printable plan labels the initial center, corner, body-closing, and wing
folds as valleys (`1V`, `2V`, `3V`, `6V`, `7V`, `8V`) and the second pair of
nose folds as mountains (`4M`, `5M`). Fold direction here is relative to the
printed face, so the implementation should preserve the sequence and relative
opposition rather than assume that every label maps to a fixed world-space
rotation sign.

NASA publishes a separate official dart pattern and describes it as a “Dart
Airplane,” corroborating the long pointed form as the conventional dart
silhouette
([NASA Glenn dart pattern](https://www.grc.nasa.gov/WWW/k-12/Summer_Training/Elementary97/dart.html)).
NASA's geometry activity depicts the finished plane as two symmetric wings and
asks students to decompose each wing into two triangles
([Shape Your Flight, page 5](https://www.nasa.gov/wp-content/uploads/2019/07/shapeyourflight_one-pager_508_0.pdf)).
That is a useful rendering constraint: each visible wing should have enough
surface area and topology to read as a pair of connected triangular regions,
not as one narrow spike.

The Exploratorium's staff-authored folding guide independently describes the
classic dart as a longstanding simple paper plane, begins with a lengthwise
crease “valley side up,” folds both top corners to the center, closes the model
in half, and folds the wings down
([Exploratorium Magazine](https://annex.exploratorium.edu/exploring/paper/airplanes.html)).
It also stresses symmetry. Symmetry is therefore part of the recognizable
construction, not optional polish.

## Final silhouette and layer layout

The following is an implementation interpretation of those source diagrams,
not a claim that the cited sources prescribe a particular mesh:

```text
                         nose
                          ▲
                         /|\
                  ______/ | \______
                 /      \ | /      \
                / left   \|/ right  \
               /  wing   /|\  wing  \
              /_________/ | \________\
                         \|/
                       tail / keel
```

- **Plan view:** a needle nose, swept leading edges, and a broad, nearly straight
  trailing edge. The center body occupies roughly 12–20% of the final span.
- **Front view:** wings form a very shallow `V` or inverted `V` (about 6–12
  degrees total dihedral is enough visually), while the doubled center fold
  forms a deeper vertical ridge/keel.
- **Layer order near the nose:** original corner flaps lie inside the second
  pair of narrow triangular folds; closing on the centerline doubles that
  packet; the wing folds turn the large outer layers away from the body. Show
  this with tiny depth offsets so the nose has two or three readable paper
  edges rather than z-fighting surfaces.
- **Crease hierarchy:** the center crease is strongest and runs nose-to-tail.
  The two wing-root creases are next strongest and sweep outward toward the
  tail. The paired diagonal nose creases can be subtler, but should remain
  visible long enough to communicate that the note actually folded.
- **No rocket features:** do not add fins, exhaust, flame, a cylindrical body,
  or a separate cone. The motion may be rocket-like, but the object should
  remain unmistakably one folded rectangular sheet.

## Practical mesh mapping

### 1. Keep sheet-space coordinates canonical

Represent every vertex first in normalized note coordinates:

```text
u = 0..1  left to right
v = 0..1  nose edge to tail edge
```

Keep the original note texture in those UVs throughout deformation. This makes
the title and writing visibly fold with the paper. Give the back face a plain,
slightly lighter version of the note color; using the same fully legible text on
both sides breaks the single-sheet illusion.

### 2. Use hinged panels, not one shared triangle fan

Split the sheet along semantic creases and duplicate vertices at hinges where
panels must overlap:

```text
                 N (0.5, 0)
                /|\
          L1---/ | \---R1       first corner / nose panels
            \ /  |  \ /
          L2-----C-----R2       second-fold layered panels
           |\    |    /|
           | \   |   / |        large left and right wing panels
           |  \  |  /  |
          BL---LT|RT---BR       trailing edge + narrow center body
```

Suggested logical groups:

- left and right **inner nose flaps**;
- left and right **outer nose/body flaps**;
- left and right **main wings**, each triangulated into at least two faces;
- left and right **center-body halves**;
- optional narrow back-face strips at exposed layered edges.

A single indexed surface with fully shared vertices cannot form convincing
paper layers: coincident faces z-fight, and a hinge shared by more than two
panels forces unrelated faces to bend together. Duplicate hinge vertices per
panel, drive matching copies from the same hinge transform, and offset stacked
layers by about 0.3–0.8 CSS pixels in model-space equivalent.

### 3. Animate four readable folding beats

For a short restore transition, preserve causality while pairing symmetric
folds:

1. **Pre-crease:** bend briefly along the vertical center, then reopen to about
   10–15 degrees instead of perfectly flat. This advertises real paper.
2. **Make the point:** rotate both top-corner panels inward, followed by the
   second left/right nose panels. This should create the sharp nose before the
   object leaves the note's location.
3. **Close the body:** rotate the two halves around the centerline until the
   doubled keel is visible.
4. **Open the wings:** fold the main wing panels away from the closed body, then
   relax them to a shallow dihedral and launch.

Use eased angular constraints or damped hinge springs. Do not linearly morph
every vertex directly to its final coordinate at the same time; that reads as
melting or shrinking, not folding. Each panel should remain planar and rigid
during its hinge rotation, with only slight spring overshoot at the end.

### 4. Separate folding physics from flight physics

During folding, hold the sheet center nearly fixed and solve panel motion around
crease axes. Transfer to the existing projectile/flight simulation only after
the dart silhouette is substantially complete. At launch:

- orient the sharp nose along the velocity tangent;
- add small pitch and bank changes, not continuous axial spinning;
- retain a slight upward arc before converging on the navigation target;
- scale down late in the path, after the airplane has been recognizable for
  several frames.

An airplane tumbling broadside or shrinking during the fold will conceal the
geometry even if the mesh itself is correct.

## Recognition checks for implementation and tests

At the end of the fold phase, a deterministic geometry test can assert:

- one nose vertex is centered and farther forward than every other vertex;
- left/right wingtip positions mirror around the centerline within tolerance;
- wingspan is materially wider than the center body;
- each wing has a non-zero triangular plan-view area;
- the center ridge has greater depth variation than either individual wing;
- paired crease endpoints remain coincident even though render vertices are
  duplicated;
- UVs still map to the same source-sheet positions.

For human visual review, capture a frame just after wing deployment. It should
still read as a paper airplane when rendered as an untextured silhouette, and
the textured render should visibly show a center seam, swept wing creases, and
layered nose edges.

## Bottom line

The most important correction is not extra surface detail; it is topology.
Build two broad hinged wings around a narrow doubled center body, retain the
stacked triangular nose layers, and let those rigid panels fold in sequence.
That structure produces the classic dart silhouette supported by the source
diagrams and gives the flight animation a recognizable paper object to launch.
