import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";

const bundle = await build({
  stdin: { contents: `
    export {defaultSave,parseSaveImport} from "./save";
    export {MISSION_BY_ID} from "./data";
    export {ENEMY_V7_DEFINITIONS,enemyV7ForId} from "./enemyRosterV7";
    export {ECOLOGY_V8_ENEMIES,ecologyV8EnemyForId} from "./ecologyV8";
    export {enemyTrophyGameplayForEnemyId} from "./enemyTrophyGameplayV18";
    export * from "./systems/anatomyHarvestV112";
    export * from "./systems/harvestInventoryV112";
    export * from "./systems/ritesOfHuntV77";
    export {huntRiteMenuSnapshotV77,riteRuntimeContextV77} from "./systems/huntRitesRuntimeV77";
    export {default as ConservationPanel} from "./ConservationPanelV112";
  `, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), loader: "tsx" },
  bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime"], logLevel: "silent",
});
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url), TextEncoder, TextDecoder });
const api = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const missionId = "jungle-vey", runId = missionId + ":0", corpseId = "skull-prey";
const excludedHumanoids = [
  "nivalis-k--xenobiologist-field", "naraka-delta--delta-surveyor", "naraka-delta--field-medic-naraka",
  "mycora-v--infected-colonist", "acheron-sigma--corporate-archaeologist",
];
const newSave = (reinforced = false) => {
  const save = api.defaultSave("2026-12-08T00:00:00.000Z");
  save.profile.clanMarks = 100;
  save.inventory.fieldToolIds = ["flaying-tool"];
  save.inventory.harvestV112.toolCondition = 60;
  if (reinforced) save.inventory.harvestV112.reinforcedTool = true;
  return save;
};
const ledger = save => api.harvestInventoryForV112(save.inventory);
const importSave = save => {
  const parsed = api.parseSaveImport(JSON.stringify(save));
  assert.ok(parsed.save, parsed.error);
  return parsed.save;
};
function fixture(speciesId = "owlf-commando", reinforced = false) {
  let state = api.createRitesOfHuntV77(runId, missionId);
  const player = { x: 100, y: 540, width: 40, height: 60, health: 100, grounded: true, climbing: false };
  const actors = [{ id: corpseId, archetype: speciesId, kind: "human", x: 110, y: 540, width: 40, height: 60,
    health: 0, maxHealth: 100, alive: false, active: true, boss: false, riteDefeatedAt: 0, riteIntegrityLossV112: 24 }];
  const options = { flayingToolOwned: true, reinforcedTool: reinforced, toolCondition: 60,
    toolWorkMultiplier: api.flayingToolWorkMultiplierV112(60),
    acceptSpecimen: item => api.tryCarrySpecimenV112(state.specimensV112, item, "hunter").ok };
  const context = () => api.riteRuntimeContextV77(state, player, actors, id => id, false, options);
  const initial = context(), registered = api.registerRitePreyV77(state, initial.prey[0], initial);
  assert.equal(registered.accepted, true, registered.message);
  state = registered.state;
  const menu = () => api.huntRiteMenuSnapshotV77(state, context().actor, corpseId, true, options);
  const start = action => {
    const result = api.startHuntRiteV77(state, corpseId, action, context());
    assert.equal(result.accepted, true, result.message);
    state = result.state;
  };
  const finish = () => {
    for (let tick = 0; tick < 160 && state.operation; tick++) state = api.stepHuntRiteV77(state, .05, context()).state;
    assert.equal(state.operation, null);
  };
  return { get state() { return state; }, options, menu, start, finish, act(action) { start(action); finish(); },
    receipts: () => state.completedEventIds.filter(id => id.startsWith("flay:") || id.startsWith("harvest-")).map(id => runId + ":" + id) };
}
const deliver = (save, items, uses, success = true) => api.deliverHarvestV112(save, items, uses, success, missionId, 0);
const renderPanel = save => renderToStaticMarkup(createElement(api.ConservationPanel, {
  inventory: save.inventory, clanMarks: save.profile.clanMarks, onAction: () => ({ ok: true, message: "" }),
}));

