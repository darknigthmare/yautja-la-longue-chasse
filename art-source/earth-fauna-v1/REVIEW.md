# Earth fauna V1 — visual review (2026-12-06)

Reviewed by eye (Read tool) on a contact sheet: the five runtime sheets (1536x192, six 256x192 frames
idle, move-a, move-b, attack, hit, death) under two existing ecology sheets for scale and style
(naraka-delta/iron-croc, naraka-delta/reed-cat), on a mid-tone ground with the frame ground line drawn.
Evidence: production/qa/evidence/earth-fauna-v1-20261206/contact-sheet-v2.png.
Generation chain: OpenAI Images API, model requested `gpt-image-2.6-flare`, 1536x1024, quality high,
transparent background; one master per animal, frames derived by scripts/generate-earth-fauna-v1.mjs.

| Animal | Replaces (alien art) | Master attempts | Verdict | Note |
|---|---|---|---|---|
| black-maned-lion | acheron-sigma--dust-lion (stone golem lion) | 1 | accepted | Old male, dark mane, tufted tail, faces right, correct anatomy. |
| jaguar | naraka-delta--iron-croc (shell crab-turtle) for « Nuit-Ronde », a jaguar in the contract text | 1 | accepted | Stocky, rosettes with inner spots: reads as a jaguar, not a leopard. |
| leopard | naraka-delta--reed-cat (green alien feline) | 1 | accepted | Slender, small rosettes, curled tail tip; distinct from the jaguar. |
| nile-crocodile | naraka-delta--iron-croc | 1 | accepted with reservation | Olive with dark crossbands, narrow snout. Long and low: about 40 px tall in a 192 px frame. |
| saltwater-crocodile | naraka-delta--iron-croc | 1 | accepted with reservation | Dark grey-olive, broad heavy snout, distinct from the Nile crocodile. Same low silhouette. |

Sheet build v1 rejected (not the masters): the hit frame used a sharp `tint` that turned the animals pink,
and the squashed death pose looked like a crouch. v2 uses a brightness flash for hit and a belly-up death for
the crocodiles (manifest `deathPose`).

Known limits: the move frames are one painted pose with bob and tilt, so the legs do not cycle. The existing
V8 sheets have six painted poses. The engine stretches each frame to the fauna box (114x96 at threat 4), so the
crocodiles stay thin on screen. No text, logo, human or franchise design in any master.
