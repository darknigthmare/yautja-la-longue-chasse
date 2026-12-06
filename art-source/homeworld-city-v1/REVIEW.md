# Homeworld city art V1 — review (2026-12-06)

Generator: `scripts/generate-homeworld-city-v1.mjs` (manifest `manifest.json`, provenance
`provenance.json`, model `gpt-image-2.6-flare`, transparent background). Masters live in
`sources/`; delivered WebP cutouts in `public/game/homeworld/city-v1/` (1.3 MB total).
Integration: `app/game/systems/homeworldCityArtV1.ts`. Review is by the technical-artist
agent from contact sheets and in-game screenshots; it is **not** a human art-director
validation.

## Cutouts

| id | delivered | bytes | verdict | use |
| --- | --- | --- | --- | --- |
| council-hall | 1400x684 | 258 430 | accepted | replaces `council-hall-left` on `rite-sanctum` (Conseil) |
| residence-vault | 900x753 | 178 810 | accepted (amber windows read slightly as eyes; minor) | façade variant |
| residence-forge | 895x900 | 152 312 | accepted | façade variant, always used in forges / convoy-works |
| residence-tiered | 900x756 | 174 046 | accepted | façade variant |
| residence-tower | 438x900 | 99 442 | accepted | façade variant (width factor 0.64 so it does not tower over the street) |
| edge-curb | 1000x219 | 52 182 | accepted | parapet on south lips of the paving |
| stair-flight | 800x597 | 112 820 | accepted, **not placed** | no measured edge has a real climb; off by `terraceStairs:false` |
| edge-bridge | 1000x325 | 85 990 | accepted, **not placed** | no walkable crossing over a gap exists to mark |
| lava-skiff | 1000x501 | 113 530 | accepted | repaints the skiff; deck/pivot/ferryman logic unchanged |
| cntlip-service | 640x636 | 87 940 | accepted | jug, horn cups and tray on the C'ntlip meal tables |

No rejects (scratchpad reject folder empty). All designs are original prompts (no film or
franchise design, no text). Style match: dark basalt, bronze ribs, amber slits, red banners
with abstract glyphs — consistent with `v81/council-hall-left` and `v81/royal-pyramid-front`.
The palace (`royal-pyramid-front`) is unchanged: its stepped-pyramid silhouette is kept.

Door feet (anchor, delivered pixels) were read off the cutouts and checked on an overlay:
council 870,600 · vault 405,700 · forge 448,850 · tiered 441,705 · tower 206,860.

## Integration contract

- Swaps are render-time only. Each building keeps its original `art` record for collision,
  doors, support hull, opacity rows and navigation. The new image is scaled to the old
  foundation width (houses) or 0.78 x old alpha width (Council: the old painting's left wing
  recedes, the new hall faces the plaza) and placed so its door foot lands on the original
  threshold; house bases sit on the old foundation line.
- 23 plain v64 houses (house-a/b/c) are swapped, cycling through the four variants.
- Edge dressing: 23 curb segments generated from the paving polygons (south lips only),
  clear of doors (230), connectors (260), regional gates (600), points (150), street
  furniture (95), landscape modules (280) and the spaceport. Visual only, never an obstacle.
  A first pass also put terrace façades and stairs on north lips; one façade covered the
  thermal-caves statue and one stair led into a void, so those were removed.

## Before / after (production/qa/evidence/homeworld-city-art-v1-20261206/)

All 22 shots reached their declared checkpoint (logged actor level/position matches; logs
`before/before-log-{1,2,3}.json`, `after/after-log-{a,b,c,d,2}.json`). 1440x900 viewport,
DPR 2, JPEG q85.

| spot | change seen | verdict |
| --- | --- | --- |
| market | house 03 becomes the tiered façade (fades over the player as before); curbs on the south lip | better; curbs clear of the rack, barrels, HUD and people |
| forges | no swapped house in frame; unchanged | neutral |
| port | houses 01/02 become vault + tower instead of two grey shells | clearly better variety; both sit on their ground line |
| ramparts | house 22 becomes the vault façade, same place and ground line behind the bastion | better |
| council-stair | unchanged native stair connector | neutral |
| council (+1) | new Council hall faces the plaza, banners, braziers, dais; house 17 becomes tiered | better readability; slightly less spiky than the old cutout |
| palace (+2) | palace unchanged by decision | neutral (shot from before the dressing change; no +2 dressing exists) |
| undercity (-1B) | unchanged in frame | neutral |
| workshops (-1C) | a forge façade appears at the right edge | small gain |
| skiff-dock | new low basalt-and-bronze skiff with the ferryman on its deck | better fit with the city style; smaller on screen than the old barge |
| memory | house 15 becomes the forge workshop, a tiered façade nearby | better variety |

No dressing covers a door, the HUD or a character in these frames.

## Left open

- Human art-director sign-off; `validated` status is not claimed.
- Hard edges remain where edges are diagonal or short: curbs only follow near-horizontal
  south lips. Diagonal lava-cliff cuts (ramparts, skiff dock) are unchanged.
- Stair and bridge cutouts are delivered but unused until a real crossing or climb exists.
- The skiff painting is fitted to the old deck pivot; the deck polygon used for boarding
  checks is still the V77 measurement.
- C'ntlip service set is in interiors (pit-gate, throne-audience); no screenshot was taken.
- The city ambience has not been listened to in a browser.
