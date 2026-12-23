import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = build({
  stdin: { contents: `
export * from "./app/game/systems/wornTrophyHuntV1.ts";
export { applyTrophyUsageV147 } from "./app/game/systems/trophyUsagesV147.ts";
export { DEFAULT_AI_CONFIG, createAiBrain, stepAiBrain } from "./app/game/systems/huntSystems.ts";
export { normalizeSave, defaultSave } from "./app/game/save.ts";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, loader: { ".json": "json" }, logLevel: "silent",
}).then((r) => import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64")));

const NOW = "2026-12-22T10:00:00.000Z";
const TROPHIES = [
  { id: "queen", definitionId: "xeno-queen-skull", targetName: "Reine Xénomorphe", targetKind: "beast", partId: "skull" },
  { id: "plate", definitionId: "def-plate", targetName: "Sergent", targetKind: "human", partId: "insignia" },
];
function wearing(m, ...ids) {
  const base = m.defaultSave("2026-12-22T00:00:00.000Z");
  let save = m.normalizeSave({ ...base, trophies: TROPHIES.map((t) => ({ ...t, condition: "intact", quality: "elite",
    missionId: Object.keys(base.missionProgress)[0], difficultyId: base.settings.difficultyId, score: 60, claimedAt: NOW,
    workshop: { completedActions: ["clean", "prepare"], bestScore: 10, lastCompletedAt: NOW } })) });
  for (const id of ids) save = m.applyTrophyUsageV147(save, { kind: "wear", trophyId: id }, NOW);
  return m.wornTrophyHuntV1(save);
}
const seen = (over = {}) => ({ species: "other", boss: false, visualContact: 0.8, targetDistance: 400, alliesInRange: 0, healthRatio: 1, ...over });
const observation = (over = {}) => ({ deltaSeconds: 0.1, elapsedSeconds: 1, self: { x: 400, y: 0 }, target: { x: 0, y: 0 }, healthRatio: 1,
  visualContact: 0.8, thermalContact: 0, heardNoise: null, scentStrength: 0, scentDirection: 0, trackStrength: 0, trackPosition: null,
  underRangedThreat: false, alliesInRange: [], alliesEngaged: 0, nearbyCovers: [], ...over });
function step(m, worn, witness, brain, look = {}) {
  const decision = m.wornTrophyDecisionV1(worn, witness, m.DEFAULT_AI_CONFIG[brain.role], brain);
  return { ...decision, step: m.stepAiBrain(decision.brain, observation(look), decision.config) };
}

test("rien de porté : la chasse garde ses réglages d'origine", async () => {
  const m = await bundle;
  assert.equal(wearing(m), null);
});

test("un Xénomorphe isolé qui voit le crâne de reine recule, puis reprend sa recherche", async () => {
  const m = await bundle, worn = wearing(m, "queen");
  const beast = m.createAiBrain("drone", "beast");
  const scared = step(m, worn, seen({ species: "xenomorph" }), beast);
  assert.equal(scared.reaction, "flee");
  assert.equal(scared.step.brain.mode, "flee");
  assert.equal(scared.step.intent.action, "retreat");
  assert.equal(scared.step.intent.moveX, 1, "away from the hunter");
  const lost = { ...scared.step.brain, lostContactSeconds: 3 };
  const calm = step(m, worn, seen({ species: "xenomorph", visualContact: 0 }), lost, { visualContact: 0 });
  assert.equal(calm.step.brain.mode, "search");
});

test("en groupe, acculé, sans voir le crâne ou chef : le Xénomorphe se bat", async () => {
  const m = await bundle, worn = wearing(m, "queen"), beast = m.createAiBrain("drone", "beast");
  for (const over of [{ alliesInRange: 1 }, { targetDistance: 120 }, { visualContact: 0.1 }, { boss: true }]) {
    const result = m.wornTrophyDecisionV1(worn, seen({ species: "xenomorph", ...over }), m.DEFAULT_AI_CONFIG.beast, beast);
    assert.equal(result.reaction, null, JSON.stringify(over));
    assert.deepEqual(result.config, m.DEFAULT_AI_CONFIG.beast);
  }
  const human = step(m, wearing(m, "plate"), seen({ species: "xenomorph" }), beast);
  assert.notEqual(human.step.brain.mode, "flee", "the insignia means nothing to a xenomorph");
});

test("des insignes humains : le soldat tient, cherche plus longtemps et approche", async () => {
  const m = await bundle, worn = wearing(m, "plate"), base = m.DEFAULT_AI_CONFIG.human;
  const soldier = m.createAiBrain("s", "human");
  const hurt = { healthRatio: base.fleeHealthRatio * 0.6 };
  assert.equal(m.stepAiBrain(soldier, observation(hurt), base).brain.mode, "flee");
  const provoked = step(m, worn, seen({ species: "soldier", ...hurt }), soldier, hurt);
  assert.equal(provoked.reaction, "provoked");
  assert.notEqual(provoked.step.brain.mode, "flee");
  assert.ok(provoked.config.searchSeconds > base.searchSeconds && provoked.config.preferredRange < base.preferredRange);
});

test("les autres proies rompent plus tôt, dans une limite, seulement si elles voient le trophée", async () => {
  const m = await bundle, worn = { moralePressure: 40, isolatedXenomorphsFlee: false, soldiersAggressive: false };
  const base = m.DEFAULT_AI_CONFIG.beast, brain = m.createAiBrain("b", "beast");
  const close = m.wornTrophyDecisionV1(worn, seen(), base, brain).config.fleeHealthRatio;
  assert.ok(close > base.fleeHealthRatio);
  assert.equal(close, base.fleeHealthRatio * (1 + m.WORN_TROPHY_HUNT_TUNING_V1.fleeCeiling));
  assert.equal(m.wornTrophyDecisionV1(worn, seen({ visualContact: 0 }), base, brain).config, base);
});
