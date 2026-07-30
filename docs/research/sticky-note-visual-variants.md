# Sticky-note visual variant research

Date: 2026-07-31

## Scope and method

This is a set of exactly 15 additional Storybook-only visual directions. It
draws only from first-party product documentation, design systems, and
manufacturer material/product guides. The names and treatments below are
original design synthesis, not claims that the cited products use these exact
styles.

Each direction should preserve the existing sticky-note structure and
interaction behavior. Implement it as decorative CSS around the same readable
content and controls.

## 1. Competitor and product-UI directions

### 1. FigJam Workshop

Use an almost-flat square or index-card rectangle, a restrained pastel fill,
very small corner radius, and a quiet author strip along the bottom. Keep the
shadow minimal and let color do the grouping. Figma documents square and
rectangular stickies, a fixed pastel palette, and an optional author name at the
bottom, which makes this a strong collaborative-workshop archetype.

Source: [Figma: Sticky notes in FigJam](https://help.figma.com/hc/en-us/articles/1500004414322-Sticky-notes-in-FigJam);
[Figma: Apply colors in FigJam](https://help.figma.com/hc/en-us/articles/1500004291341-Apply-colors-in-FigJam)

### 2. Miro Shape Note

Make the silhouette the feature: a crisp square body that can visually switch
to a wide rectangle, with a clean high-contrast color and no paper distress.
Use a thin contact shadow and generous centered text. Miro officially supports
changing a sticky's shape and offers 16 curated colors selected for readability
and board consistency.

Source: [Miro: Sticky notes](https://help.miro.com/hc/en-us/articles/360017572054-Sticky-notes)

### 3. Whiteboard Ink Note

Use a soft, plain note surface with a faint freehand ink flourish crossing one
edge (a decorative pseudo-element, not editable ink) and an optional tiled/grid
edge cue. Microsoft Whiteboard explicitly allows ink anchored on top of notes
and groups notes into note grids, so the variant should feel pen-first and
workshop-native.

Source: [Microsoft Support: Add notes and note grids in Whiteboard](https://support.microsoft.com/en-gb/office/add-notes-and-note-grids-in-whiteboard-6e29d215-a3e0-431b-8ad4-6076fb444daf)

### 4. Keep Gallery Card

Treat the note as a tidy content card: medium radius, hairline border, subtle
hover lift, a tiny pin affordance at the top, and a small label pill at the
bottom. Offer a quiet pattern or illustration behind a translucent content
wash. Google Keep's official organization model combines colors, gallery
backgrounds, labels, and pins.

Source: [Google Keep Help: Organize your notes](https://support.google.com/keep/answer/6191044?co=GENIE.Platform%3DDesktop&hl=en)

### 5. Mac Desktop Sticky

Use a narrow title-bar ridge, square lower corners, a soft desktop-window
shadow, and slightly translucent paper. A collapsed-state visual can be hinted
at with a double-rule in the title bar, without changing behavior. Apple's
Stickies supports translucent notes, floating them above windows, resizing,
and collapsing via the title bar.

Source: [Apple Support: Stickies User Guide](https://support.apple.com/guide/stickies/welcome/mac)

## 2. Physical paper, stationery, and material directions

### 6. Canary Paper

Recreate the original office-supply read: warm canary fill, nearly square cut,
subtle uncoated-paper grain, a slightly darker adhesive band along the top, and
one lifted lower corner with a soft directional shadow. Keep the color natural,
not fluorescent. 3M identifies Canary Yellow as the iconic original and
describes the standard note as repositionable paper.

Source: [3M: Post-it Super Sticky Notes, Canary Yellow](https://www.3m.com/3M/en_US/p/d/v101237307/)

### 7. Recycled Fiber

Use a muted oatmeal or desaturated pastel stock with extremely fine fibers,
occasional tiny flecks, a matte edge, and lower contrast than the candy
treatments. Avoid a generic brown kraft-paper cliché: Post-it Greener Notes are
made with 100% recycled paper and are sold in both canary and pastel
collections.

Source: [Post-it: Recycled Notes](https://www.post-it.com/3M/en_US/p/pc/recycled-notes/);
[Post-it: Sustainability](https://www.post-it.com/3M/en_US/post-it/sustainability/)

### 8. Transparent Film

Use a frosted, tinted film with a sharp glossy rim, a bright specular streak,
and a faint suggestion of the board showing through. Put text on a localized
soft-clear patch to protect contrast. Official Post-it Transparent Notes use
clear film with more than 55% recycled plastic and are intended to reveal the
underlying content.

Source: [Post-it: Transparent Notes](https://www.post-it.com/3M/en_US/p/d/v101635521/)

### 9. Ruled Memo

Use a taller 3:4 memo proportion, pale horizontal ruling, a stronger top
margin, and a tiny paper-edge stack at the bottom. The lines should remain
background decoration and align comfortably with the text rhythm. Post-it
officially offers 4-by-6-inch lined notes, including recycled variants.

Source: [Post-it: Recycled Notes product range](https://www.post-it.com/3M/en_US/p/pc/recycled-notes/)

### 10. Accordion Pop-up

Suggest a note freshly pulled from a dispenser: alternate the top and bottom
adhesive orientation visually, bend the free edge upward, and show one or two
offset sheets beneath it. Keep the stack shallow enough that it remains a note,
not a deck of cards. Post-it describes its dispenser notes as
accordion-style and designed to pop up one sheet at a time.

Source: [Post-it: Dispenser Pop-up Notes](https://www.post-it.com/3M/en_US/p/d/v000253856/);
[Post-it: Wave Note Dispenser](https://www.post-it.com/3M/en_US/p/d/v101315283/)

## 3. Fun, whimsical, pop, 3D, and real-object directions

### 11. Candy Gummy

Push the existing candy language toward translucent fruit-gummy material:
rounded inflated edges, a colored clear body, a white rim light, soft inner
shadow, and a darker colored contact shadow. Text needs an opaque or frosted
inner panel. HARIBO's first-party production guide describes colorful pieces
developed as 3D samples and cast in molds, a useful real-object basis for the
formed-gummy silhouette.

Source: [HARIBO: Production with attention to detail](https://www.haribo.com/en-us/about-us/production)

### 12. Watermelon Slice

Use a three-layer edge treatment—green outer edge, pale inner rind, pink
face—with a few restrained seed-like dots outside the text area. Round the
bottom corners more than the top to imply a soft candy slice. HARIBO's
Watermelon product explicitly uses three layers of color and a soft gummy
construction.

Source: [HARIBO: Watermelon](https://www.haribo.com/en-us/products/watermelon)

### 13. Washi-Taped Note

Add a torn, patterned strip spanning the top edge at a slight angle, with the
paper note hanging flatter below it. Use visible paper fibers on the tape ends
and a tiny shadow between tape and note. Scotch describes washi as patterned,
paper-backed, hand-tearable, writable, and initially repositionable.

Source: [Scotch Brand: Decorative Tape](https://www.scotchbrand.com/3M/en_US/scotch-brand/products/all-tape/decorative-tape/);
[Scotch Brand: Washi Tape](https://www.scotchbrand.com/3M/en_US/p/d/b10009137/)

### 14. Thumbtack Corkboard

Place a glossy, dimensional thumbtack at the top center, make the paper sag a
fraction beneath it, and cast two shadows: a tight tack shadow plus a wider
paper shadow. A tiny cork-colored halo or pinhole can sell the contact point
without changing the board background. OOK documents reusable clear and
multicolor plastic push pins for corkboards; cork manufacturer Jelinek explains
that cork facing accepts push pins with firm grasp and self-sealing holes.

Source: [OOK: Push Pin](https://ookhardware.com/products/clear);
[Jelinek Cork Group: Visual aids and stationery products](https://jelinek.com/visual-aids-stationery-products)

### 15. Glitter Tape Pop

Cross one corner with a short glitter-tape tab, use a saturated complementary
note fill, and add a sparse confetti edge rather than coating the reading area.
Give the tape a metallic sparkle gradient and a slightly raised seam. Scotch
describes glitter tape as a vibrant, initially repositionable accent whose
glitter does not shed, supporting a clean, contained sparkle treatment.

Source: [Scotch Brand: Decorative Tape](https://www.scotchbrand.com/3M/en_US/scotch-brand/products/all-tape/decorative-tape/)

## Implementation guardrails

- Keep all 15 treatments Storybook-only.
- Reuse the existing semantic content and controls; decorative additions should
  use pseudo-elements or `aria-hidden` markup.
- Preserve readable contrast, especially on Transparent Film and Candy Gummy.
- Keep patterns, seeds, ink, glitter, pin hardware, and tape outside the primary
  text region.
- Avoid product logos, copied artwork, and exact proprietary UI reproduction;
  these are source-informed directions, not replicas.
- Prefer a comparison story that shows all variants at the same content length
  and note color so material and geometry differences are easy to judge.
