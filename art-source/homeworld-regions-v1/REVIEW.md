# Homeworld region backdrops V1 — visual review (2026-12-06)

Reviewed by eye (Read tool) on the exported 1408x768 PNG tiled twice (wrap seam in the middle), on a
200 px close-up of each wrap seam, and behind the real cold-crown hunt level (fixture + HuntCanvas,
1440x900 @2, camera at the level start) for all ten final images. Criteria: no text, nothing copied from films or franchises,
low contrast in the gameplay band (image 41%-87% height, screen y 296-624), matches the region.
Generation chain: OpenAI Images API, model requested `gpt-image-2.6-flare`, 1536x1024, quality high.

| Region | Attempts | Verdict | Note |
|---|---|---|---|
| cold-crown | 2 | accepted | Blue dusk snow peaks, small viaduct ruin at left; band is misty snowfield. Attempt 1 rejected: flat dark block with a hard edge at 78%. |
| pillar-jungle | 1 | accepted | Stone pillars with bronze-and-wood structures and rope walkways above misty canopy; canopy band is textured but mid-value. |
| luminous-marshes | 2 | accepted | Glowing teal roots, stilt causeway, calm reflective water. Attempt 1 rejected: almost no luminescence, reed clumps in the band. |
| storm-chain | 1 | accepted | Slate storm ridges, small bridges, a bronze-ribbed structure on a far peak; ridges in the band are dark and misted. Slight cross-fade ghosting at the wrap. |
| leviathan-coast | 1 | accepted with reservation | Sea cliffs and huge rib-shaped rock arches; arch bases and cliffs reach screen y ~300-380 (top of the band); sea below is calm. |
| thermal-caves | 2 | accepted | Cavern vault, carved gallery, even warm steam haze. Attempt 1 rejected: bright glow pockets, waterfalls and structures behind the play area. |
| first-city-ruins | 2 | accepted | Far skyline of broken terraces, leaning carved stelae and cables in dust haze; even band. Attempt 1 rejected: large monolith and a dominant stepped tower in the band (also a film-pyramid risk). |
| forbidden-reserve | 1 | accepted | Violet night, long containment wall with slender beacon towers, misty jungle below; no creature. |
| ash-marches | 1 | accepted | Ash sky, orange horizon glow, mesas, raised causeway with small amber beacons; very calm band. |
| glass-desert | 1 | accepted | Amber haze, dim sun, half-buried carved arches, glassy dune plates; arches stay above ~40%. |

No image shows letters, numbers, logos or characters. Glyph-like carvings (ruins, storm-chain, desert
arches) are abstract dots/chevrons. The cross-fade seam is invisible at the reviewed scale, but on
images with structures near the edges (storm-chain, first-city-ruins attempt 1) a faint double image
is visible in the 128 px blend zone.

Export note: the composites in production/qa/evidence/homeworld-region-backdrops-v1-20261206/ were
captured with a first 256-colour palette export of the same sources; the final files are truecolour
PNG re-exported from the same sources (0.86-1.17 MB). The truecolour files have not been re-composited.
