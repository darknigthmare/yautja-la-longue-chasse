import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { build } from "esbuild";

const compiled = await build({
  entryPoints: ["app/game/systems/worldBlueprints.ts"], bundle: true, format: "esm", platform: "node", write: false,
});
const { worldBlueprintFor, fieldEdgeAtPlayer, isHazardActive } = await import(
  "data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64")
);

for (const [mission, kind, image] of [
  ["ice-cryostalker", "whiteout", "v209/climat/givre-peripherique"],
  ["desert-sandmaw", "glass-storm", "v210/climat/silice"],
  ["ocean-leviathan", "rogue-wave", "v210/climat/embruns"],
  ["fungal-hivemind", "spore-cloud", "v210/climat/spores"],
]) {
  test(mission + " lit le danger local, son cycle et l’état du masque", () => {
    const hazard = worldBlueprintFor(mission).hazards.find(h => h.kind === kind && h.cycle);
    assert.ok(hazard, "danger cyclique de la carte jouable");
    const activeAt = hazard.cycle.periodSeconds - hazard.cycle.phaseSeconds + hazard.cycle.activeSeconds / 2;
    const inactiveAt = activeAt + hazard.cycle.periodSeconds / 2;
    assert.equal(isHazardActive(hazard, activeAt), true);
    assert.equal(isHazardActive(hazard, inactiveAt), false);
    const player = { x: hazard.x + 1, y: hazard.y + 1, width: 6, height: 6 };
    assert.equal(fieldEdgeAtPlayer(mission, player, true, [hazard], activeAt), kind);
    assert.equal(fieldEdgeAtPlayer(mission, player, false, [hazard], activeAt), kind === "glass-storm" ? null : kind);
    assert.equal(fieldEdgeAtPlayer(mission, player, true, [hazard], inactiveAt), null);
    assert.equal(fieldEdgeAtPlayer(mission, { ...player, x: hazard.x - 6 }, true, [hazard], activeAt), null);
    assert.equal(fieldEdgeAtPlayer("jungle-vey", player, true, [hazard], activeAt), null);
    const bytes = readFileSync(new URL("../public/game/interface/" + image + ".webp", import.meta.url));
    assert.equal(bytes.subarray(8, 12).toString("ascii"), "WEBP");
  });
}
