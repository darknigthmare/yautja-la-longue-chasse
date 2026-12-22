import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = build({
  stdin: { contents: `export * from "./app/game/systems/huntPlanetCodeV1.ts"; export { MISSIONS } from "./app/game/data.ts";
export { initialHydraVitals, strikeHydraHead } from "./app/game/systems/hydraHeads.ts";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, loader: { ".json": "json" }, logLevel: "silent",
}).then((r) => import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64")));
const clean = { scanComplete: false, heard: 0, hazardTouched: false, energyWeaponUsed: false, headLeftWounded: false, bossStruckFromRange: false };
const EXPANSIONS = ["swamp-hydra", "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian"];

test("chaque planète des chasses 4 à 8 a sa propre épreuve, distincte des autres", async () => {
  const m = await bundle;
  const codes = EXPANSIONS.map((id) => m.huntPlanetCodeV1(id));
  assert.ok(codes.every((code) => code && code.bonus > 0 && code.label && code.description && code.broken));
  assert.equal(new Set(codes.map((code) => code.condition)).size, EXPANSIONS.length);
  for (const mission of m.MISSIONS) if (!EXPANSIONS.includes(mission.id)) assert.equal(m.huntPlanetCodeV1(mission.id), null);
});

test("une chasse sans faute tient l'épreuve ; seule la faute de la planète la rompt", async () => {
  const m = await bundle;
  const faults = { "swamp-hydra": { headLeftWounded: true }, "desert-sandmaw": { heard: 0.6 }, "ocean-leviathan": { hazardTouched: true },
    "fungal-hivemind": { energyWeaponUsed: true }, "ruins-ancient-guardian": { bossStruckFromRange: true } };
  for (const id of EXPANSIONS) {
    assert.equal(m.huntPlanetCodeBrokenV1(id, clean), false, id);
    for (const [owner, fault] of Object.entries(faults)) assert.equal(m.huntPlanetCodeBrokenV1(id, { ...clean, ...fault }), id === owner, `${id} / ${owner}`);
  }
  assert.equal(m.huntPlanetCodeBrokenV1("desert-sandmaw", { ...clean, heard: 0.9, scanComplete: true }), false, "the crossing ends with the readings");
  assert.equal(m.huntPlanetCodeBrokenV1("jungle-vey", { ...clean, energyWeaponUsed: true }), false);
});

test("l'Hydre : finir une tête avant la suivante, changer de tête en route est la faute", async () => {
  const m = await bundle, health = 900;
  let heads = m.initialHydraVitals(health);
  assert.equal(m.hydraHeadLeftWoundedV1(heads, "bile", health), false);
  heads = m.strikeHydraHead(heads, 120);
  assert.equal(m.hydraHeadLeftWoundedV1(heads, "morsure", health), false);
  assert.equal(m.hydraHeadLeftWoundedV1(heads, "bile", health), true);
  heads = m.strikeHydraHead(heads, 400);
  assert.equal(heads.morsure, 0);
  assert.equal(m.hydraHeadLeftWoundedV1(heads, "bile", health), false);
});

test("au journal : un bonus tenu, une faute sans perte ni infraction", async () => {
  const m = await bundle;
  assert.deepEqual(m.huntPlanetCodeEventV1("fungal-hivemind", true),
    { id: "planet-code:fungal-hivemind", label: "Épreuve tenue : Sans arme à énergie", value: 30, kind: "objective" });
  const lost = m.huntPlanetCodeEventV1("fungal-hivemind", false);
  assert.equal(lost.value, 0);
  assert.equal(lost.kind, "objective");
  assert.equal(m.huntPlanetCodeEventV1("jungle-vey", true), null);
});

test("la chasse observe, inscrit la faute, puis règle l'épreuve ; les niveaux hébergés l'ignorent", () => {
  const canvas = readFileSync(root + "app/game/HuntCanvas.tsx", "utf8");
  assert.match(canvas, /stepHuntPlanetCodeV1\(state, mission\);\n  state\.playerUsedRangedWeapon = false;/);
  assert.match(canvas, /const code = state\.customLevel \? null : huntPlanetCodeV1\(mission\.id\);/);
  assert.match(canvas, /const planetTrial = state\.customLevel \? null : huntPlanetCodeEventV1\(mission\.id, true\);/);
  assert.match(readFileSync(root + "app/game/GameClient.tsx", "utf8"), /data-planet-code-v1=/);
});
