import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  gauntletRigColorsV139,
  gauntletRigSpriteV139,
  isGauntletRigSpriteV139,
} from "../app/game/systems/gauntletRigSpritesV139.ts";
import { loadGauntletRigPartV141 } from "../app/game/systems/gauntletMissionVisualV141.ts";

const MODEL = "jungle-hunter";
const LEGACY = "/game/assets/v3/hunter/equipment/registered/gauntlet-base.webp";
const localSvg = (src) => decodeURIComponent(src.slice(src.indexOf(",") + 1, src.lastIndexOf("#")));
const source = (part) => readFile(new URL("../public" + gauntletRigSpriteV139(MODEL, part), import.meta.url), "utf8");

test("V139 recolours physical shells, lid, trim, and light without repainting unselected parts", async () => {
  const [base, lid] = await Promise.all([source("base"), source("lid")]);
  const primary = gauntletRigColorsV139({ piecesV146: { gauntlet: { primary: "#c040a0" } } });
  assert.equal(gauntletRigSpriteV139(MODEL, "lid", primary), gauntletRigSpriteV139(MODEL, "lid"));
  assert.equal(localSvg(gauntletRigSpriteV139(MODEL, "base", primary)),
    base.replaceAll("#28383c", "#c040a0").replaceAll("#11191e", "#561d48"));
  const light = gauntletRigColorsV139({ lightsV146: { display: "#6f3" } });
  assert.equal(localSvg(gauntletRigSpriteV139(MODEL, "base", light)), base.replaceAll("#ed4552", "#66ff33"));
  assert.equal(localSvg(gauntletRigSpriteV139(MODEL, "lid", light)), lid.replaceAll("#ed4552", "#66ff33"));

  const all = gauntletRigColorsV139({
    piecesV146: { gauntlet: { primary: "#c040a0", secondary: "#369cf0", accent: "#d2a620", light: "#23effc" } },
    lightsV146: { display: "#6f3" },
  });
  const paintedLid = gauntletRigSpriteV139(MODEL, "lid", all);
  assert.ok(isGauntletRigSpriteV139(paintedLid));
  assert.equal(localSvg(paintedLid), lid.replaceAll("#28383c", "#369cf0").replaceAll("#11191e", "#18466c")
    .replaceAll("#8fa099", "#d2a620").replaceAll("#ed4552", "#23effc"));
  assert.equal(isGauntletRigSpriteV139(LEGACY), false);
});

test("gauntlet colours accept existing normalized save values and preserve reserved variants and finish defaults", async () => {
  assert.equal(gauntletRigColorsV139({ piecesV146: { gauntlet: { light: '" onload="x' } } }), undefined);
  const finish = gauntletRigColorsV139({ piecesV146: { gauntlet: { finish: "bone", primary: "#abc" } } });
  assert.equal(finish.primary, "#aabbcc");
  assert.equal(finish.secondary, "#6b5a45");
  assert.equal(finish.accent, "#f3ecd8");
  const feral = localSvg(gauntletRigSpriteV139("feral", "base", finish));
  assert.match(feral, /character:feral theme:feral part:base/);
  assert.match(feral, /stroke="#d7c39d"/, "Feral engraving keeps its authored non-light pigment");
  assert.equal(gauntletRigSpriteV139("unavailable", "lid"), gauntletRigSpriteV139(MODEL, "lid"));
});

test("mission loading falls through to the factory model and then to the V3 fallback if needed", async () => {
  const livery = gauntletRigColorsV139({ lightsV146: { display: "#00ff00" } });
  const factory = gauntletRigSpriteV139(MODEL, "base");
  const custom = gauntletRigSpriteV139(MODEL, "base", livery);
  const requested = [];
  const result = await loadGauntletRigPartV141(MODEL, "base", async (url) => {
    requested.push(url);
    if (url === custom) throw new Error("Unavailable custom image");
    return url === LEGACY ? "legacy image" : null;
  }, LEGACY, livery);
  assert.equal(result, "legacy image");
  assert.deepEqual(requested, [custom, factory, LEGACY]);
});
