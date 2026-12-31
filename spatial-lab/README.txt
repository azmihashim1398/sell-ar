SELL-AR SPATIAL TRACKING LAB | BETA 0.1
31 December 2026 · UniKL BMI · Sustainable Energy Living Lab

INSTALL (GitHub Pages)
1. Unzip SELL-AR_Spatial_Tracking_Lab_Beta.zip.
2. Upload ONLY the entire spatial-lab folder to the root of the existing sell-ar repository (same level as home-v32, ar11, etc.).
3. Commit/push as usual and wait for GitHub Pages to finish publishing.
4. On Android Chrome open:
   https://azmihashim1398.github.io/sell-ar/spatial-lab/
   This is the expected URL after you deploy, not a link verified live.
5. No existing files need to be replaced. No build, npm, account service or external CDN required.
   To remove the experiment, delete only spatial-lab/. The home link points to ../.

LOCAL PREVIEW
From the parent directory of spatial-lab run: python -m http.server 8000
Open http://localhost:8000/spatial-lab/ on the computer. Do NOT double-click index.html.
On a phone, WebXR requires a secure HTTPS origin (GitHub Pages recommended); local LAN HTTP is not sufficient.

WHAT IS IN THIS BUILD?
- Same building-v5.glb exported in AR11 Dynamic Building V1.2 (byte-for-byte copy).
- Independent lightweight WebGL2 renderer, 37 meshes / 19,858 triangles.
- 6DoF camera position/orientation supplied by native WebXR immersive-ar.
- Viewer-space hit tests against horizontal surfaces, green placement reticle.
- Optional native WebXR anchors; if unavailable or denied, position in the session-local reference space (not persistent).
- 35 cm, 65 cm, or 1 m display footprint measured along its longest horizontal extent.
- Touch rotation/pinch zoom, mouse drag/wheel, reset, static image fallback if WebGL is unavailable.
- Performance mode caps preview resolution and lowers XR framebuffer scale; the device/runtime may limit this.
- Field record JSON stores last session duration, approximate filtered motion, tracking interruptions, anchor mode and manual observations. No data sent to a server.
- Optional DOM overlay; if unsupported, tap screen to place, and use device/browser AR exit. Reposition requires restarting in that case.
- No real-building georegistration, depth occlusion, persistent/shared anchors, live measurements or equipment control.

ON-SITE TEST (Redmi Note 10 Pro first)
Before: update Chrome and Google Play Services for AR; use a well-lit textured horizontal surface, clear walking area, and camera permission.
A. Open page in Chrome. Check 3D preview, drag, pinch, reset and model appearance.
B. Start spatial AR. Confirm camera view, green target, tap to place (or Place building), and model rests on surface.
C. Walk 0.5–1 m sideways in a safe area; observe parallax. Approach and retreat; the model should change apparent size while remaining in place.
D. Walk a short arc around the model and return to your initial viewpoint. Compare with a physical reference (e.g. table edge) and note estimated drift.
E. Check the model's anchor label: native XR anchor or local world pose. Cover camera briefly while stationary, uncover and observe recovery. Reposition if needed.
F. Try 35 cm, 65 cm and 1 m sizes in separate sessions. Test performance mode off/on with identical placement area.
G. Exit AR. Verify viewer returns. Select stability rating, add observations and download JSON.
H. Try unsupported device: 3D viewer should remain usable; AR button disabled.
Use caution: never walk backwards with eyes on the phone. Stop if distracted or unsafe.

VALIDATION STATUS
- Source GLB/header, view ranges, triangle count, vertex/index views checked.
- JavaScript syntax and mock graphics renderer calls checked.
- Actual browser rendering / mobile gestures and WebXR camera, hit test, anchor API, tracking stability not verified in this environment; actual device test required.
- The simplified renderer retains model geometry and basic colour/texture; it does not reproduce full glTF PBR lighting.
- Browser compatibility checks do not guarantee hit-test or anchor support. True spatial alignment accuracy varies by device/environment.

References for implementation:
https://developer.mozilla.org/en-US/docs/Web/API/XRSession/requestHitTestSource
https://developer.mozilla.org/en-US/docs/Web/API/XRHitTestResult/createAnchor
