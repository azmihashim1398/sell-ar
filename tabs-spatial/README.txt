SELL-AR SPATIAL TABS X-RAY — BETA 0.2
UniKL BMI · Sustainable Energy Living Lab
1 January 2027

DEPLOYMENT
Extract the ZIP. Upload ONLY the complete tabs-spatial/ directory to the root
of your existing sell-ar GitHub Pages repository, alongside spatial-lab/
and sell-indoor-tabs-v2/. Commit and wait for GitHub Pages to publish.
Expected URL after deployment:
https://azmihashim1398.github.io/sell-ar/tabs-spatial/
Replace only the previous tabs-spatial/ folder. Keep all other stations and the
homepage unchanged. No external CDN, npm or build step.
Local preview: python -m http.server 8000 in the parent folder.
Then visit http://localhost:8000/tabs-spatial/ on the computer.
For actual phone AR use HTTPS (GitHub Pages), Chrome and AR services.

HOW TO REGISTER (3 FLOOR MARKS)
This is a separate beta. We use a rigid room-coordinate registration with
three marked points, not image-marker recognition or automatic recognition
of concealed pipes.
1. Confirm actual room orientation. In the existing model, looking south,
   left is east and right is west; manifold is on the west side near entrance.
   The near wall is the entrance-side model edge. The illustrated plan is
   south-up, with the entrance at the bottom, east left and west right.
2. Measure room width and depth. Existing design model uses 6.8 x 9.0 m.
   If actual dimensions do not match, send the measured dimensions before
   attempting to interpret accuracy of the overlay.
3. With removable tape, mark:
   A: 1 m from near wall, 1 m from left/east wall.
   B: 1 m from near wall, 1 m from right/west wall.
   C: 1 m from far wall, 1 m from left/east wall.
   A--B should measure 4.80 m and A--C should measure 7.00 m.
   Keep marks on the same finished floor plane, clear of obstacles.
4. Measure finished floor to slab underside. Default is 3.595 m, from the
   previous design room model, not a confirmed as-built clearance. Set the
   height on the page. Pipe centre = underside + 75 mm (design section).
5. Start spatial AR. Aim at each floor marker such that the green reticle
   is centred on the physical mark. Press Capture A, then B, then C.
   You can move to each point while keeping the same AR session active.
6. C is an independent check: no arbitrary model scaling. Registration
   first checks A--B error <= 0.30 m, C residual <= 0.40 m, and vertical
   spread of three hits <= 0.18 m. Then it finds a least-squares rigid
   horizontal fit using A, B and C (no scale/reflection), with maximum
   individual fitted residual <= 0.30 m. The C check remains an independent
   A/B-based check, while RMS describes fit consistency only. These limits
   are deliberately approximate; a pass is not proof of engineering accuracy.
7. Look up. The three 14-run circuits are rendered overhead using the
   room transformation. Switch circuits, or disable moving arrows.
   Blue/teal to amber shows illustrative 14C supply / 19C return gradient;
   arrows follow the design flow path, not measured flow velocity.
   Pipe opacity defaults to 70%; adjust between 25% and 100%.
   Flow arrows are about half the previous linear size.
   Tap Minimise controls to expand the unobstructed viewing area; Show
   controls restores all controls and allows recalibration.
   Fine alignment permits room-relative E/W, N/S and vertical shifts
   of +/- 50 cm in 5 cm steps and rotation +/- 5 degrees in 0.25 degree
   steps about the ceiling centre. Use only for small visual adjustments,
   while stationary; actual calibration residuals are not changed.
   Reset corrections restores the measured reference fit. Recalibration
   resets corrections; the JSON records the last registration and adjustments.
8. Walk carefully, stop and inspect from multiple locations. If alignment
   is lost or significant drift occurs, use Recalibrate. Native anchors used
   only if all three are available; otherwise session-local coordinates.
9. Exit AR and download the JSON record (raw check, three-point RMS,
   individual residuals and manual correction). Include observed alignment,
   real dimensions, actual height, and direction of any offset.

ON-SITE CRITERIA
[ ] AR and overlay controls open on the Redmi phone.
[ ] A, B, C are individually captured and registration check passes.
[ ] Pipes appear overhead, not on floor or on opposite wall.
[ ] Manifold-side routes appear near west entrance side.
[ ] Relative orientation remains stable when moving 1–2 m sideways.
[ ] Look from entrance, middle, opposite end; test relative apparent drift.
[ ] Hide/show circuit and animated direction controls work.
[ ] Opacity slider works; flow arrows are smaller.
[ ] Minimise / Show controls restores viewing area and controls.
[ ] Fine corrections shift the ceiling along room axes; reset restores fit.
[ ] Recalibration resets corrections; exit works; JSON exports fit and adjustments.
[ ] Non-AR devices have a 3D fallback (WebGL2) or actual ceiling photo.

SOURCE AND LIMITATIONS
Reused prior Indoor TABS X-ray V2 room geometry, 3 serpentine routes,
rounded bends, nominal temperatures, site photos and design section.
Prior source design basis: Uponor V07, KD 02/08 / 06/08, ACMV/11.
This beta is TABS only; it does not incorporate revised radiant panel
drawing or claim to reproduce installed individual circuit locations.
Room layout and loop positions are approximate; pipe rendering thickness
is exaggerated for visibility. The 3D preview uses the same metre-based
geometry. Not survey-grade, no actual pipe scanning, no live BAS data,
no persistent anchors, no drilling/maintenance/construction use.
Use safe clear space, keep awareness of surroundings; stop walking to
inspect the phone. The real slab is intentionally not used to occlude
virtual pipes, so the effect is an illustrative X-ray, not literal vision.

VALIDATION
Tested: JavaScript syntax, file references, registration maths (translations,
rotations, reversed C, wrong baseline, unequal elevation and duplicate marks),
mock graphics calls (finite buffers, all/single circuits, arrows, markers,
opacity depth/colour passes); noisy-point least-squares reduction and
centre-pivot fine alignment with rotated room coordinates.
Run: node tests/registration.mjs && node tests/render.mjs
Real-phone rendering and physical registration still require on-site testing.
The browser in the build environment is not available for real WebXR tests.
