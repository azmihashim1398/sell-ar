# SELL-AR · Station 01 — Printed photovoltaic façade
UniKL BMI Sustainable Energy Living Lab | Proof of concept | 25 December 2026

## What is included
- index.html: visitor station, real façade artwork, documented specifications, generation simulator and camera/print links.
- ar.html: genuine MindAR 1.2.5 image tracking with A-Frame 1.5.0; anchored artwork and conceptual 3D module/inverter/building model, animated sunlight/DC/AC particles, reveal cells, pause/resume and technical information.
- assets/facade-target.png: exact cropped signage art from page 6 of the supplied UniKL presentation.
- assets/facade.mind: compiled feature target. Regenerate using compile.html if ever replaced.
- target-print.pdf: A4 landscape print sheet.
- compile.html: optional local browser target compiler. No paid model service.
- vendor/: exact version-pinned libraries and their MIT licences, served locally; no CDN dependencies at runtime.

No Blender model is required for this initial station: 3D is constructed from editable A-Frame primitives. The 18-module cell view is schematic, not a reconstruction of the actual module arrangement. The target image is an illustration of the signage rather than a rectified site photograph. The model is anchored to the target, not to the entire building. No analytics, account, or live energy-data API is used; camera frames are processed on-device by MindAR.

## Easiest free hosting: GitHub Pages
1. Extract the ZIP on your laptop. Open the SELL-AR folder; index.html, ar.html and the assets and vendor folders should be at the same level.
2. Sign in to GitHub and create a NEW public repository, e.g. sell-ar. Only publish UniKL artwork after your institution approves its public use. GitHub Pages supports HTTPS on its free plan for public repositories. Alternatively, request an HTTPS directory on UniKL's own web server.
3. On the repo page select Add file > Upload files. Drag the **contents** of SELL-AR (not the enclosing folder) to the repository. Preserve assets/ and vendor/ directories. Commit to the main branch. If folder upload is difficult, use GitHub Desktop or Git.
4. Go to Settings > Pages > Build and deployment. Choose Deploy from a branch, branch main, folder / (root), then Save. Wait for GitHub to show the published URL, typically https://YOUR-USERNAME.github.io/sell-ar/ (example only).
5. Visit the actual HTTPS URL; share it with your phone. Test /ar.html, target PDF, and simulator before making a QR code.
6. For permanent signage, create a static QR containing the confirmed HTTPS landing-page URL, for example using the free Python qrcode package or an institutional QR generator. Position it **outside** the tracking artwork. This package does not guess an uncreated URL or print a non-functional QR.
GitHub Pages setup: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
MindAR docs: https://hiukim.github.io/mind-ar-js-doc/
A-Frame docs: https://aframe.io/docs/1.5.0/

## Test on laptop first (optional)
From the extracted SELL-AR folder, if Python 3 is installed, run python -m http.server 8000 (Windows: py -m http.server 8000). Visit http://localhost:8000 in Chrome. Localhost is a secure context for camera permission. A phone visiting a plain HTTP laptop LAN IP is NOT normally a secure context; use the HTTPS site for phone testing. Double-clicking files does not reliably support camera or target fetch.

## Smartphone test
1. Print target-print.pdf in colour on matte A4 landscape paper. Use the full artwork; don't stretch or crop. A second screen showing assets/facade-target.png also works (avoid glare).
2. Start with Android Chrome on a recent phone; on iPhone try Safari. Avoid embedded WhatsApp/QR reader browsers; choose Open in Chrome/Safari.
3. Open the landing page, launch camera AR and tap Start camera. Approve permission if prompted. Camera requires HTTPS. Aim rear camera at the artwork, from ~30–60 cm for a printed A4 sheet; adjust distance for full framing and sharp focus.
4. Wait for Target found · AR active. The printed artwork and animated energy-flow system appear anchored to it. Try moving slowly around the target. Tap Reveal solar cells; tap Pause flow/Resume flow; open Technical info. Point away and back to confirm loss and reacquisition.
5. Open the non-camera simulator: 800 W/m² irradiance at 80% system factor should show 2.88 kW; zero irradiance should show 0.00 kW; 1,000 W/m² and 100% factor should show 4.50 kW. These are illustrative values, not measurements.
6. Test eventual real façade recognition separately from a safe visitor area, under different daylight, distances and viewing angles. Glare, perspective, occlusion and shadows can make the rendered signage target unsuitable. If recognition is poor, use the small matte print as the permanent marker or compile a well-lit, front-on site photograph using compile.html. Replace the PNG and recompile; keep print and digital target identical, and amend any model geometry aspect ratio if needed.

## Troubleshooting
- Permission denied: open browser site settings, allow Camera, reload. Check HTTPS and close other camera apps.
- No overlay: keep the complete artwork visible, move slowly, avoid glare, improve lighting and use the supplied print. Do not use the entire PDF page as the target; only the cropped signage artwork is compiled.
- Blank page: check browser WebGL support and that vendor/ and assets/ were uploaded intact; reload. If AR is unsupported, the main page remains functional.
- Missing/corrupt .mind file: launch compile.html in desktop Chrome via localhost or HTTPS; compile and download, then replace assets/facade.mind. No paid service is needed.
- Verify the host serves a real .mind file rather than its 404 HTML page.
- Some older smartphones may struggle with image tracking or WebGL. Test on your own target devices before a public rollout.

## Source and engineering data
1. UniKL. net zero energy building.pdf, pp. 4–6: 181 kWp total BIPV (495 modules); 4.5 kWp printed façade, 18 Mono-Si PERC modules, 45 m²; 9 × 5 m signage, Artlite Active by AGC; façade and building render on p. 6.
2. The 1st NET ZERO+ BUILDING_LATEST III.pdf (1).pdf, pp. 1–2: printed PV 4.5 kWp and installation details; 106 MWh/year consumption and 220 MWh/year production as reported design/annual figures, completion Dec 2024. These figures apply to the whole building, not the printed PV façade.
3. Simulator: estimated instantaneous AC power = 4.5 kWp × plane-of-array irradiance/1,000 W/m² × illustrative system factor. This is an educational simplified estimate, not PVsyst or live generation. Actual production depends on orientation, shading, printing, temperature, electrical losses and inverter behaviour.

To connect real performance later, obtain façade-level inverter/MPPT generation data, permissions, and a safe read-only API. Do not substitute whole-building PV for façade data.

## Verification performed
On 25 December 2026, the bundled target was compiled using the MindAR browser compiler. A desktop Chromium test with a simulated camera feed of the actual target PNG recognised the target and generated the AR overlay, including at a mobile-sized viewport. Reveal cells, pause/resume flow and the technical-information dialog passed. The simulator passed 0.00, 2.88 and 4.50 kW checks. No actual phone or on-site façade was tested; those remain essential. The proof-of-concept is not a published website yet.
