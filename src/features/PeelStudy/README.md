# Медленное открытие

An isolated homepage study at `/drafts/peel-atelier-9c42/`, with English at
`?lang=en`. It is absent from navigation and the sitemap and carries
`noindex, nofollow, noarchive`. This controls discovery, not authentication.
There are no accounts, analytics, saved results or network mutations.

## Raw interior and rigid shell

The three-dimensional model includes raw translucent albumen, an intact yolk,
two twisted chalazae, the shell membranes and a thin mineral rim. The cut
opening and the shell use the same analytic boundary, including the poles.
This is an anatomical cutaway, not a simulation of liquid flowing out of an egg.

The anatomical reference is [Mississippi State University Extension,
Contents of chicken egg](https://extension.msstate.edu/agriculture/livestock/poultry/contents-chicken-egg).
The two chalazae support the yolk. They are modeled separately above and below
it and have their own selectable explanation in both languages.

The focal motion is the slow removal of brittle shell from its flexible
supporting membrane. There are 88 irregular shell fragments. Each fragment
has thickness and a single rigid rotation and translation, preserving every
internal distance. Only the membrane bends. The released portion continues
along the bend's tangent without longitudinal compression. After the opening
is exposed, the removed shell travels below the viewport. Progress is a pure
function, so the movement can stop and reverse without accumulating errors.

Normals rotate with their fragments. A broad studio light, restrained material
roughness and a translucent wet albumen surface define the highlights. Shaders and
geometry are prepared while the static poster remains visible, before controls
become available. Rendering stops when settled, hidden or offscreen.

## Build and controls

After `npm ci`, run `node scripts/build-peel-study.mjs` from the project root.
The script bundles the scene with Three.js and writes the module beside
the static HTML and CSS. The original homepage and MonumentalEgg are independent.

The edge accepts a downward pointer drag. Horizontal dragging elsewhere on the
canvas preserves vertical scrolling on touch devices. The range, keyboard,
pause, reset and reduced-motion controls provide equivalent access.

`shell-poster.png` and `section-poster.png` are square renders of this same
scene, exported by `scripts/verify-peel-study.mjs` in capture mode. Without
JavaScript or WebGL, the current raw cutaway remains visible.

## Verification

`node --test tests/peel-study-geometry.test.mjs` checks continuity at the crease,
rigidity and lighting-normal orientation, matching cut boundaries, both
chalazae, reversible poses and finite geometry at the poles.

Browser verification uses `scripts/verify-peel-study.mjs`. Supply Playwright
through `PLAYWRIGHT_MODULE`, the browser through `CHROMIUM_EXECUTABLE`, the
origin through `PEEL_ORIGIN` and an external evidence directory through
`PEEL_EVIDENCE`. `PEEL_CAPTURE_ONLY=1` exports posters and a ten-frame motion
sheet. `PEEL_ONLY=mobile` limits the viewport loop while retaining fallback
checks. All external origins and non-GET requests are blocked.

The matrix covers 1440×1000, 390×844, 320×568, 768×1024 and 844×390. It exercises
mouse and emulated touch gestures, scrolling, keyboard controls, pause, reset,
idle rendering, rotation, language and layer selection, reduced motion,
context loss and disabled JavaScript. Check touch interaction on physical
phones and test Safari separately.
