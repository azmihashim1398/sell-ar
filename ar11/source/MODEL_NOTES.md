# SELL-AR | Building Model Version 2
Private review package — UniKL BMI Sustainable Energy Living Lab

## Use and scope
Open `SELL-AR_Building_V2.blend` in Blender 4.3 or newer. All major components are organised into named collections and individual editable objects; the design facade texture is packed into the file. To inspect the interior, toggle collections 05 (PV canopy), 06 (steel trusses) and 02 (external walls/glazing) in the Outliner. Two camera objects provide review angles. The packaged GLB is a compact static mesh representation with merged geometry by material and feature. Its origin is centred near the building footprint and glTF uses Y-up metres. The existing Station 03 animation, hotspots and AR transforms are not included or modified; remapping must be carried out and tested separately before replacing any deployed asset.

The coordinate reference in Blender is construction grid A/1 at X=0, Y=0; Z=0 means FFL 77.20 m. X follows grids A–H; negative Y follows numbered grids 1–4C. This is not a surveyed geographic orientation.

## Drawing-derived quantities
Source: supplied UniKL architectural tender drawing set (August 2020), not an issued as-built survey. Drawing indices below are the printed KD references; supplied filenames sometimes differ.

| Item | Model basis / value | Source |
|---|---|---|
| Grid A to H | 46.800 m; bays 5.3, 7.2, 6.8, 7, 7, 7, 6.5 m | KD02/KD03/KD05 (`2. KD 01-08.pdf`, `3. KD 02-08.pdf`, `5. KD 05-08.pdf`) |
| Grid 1 to 4C | 20.400 m | KD02/KD03/KD05 |
| Road / lower lobby reference | 75.30 m (relative −1.90 m; lobby floor approximated) | Section X-X KD06; Y-Y KD08 |
| Ground floor | 77.20 m (0 m) | KD06 and KD08 (`6. KD 06-08.pdf`, `7. KD 07-08.pdf`) |
| First floor | 81.20 m (+4.00 m) | KD06/KD08 |
| Second floor / open activity terrace | 85.00 m (+7.80 m) | KD03, KD06/KD08 |
| Chiller plant level | 88.00 m (+10.80 m) | KD04 (`4. KD 03-08.pdf`), KD06/KD08 |
| High roof | 92.80 m (+15.60 m) | KD06, KD08 |
| Canopy fall | 8 degrees | KD08, section Y-Y |
| Main canopy footprint | Approx. 54.25 m overall X by 25.55 m overall Y; irregular outline digitised from KD05 | KD05 1:100 plan; outer trace approximate; not surveyed |
| Printed PV wall area 1 | 9 m × 5 m = 45 m² drawn area, not a measured area or installed capacity | KD11 (`8. KD 08-08.pdf`), right elevation |
| Glazing, external shelves, stair towers | Layout informed by plans, elevations and wall section; spacing and member sizes schematic | KD02, KD03, KD06, KD08, KD10/11, WS01 (`9. WS 01-02.pdf`) |

## Interpretation and known limitations
- The roof has the stepped perimeter, angled end, translucent zone, two louvre blocks and 8° pitch derived from the drawings; the module grid and translucent material are representational, not a confirmed panel schedule. The roof elevation is a single simplified slope; gutter offsets, local levels and exact joints are not resolved.
- The standalone ground-floor plan is missing from the received set; ground envelope, grade, entrance level, steps, openings and internal layout are simplified from sections/elevations rather than reconstructed as exact architectural geometry. The display base does not reproduce the site topography or landscaping.
- The first and second floor layouts/voids were simplified from KD02/KD03. Individual door openings and detailed rooms, fabrication details, drainage, rail connections, MEP routes, pipework and reinforcement are not modelled. Plant equipment volumes are illustrative, not verified installed units. No TABS pipe model is included here (Station 02 remains separate).
- Photo and drone video references substantiate the overall massing, overhanging roof and open upper terrace. Glazing colour, facade finish and panel layout still need site verification, particularly the amber/blue-green design tower colours. Printed PV texture is the supplied design artwork, not a location-verified as-built image. UniKL approval is required before public publication of design artwork.
- Dimensions come from design drawings; this model is NOT an as-built BIM, survey, construction or structural analysis model. Neither energy performance nor installed system capacities were measured or inferred from model geometry. Use only for educational and visual review.

## Next step after review
Compare both rendered views against the completed building. Confirm actual sign, tower glazing and roof details on site. If approved, use V2 GLB in a separate Station 03 test branch, adjust AR scale/rotation and hotspot positions, add animation/energy flows and test on Android and iOS before publishing. Keep the current working site live until the replacement has passed testing.

## Validation completed
Blender 4.3.2 reopened the saved native file successfully: 1,619 mesh objects in 10 populated collections; the sole facade image is packed. The exported glTF 2.0 binary (2,130,432 bytes) was reimported into Blender successfully: 29 meshes/19,422 triangular faces. Both review views were rendered from the native model and visually inspected. No smartphone/AR integration testing has been performed for V2, since the existing website is intentionally untouched.