test("the 34 explicit human skull sources are real combatant catalog entries; support and infected personnel remain excluded", () => {
  const admitted = new Set(api.HUMAN_SKULL_PREY_IDS_V270);
  assert.equal(admitted.size, 34);
  const legacy = ["rifle-soldier", "scout", "heavy"];
  for (const id of legacy) {
    const wave = api.MISSION_BY_ID[missionId].enemyWaves.find(wave => wave.archetype === id);
    assert.ok(wave?.damage > 0 && wave.count > 0, id);
    assert.ok(admitted.has(id));
  }
  const v7 = api.ENEMY_V7_DEFINITIONS.filter(enemy => enemy.category === "humanoid" && enemy.runtimeKind === "human");
  assert.equal(v7.length, 5);
  for (const enemy of v7) assert.ok(admitted.has(enemy.id), enemy.id);
  const v8 = api.ECOLOGY_V8_ENEMIES.filter(enemy => enemy.category === "humanoid");
  assert.equal(v8.length, 31);
  assert.equal(v8.filter(enemy => admitted.has(enemy.id)).length, 26);
  assert.deepEqual(plain(v8.filter(enemy => !admitted.has(enemy.id)).map(enemy => enemy.id).sort()), [...excludedHumanoids].sort());
  for (const id of admitted) {
    assert.ok(legacy.includes(id) || v7.some(enemy => enemy.id === id) || v8.some(enemy => enemy.id === id), id);
    assert.deepEqual(plain(api.anatomyPartsV112(id).map(part => part.action)), ["harvest-skull"]);
  }
  for (const id of [...excludedHumanoids, "weyland-synth", "ancient-guardian", "nivalis-k--rime-automaton", "unknown-human"]) {
    assert.equal(api.anatomyPartV112(id, "harvest-skull"), null, id);
  }
});

test("extraction keeps the exact V18 equipment identity separate from the new physical skull specimen", () => {
  const identities = [
    ["colonial-marine", "enemy-trophy-plaque-d-unite"],
    ["owlf-commando", "enemy-trophy-viseur-anti-camouflage"],
    ["corporate-heavy", "enemy-trophy-noyau-de-servomoteur"],
    ["nivalis-k--ice-salvager", "enemy-trophy-balise-de-recuperation"],
  ];
  for (const [id, definitionId] of identities) {
    const trophy = api.enemyTrophyGameplayForEnemyId(id), before = plain(trophy), f = fixture(id);
    assert.equal(trophy.definitionId, definitionId);
    assert.equal(trophy.objectKind, "equipment");
    assert.equal(trophy.partId, "insignia");
    f.act("harvest-skull");
    assert.equal(f.state.specimensV112[0].partId, "skull");
    assert.equal(f.state.specimensV112[0].label, "Crâne et colonne");
    assert.deepEqual(plain(api.enemyTrophyGameplayForEnemyId(id)), before);
  }
});

test("a newly admitted human skull follows real extraction, exact receipt, save, four conservation stages and permanent reserve once", () => {
  const f = fixture("nivalis-k--ice-salvager");
  f.act("analyze");
  const preview = f.menu().parts[0];
  assert.equal(preview.quality, 87);
  f.act("harvest-skull");
  assert.deepEqual(plain(f.receipts()), [runId + ":harvest-skull:" + corpseId]);
  const after = f.menu();
  assert.equal(after.stock.remaining, 0);
  assert.equal(after.parts[0].harvested, true);
  assert.equal(after.parts[0].available, false);
  assert.equal(after.parts[0].reason, "Déjà prélevé.");
  let save = newSave();
  const item = f.state.specimensV112[0], returned = deliver(save, [item], f.receipts());
  assert.equal(returned.ok, true, returned.reason);
  assert.equal(returned.returnedRiteHonor, 3);
  save.inventory = returned.inventory;
  save = importSave(save);
  assert.equal(ledger(save).specimens[0].quality, preview.quality);
  assert.equal(ledger(save).toolCondition, 55);
  assert.match(renderPanel(save), /Crâne et colonne/);
  assert.match(renderPanel(save), /Récupérateur de Nivalis · qualité 87\/100/);
  assert.match(renderPanel(save), /2\.4 kg · 3\.0 volumes/);
  for (const step of api.CONSERVATION_STEPS_V112) {
    const started = api.startConservationV112(save, item.id);
    assert.equal(started.ok, true, started.message);
    save = started.save;
    for (let unit = 0; unit < step.units; unit++) {
      const worked = api.workConservationV112(save, item.id + ":" + step.to);
      assert.equal(worked.ok, true, worked.message);
      save = importSave(worked.save);
    }
    assert.equal(ledger(save).specimens[0].stage, step.to);
    assert.equal(ledger(save).specimens[0].quality, preview.quality);
    assert.match(renderPanel(save), new RegExp(api.SPECIMEN_STAGE_LABELS_V112[step.to]));
  }
  assert.equal(save.profile.clanMarks, 86);
  assert.match(renderPanel(save), /Ranger en réserve · Crâne et colonne/);
  const archived = api.archiveMountedSpecimenV112(save, item.id);
  assert.equal(archived.ok, true, archived.message);
  save = importSave(archived.save);
  assert.deepEqual(plain(ledger(save).specimens), []);
  assert.deepEqual(plain(ledger(save).jobs), []);
  assert.deepEqual(plain(ledger(save).archive), [{ speciesId: "nivalis-k--ice-salvager", partId: "skull", label: "Crâne et colonne", count: 1, qualityTotal: 87 }]);
  assert.match(renderPanel(save), /1 × Crâne et colonne · Récupérateur de Nivalis · qualité moyenne 87\/100/);
  assert.equal(api.archiveMountedSpecimenV112(save, item.id).ok, false);
  const repeated = deliver(save, [item], f.receipts());
  assert.equal(repeated.ok, true);
  assert.equal(repeated.inventory, save.inventory);
  assert.equal(repeated.returnedRiteHonor, undefined);
});

