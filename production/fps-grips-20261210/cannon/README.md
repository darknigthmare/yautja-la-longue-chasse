# Cannon source study — no new POV artwork

Base: `304340431fb143bdad4a5c0a8c1d98c317162744`. Existing images remain unchanged. **No new cannon POV artwork was produced**: the image-generation request was refused, and no replacement provider or generic different-model source was used.

The previous finished captures were inspected. Legacy's illuminated front face and full mast fill much of the left side, Jungle still reads as a lateral illustration, and City portrait shows only a peripheral end. A mathematically aligned tube line cannot reconstruct missing rear/dorsal faces. The class `rear_not_unique_or_foreshortened` in the previous 42-source audit describes an unmeasured rear-axis point, not a newly available rear-view image. No same-model alternative suitable as a genuine POV source was found.

## Current helper: rigid native-source presentation

[`fpsCannonRigidSourceV1.ts`](../../../app/game/fps/fpsCannonRigidSourceV1.ts) provides a uniform affine study of three inspected original sources: `legacy-caster`, `jungle-plasmacaster-barrel`, `city-plasma-caster`. It returns `null` for uninspected identities, non-shoulder mounts and invalid dimensions. No source path, equipment, target or gameplay permission is invented.

The helper exposes the exact native crop, contour, image-space mapping and a visible segment on the existing calibrated image axis. Legacy selects its front housing, Jungle its existing front tube, City its existing body image. The source's supporting mast is excluded at draw time; PNG/WebP bytes are not edited. The source identity and proportions are retained. Uniform scale and perpendicular image axes prevent the former paper-thin depth homography. A fixed peripheral source entry and the host's actual firing centre determine its apparent axis.

A reflection is explicit when the native barrel points in the opposite horizontal direction. It keeps the source's original top upright instead of turning that source upside down. Reflection does not establish the correctness of asymmetrical surfaces from the player's eye. The helper is labelled `rigid-native-source-study`, `povArtId: null`, and `requiresNewPovArt: true`.

**This does not turn a painted front aperture into a rear/dorsal view.** It must not be represented as a true POV sprite, new canonical geometry or franchise 1:1. In-engine readability remains subject to the renderer owner's integration and browser review. The required new POV sources remain missing.

Direct checks: `node --test tests/fps-cannon-rigid-source-v1.test.mjs` passed three tests. They cover 36 source/format/aim combinations, source identity and immutability, uniform scale/orthogonal image axes, the common firing centre, upright source orientation, opaque source material on the visible image-axis segment, bounded footprint, and explicit null for uninspected inputs. Targeted ESLint passed for the helper and tests. No global build or TypeScript run was launched by this agent.

## Historical compact-plane attempts — rejected

The earlier `fpsCannonFramingV1` approach was **rejected artistically** by actual `cannon-framing-preflight-01` captures: the mathematically aligned mouth became an unreadable edge-on fragment in portrait. Its [source](rejected-framing-source.ts.txt) and [tests](rejected-framing-test.mjs.txt) are archived as text evidence outside runtime and active tests. It is not an accepted correction. No raster threshold was reduced to declare that image valid.

The historical study script records an in-memory renderer patch, never a live renderer mutation. Its snapshots include source hashes and the patch. Sampling projects opaque source pixels into 4×4 pixel cells; these are approximate geometric measurements, not played frames or final raster output.

- `framing-study.json`: first candidate rejected; Legacy can disappear in portrait.
- `framing-study-02.json`: second candidate rejected; City has almost no interior visibility in some portrait cases.
- `framing-study-03.json`: first geometrically accepted candidate. All measured mouths are onscreen and at least 18.7 physical pixels from the left edge in its 18 tested combinations; image-axis miss is below 1e-12 pixels. Subsequent real raster review still rejected its readability.

For the central 1280×720 geometric study, footprint bounds changed as follows. This table remains historical, not a final raster measurement:

| Source | Previous bounds | Compact candidate bounds |
| --- | --- | --- |
| Legacy | 416×636 px, y84 | 176×108 px, y372 |
| Jungle | 312×256 px, y360 | 156×104 px, y408 |
| City | 296×212 px, y0 | 140×48 px, y416 |

Later alpha checks briefly increased Legacy/City presentation lengths to .22/.30 without changing peripheral receiver ports. That did not make the compact-plane approach an acceptable POV. Its two direct framing tests and source logs describe that numerical experiment only.
