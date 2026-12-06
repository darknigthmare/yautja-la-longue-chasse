# Temple crawler M017 V1 — visual review (2026-12-06)

Subject: the R2-M017 « Rampant des conduits » (app/game/data/templeActorsM017.json), Temple des Trois
Ombres, rooms 7 (Nef) and 8 (Vanne). Replaces the procedural shell blobs, which stay as the fallback
while the sheet loads.

Generation chain: scripts/generate-temple-crawler-m017-v1.mjs, same request chain as
scripts/generate-earth-fauna-v1.mjs (OpenAI Images API, model requested `gpt-image-2.6-flare`,
1536x1024, quality high, transparent background). One master from `generations` (idle), six poses from
`edits` with the master as input (same individual). Prompts and hashes: provenance.json.

Runtime sheet: public/game/sprites/temple/crawler-m017-sheet.webp, 1792x128 lossless WebP, 196 462 bytes,
seven 256x128 frames facing right (idle, move-a, move-b, windup, lunge, hit, death), feet on y 122.
Drawn 120x60 world px (body about 113 px long, 36-44 px tall): below the hips of Saar and Vek (102 px).

Contact sheet: contact-sheet-v1.png — the sheet at 1x on a mid-tone ground with the ground line, then
the seven frames at in-game scale standing on the floor of the earlier blob screenshot, next to Saar and Vek.

## Design

Original creature: a low, broad, segmented scavenger, between a giant woodlouse and a short centipede.
Short flat shovel head shield held low, four ember eye pits in a row, two short mandible hooks, seven
overlapping basalt-black resin plates with tarnished bronze rims, three pairs of short hooked legs, short
tail fan. No elongated or domed head, no finger legs, no whip tail, no inner jaw, no biomechanical detail:
it does not borrow from any film or franchise creature. Palette (basalt black, ash grey, tarnished bronze,
ember eyes) is the Temple's; the painted side view, dark outline and upper-left rim light match the
existing painted actors.

## Verdict per frame (attempt 1 of each, all accepted)

| Frame | Verdict | Note |
|---|---|---|
| idle (master) | accepted | Clear silhouette, transparent background, no halo once trimmed. |
| move-a / move-b | accepted with reservation | Legs differ only slightly between the two strides; reads as a shuffle at game size. |
| windup | accepted | Back arched high, head shield down, eyes brighter: the coiled telegraph reads at a glance. |
| lunge | accepted | Stretched body, mandibles open; the renderer adds a 10 px arc in the air. |
| hit | accepted | Front reared and plates flared; used for `recover` (after a lunge or a wound). |
| death | accepted | On its back, pale underside, legs curled; darkened by the builder. |

Checked on a dark ground as well (basalt tone): the bronze rims and ember eyes keep the body readable.

## Known limits

- Two stride frames only; no dedicated alert pose (`alert` uses idle, the label carries the state).
- No wound flash: the actor carries no hurt timer, and the logic is out of scope.