test("new skull inventory and archive reject invented anatomy on actual save import while retaining historical generic materials", () => {
  const f = fixture(); f.act("harvest-skull");
  const original = plain(f.state.specimensV112[0]);
  for (const patch of [
    { speciesId: "weyland-synth" }, { speciesId: "unknown-human" }, { speciesId: excludedHumanoids[0] },
    { label: "Noyau synthétique" }, { massKg: 1 }, { volumeUnits: 1 }, { id: original.id + "-copy" },
  ]) {
    const invalid = { ...original, ...patch }, save = newSave();
    assert.equal(api.normalizeFieldSpecimenV112(invalid), null, JSON.stringify(patch));
    save.inventory.harvestV112.specimens = [invalid];
    assert.equal(api.parseSaveImport(JSON.stringify(save)).save, null, JSON.stringify(patch));
  }
  for (const patch of [{ speciesId: "weyland-synth" }, { speciesId: "unknown-human" }, { label: "Insigne" }]) {
    const save = newSave();
    save.inventory.harvestV112.archive = [{ speciesId: original.speciesId, partId: "skull", label: original.label, count: 1, qualityTotal: 87, ...patch }];
    assert.equal(api.parseSaveImport(JSON.stringify(save)).save, null, JSON.stringify(patch));
  }
  const legacy = newSave();
  legacy.inventory.harvestV112.specimens = [{ ...original, id: runId + ":old-prey:hide", sourceId: runId + ":old-prey",
    speciesId: "rifle-soldier", partId: "hide", label: "Peau préparée", massKg: 3, volumeUnits: 2 }];
  legacy.inventory.harvestV112.archive = [{ speciesId: "clan-exchange-material", partId: "legacy-clan", label: "Matériaux d’échange", count: 2, qualityTotal: 150 }];
  assert.ok(importSave(legacy));
});

test("returning a skull requires its exact extraction receipt; a failed mission only charges completed work", () => {
  const f = fixture(); f.act("harvest-skull");
  const items = f.state.specimensV112;
  for (const receipts of [[], [runId + ":flay:" + corpseId], [runId + ":harvest-skull:other-prey"], [runId + ":harvest-bone:" + corpseId]]) {
    const save = newSave(), before = plain(save), returned = deliver(save, items, receipts);
    assert.equal(returned.ok, false, JSON.stringify(receipts));
    assert.equal(returned.inventory, save.inventory);
    assert.deepEqual(plain(save), before);
  }
  const noTool = newSave(); noTool.inventory.fieldToolIds = [];
  assert.equal(deliver(noTool, items, f.receipts()).ok, false);
  const failed = deliver(newSave(), items, f.receipts(), false);
  assert.equal(failed.ok, true);
  assert.equal(failed.inventory.harvestV112.specimens.length, 0);
  assert.equal(failed.inventory.harvestV112.toolCondition, 55);
  assert.equal(failed.returnedRiteHonor, undefined);
});

test("reinforced wear agrees between the field menu, operation, returned receipt and rendered conservation panel", () => {
  for (const reinforced of [false, true]) {
    const wear = reinforced ? 4 : 5, f = fixture("corporate-heavy", reinforced), save = newSave(reinforced);
    const before = f.menu();
    assert.equal(before.tool.wearPerCompletion, wear);
    assert.equal(before.tool.conditionAfterCompletion, 60 - wear);
    f.start("analyze");
    assert.equal(f.menu().operation.toolWear, 0);
    f.finish();
    f.start("harvest-skull");
    assert.equal(f.menu().operation.toolWear, wear);
    f.finish();
    const returned = deliver(save, f.state.specimensV112, f.receipts());
    assert.equal(returned.ok, true, returned.reason);
    assert.equal(returned.inventory.harvestV112.toolCondition, 60 - wear);
    save.inventory = returned.inventory;
    const rendered = renderPanel(save);
    assert.match(rendered, new RegExp("Une opération achevée use de " + wear + " points"));
    if (reinforced) assert.match(rendered, /avec votre outil renforcé/);
  }
});
