import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const resolve = fileURLToPath(new URL("../app/game/systems/huntRetreatV1.ts", import.meta.url));
const buildResult = await build({ entryPoints: [resolve], bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const sys = await import("data:text/javascript;base64," + Buffer.from(buildResult.outputFiles[0].text).toString("base64"));

const gate = overrides => ({
  phase: "target", health: 100, isHarvesting: false, hasFieldOperation: false,
  carriesApexTrophy: false, dropShipPhase: null, ...overrides
});

test("SYS-01 retreat cannot launch during rituals, death, extraction or victory", () => {
  assert.equal(sys.huntRetreatRefusalV1(gate({})), null);
  for (const change of [
    { phase: "extraction" }, { phase: "finished" }, { phase: "dead" },
    { carriesApexTrophy: true }, { health: 0 }, { health: NaN },
    { isHarvesting: true }, { hasFieldOperation: true }, { dropShipPhase: "boarding" },
  ]) assert.equal(typeof sys.huntRetreatRefusalV1(gate(change)), "string");
});

test("SYS-01 physical return, not a menu command, authorizes partial cargo", () => {
  assert.equal(sys.huntCargoWasExtractedV1({ outcome: "success" }), true);
  assert.equal(sys.huntCargoWasExtractedV1({ outcome: "failed", physicalExtractionV1: true }), false);
  assert.equal(sys.huntCargoWasExtractedV1({ outcome: "abandoned" }), false);
  assert.equal(sys.huntCargoWasExtractedV1({ outcome: "abandoned", physicalExtractionV1: true }), true);
  for (const ship of [null, "approach", "hover", "boarding", "departure"]) {
    assert.equal(sys.physicalHuntRetreatCompletedV1({requested:true, dropShipPhase:ship, health:80, carriesApexTrophy:false}), false);
  }
  assert.equal(sys.physicalHuntRetreatCompletedV1({requested:true, dropShipPhase:"complete", health:80, carriesApexTrophy:false}), true);
  assert.equal(sys.physicalHuntRetreatCompletedV1({requested:false, dropShipPhase:"complete", health:80, carriesApexTrophy:false}), false);
  assert.equal(sys.physicalHuntRetreatCompletedV1({requested:true, dropShipPhase:"complete", health:0, carriesApexTrophy:false}), false);
  assert.equal(sys.physicalHuntRetreatCompletedV1({requested:true, dropShipPhase:"complete", health:80, carriesApexTrophy:true}), false);
});

test("SYS-01 legacy checkpoints remain admissible, forged retreat checkpoints do not", () => {
  const snapshot = change => ({
    requested: undefined, phase: "target", carriesApexTrophy: false,
    hasApexClaim: false, dropShipPhase: null, ...change
  });
  assert.equal(sys.huntRetreatCheckpointValidV1(snapshot({})), true);
  assert.equal(sys.huntRetreatCheckpointValidV1(snapshot({phase:"extraction", carriesApexTrophy:true, hasApexClaim:true, dropShipPhase:"hover"})), true);
  assert.equal(sys.huntRetreatCheckpointValidV1(snapshot({requested:true, phase:"extraction",dropShipPhase:"approach"})), true);
  assert.equal(sys.huntRetreatCheckpointValidV1(snapshot({requested:true, phase:"extraction",dropShipPhase:"boarding"})), true);
  for (const change of [
    {requested:true, phase:"target", dropShipPhase:"hover"},
    {requested:true, phase:"extraction"},
    {requested:true, phase:"extraction", dropShipPhase:"complete"},
    {requested:"true", phase:"extraction", dropShipPhase:"hover"},
    {requested:true, phase:"extraction", carriesApexTrophy:true, dropShipPhase:"hover"},
    {requested:true, phase:"extraction", hasApexClaim:true, dropShipPhase:"hover"},
    {phase:"extraction"},
  ]) assert.equal(sys.huntRetreatCheckpointValidV1(snapshot(change)), false);
});

test("SYS-01 actual Canvas generates an abandoned result only after physical extraction", async () => {
  const url = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
  const source = await readFile(url, "utf8");
  const built = await build({
    stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") +
      '\nexport { makeGameState, orderHuntRetreatV1, resultFor, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint };\n' +
      'export const parseTestJson = text => JSON.parse(text);\n' +
      'export { defaultSave } from "./save";\nexport { MISSION_BY_ID } from "./data";\nexport { createShipBoardingV1 } from "./systems/shipBoardingV1";\nexport { prepareBoardingReturnV2 } from "./systems/shipBoardingResolutionV2";\nexport { freeBoardingCaptiveV10 } from "./systems/shipBoardingCaptivesV10";',
      resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(url), loader: "tsx" },
    bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
    loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
  });
  const mod = { exports: {} };
  runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url), document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
  const r = mod.exports;
  const save = r.defaultSave("2026-12-07T18:00:00.000Z");
  const mission = r.MISSION_BY_ID["jungle-vey"];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 777, save.exploration);
  // SYS-19: this host is physically aboard an enemy hull, not on a planet.
  // The planet extraction must never materialize a dropship inside its decks.
  const boardingState = { ...state, customLevel: { id: "ship-boarding-attack-rodeur-epine-2a" } };
  const boardingRefusal = r.orderHuntRetreatV1(boardingState);
  assert.match(boardingRefusal, /coursives|sas d'amarrage/i);
  assert.equal(boardingState.dropShip, null, "enemy boarding has no planetary transport");
  assert.notEqual(boardingState.phase, "extraction");
  assert.equal(boardingState.retreatRequestedV1, state.retreatRequestedV1);
  // V6: the same REAL HuntCanvas can place recruited Yautja bodies at the
  // entry airlock without adding off-world patrols or an extra dropship.
  const realHull = r.createShipBoardingV1({
    direction:"attack",shipClassId:"rodeur-epine",seed:27,
    enemyName:"Rôdeur Épine",approach:"stealth",
  });
  assert.deepEqual(Array.from(realHull.errors),[]);
  const runId="boarding-v6:voyage-v159-4:epine-ronce-grise";
  // The actual decoder rejects foreign prototypes. Materialize the JSON plan
  // in the game's VM just as JSON.parse creates it in the browser's realm.
  const triad=r.parseTestJson('{"version":1,"method":"ship","team":"triad","memberIds":["karhek","saketh"]}');
  const realBoarded=r.makeGameState(realHull.mission,save.loadout,save.inventory,
    "hunter",save.appearance,false,false,realHull.encounterRun,
    save.exploration,triad,runId,undefined,realHull.level);
  assert.deepEqual(Array.from(realBoarded.insertion.companions,x=>x.id),["karhek","saketh"]);
  assert.deepEqual(Array.from(realBoarded.insertion.patrolIds),[],
    "no enemy wave should be imported from planetary insertion");
  assert.equal(realBoarded.dropShip,null);
  assert.equal(realBoarded.insertion.companions[0].status,"active");
  const witnessed=r.resultFor(realBoarded,realHull.mission,"hunter","abandoned");
  assert.equal(witnessed.boardingCrewWitnessV6.runId,runId);
  assert.deepEqual(Array.from(witnessed.boardingCrewWitnessV6.plan.memberIds),["karhek","saketh"],
    "the default pair must remain explicitly identified even if insertion normalization omits it");
  assert.equal(witnessed.boardingCrewWitnessV6.members.length,2);
  assert.ok(witnessed.boardingCrewWitnessV6.members.every(x=>x.health>0&&x.x>0));
  assert.equal(witnessed.boardingWorldGeometryV7.width,realHull.level.world.width);
  assert.equal(witnessed.boardingWorldGeometryV7.floorY,realHull.level.world.floorY);
  assert.deepEqual(Array.from(witnessed.boardingWorldGeometryV7.platforms,x=>x.id),
    Array.from(realHull.level.world.platforms,x=>x.id));
  assert.deepEqual(Array.from(witnessed.boardingWorldGeometryV7.climbables,x=>x.id),
    Array.from(realHull.level.world.climbables,x=>x.id));
  assert.deepEqual(Array.from(witnessed.boardingWorldGeometryV7.hazards,x=>x.id),
    Array.from(realHull.level.world.hazards,x=>x.id));
  assert.equal(witnessed.boardingWorldGeometryV7.player.width,realBoarded.player.width);
  assert.equal(witnessed.boardingWorldGeometryV7.player.y,realBoarded.player.y);
  for(const survivor of witnessed.boardingHostilesV3 ?? []){
    const original=realBoarded.enemies.find(enemy=>enemy.id===survivor.id);
    assert.ok(original&&original.active&&original.alive&&original.health>0);
    assert.equal(survivor.yV9,original.y+original.height/2,
      "hostile altitude must be observed, never generated on the return");
    assert.equal(survivor.heightV9,original.height);
  }
  const physicallyReturned=r.prepareBoardingReturnV2(
    realHull.briefing.decks,27,"stealth",witnessed.boardingHostileAlertsV2,
    witnessed.boardingExitVitalsV2,witnessed.boardingHostilesV3,
    witnessed.boardingExitPositionV3,100,witnessed.boardingWorldHazardsV5,
    witnessed.boardingHazardElapsedV5,witnessed.boardingCrewWitnessV6,
    witnessed.boardingWorldGeometryV7);
  assert.equal(physicallyReturned.crewV6.length,2);
  assert.ok(physicallyReturned.crewV6.every(actor=>actor.physicalBodyV8),
    "real companions must each have a native 2D collision body on the way back");
  assert.deepEqual(Array.from(physicallyReturned.crewV6,actor=>actor.id),
    ["karhek","saketh"]);
  for(let i=0;i<2;i++){
    const source=witnessed.boardingCrewWitnessV6.members[i];
    const actor=physicallyReturned.crewV6[i];
    assert.equal(actor.at,realHull.level.world.width-source.x);
    assert.equal(actor.physicalBodyV8.y,source.y-actor.physicalBodyV8.height/2);
    assert.equal(actor.physicalBodyV8.x+actor.physicalBodyV8.width/2,actor.at);
    assert.equal(actor.health,source.health);
  }
  // V10: original non-combatants are really spawned in the outgoing
  // HuntCanvas, not created after winning by interpreting a ship label.
  const authoredBarge=Array.from({length:64},(_,i)=>r.createShipBoardingV1({
    direction:"attack",shipClassId:"barge-ecorcheuse",
    seed:i+1,approach:"stealth",
  })).find(ship=>ship.errors.length===0&&ship.captivesV10.length===1);
  assert.ok(authoredBarge,"an actual authored cargo bay contains the captive");
  const bargeRun=r.makeGameState(authoredBarge.mission,save.loadout,
    save.inventory,"hunter",save.appearance,false,false,
    authoredBarge.encounterRun,save.exploration,
    undefined,undefined,undefined,authoredBarge.level,
    undefined,authoredBarge.captivesV10);
  assert.equal(bargeRun.boardingCaptivesV10.length,1);
  assert.equal(bargeRun.boardingCaptivesV10[0].status,"restrained");
  const actor=bargeRun.boardingCaptivesV10[0];
  const savedWitness=r.resultFor(bargeRun,authoredBarge.mission,"hunter","abandoned");
  assert.equal(savedWitness.boardingCaptivesWitnessV10.actors[0].id,actor.id);
  assert.equal(savedWitness.boardingCaptivesWitnessV10.actors[0].status,"restrained");
  bargeRun.player.x=actor.x;bargeRun.player.y=bargeRun.world.floorY-bargeRun.player.height;
  assert.equal(r.freeBoardingCaptiveV10(bargeRun.boardingCaptivesV10,
    bargeRun.player,bargeRun.world),actor.id);
  assert.equal(bargeRun.boardingCaptivesV10[0].status,"freed");
  const freedWitness=r.resultFor(bargeRun,authoredBarge.mission,"hunter","abandoned");
  assert.equal(freedWitness.boardingCaptivesWitnessV10.actors[0].status,"freed");
  const prisonerCheckpoint=r.captureCheckpoint(bargeRun,"resume");
  assert.equal(prisonerCheckpoint.boardingCaptivesV10[0].status,"freed");
  // SYS-01 keeps the real, original physical extraction for a planetary hunt.
  assert.equal(r.orderHuntRetreatV1(state), null);
  assert.equal(state.phase, "extraction");
  assert.equal(state.trophyCarried, false);
  assert.equal(state.dropShip.phase, "approach");
  const pending = r.resultFor(state, mission, "hunter", "abandoned");
  assert.equal(pending.physicalExtractionV1, undefined);
  assert.equal(pending.trophyClaims.length, 0);
  const checkpoint = r.captureCheckpoint(state, "resume");
  const data = r.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(data, "real ongoing retreat is serializable");
  assert.ok(r.deserializeActiveHuntCheckpoint(data), "real ongoing retreat is restorable");
  state.dropShip.phase = "complete";
  const returned = r.resultFor(state, mission, "hunter", "abandoned");
  assert.equal(returned.physicalExtractionV1, true);
  assert.equal(returned.trophyQuality, null);
  assert.equal(returned.trophyClaims.length, 0);
  assert.notEqual(returned.outcome, "success");
  const immediate = r.resultFor({ ...state, dropShip: { ...state.dropShip, phase: "approach" } }, mission, "hunter", "abandoned");
  assert.equal(immediate.physicalExtractionV1, undefined);
});

test("SYS-01 a physical return delivers a recovered secondary claim without completing the Apex mission", async () => {
  const url = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
  const source = await readFile(url, "utf8");
  const code = await build({
    stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + "\n" + [
      "export { makeGameState, makeEnemy, damageEnemy, orderHuntRetreatV1, resultFor };",
      'export { defaultSave, applyMissionResult, normalizeSave } from "./save";',
      'export { MISSION_BY_ID } from "./data";',
      'export { ENEMY_TROPHY_GAMEPLAY_V18_ASSETS } from "./enemyTrophyGameplayV18";',
    ].join("\n"),
      resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(url), loader: "tsx" },
    bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
    loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
  });
  const mod = { exports: {} };
  runInNewContext(code.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
    document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
  const r = mod.exports;
  const save = r.defaultSave("2026-12-07T18:00:00.000Z");
  const mission = r.MISSION_BY_ID["jungle-vey"];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 0, save.exploration);
  const asset = r.ENEMY_TROPHY_GAMEPLAY_V18_ASSETS.find(item => item.available && item.enemyIds.length > 0);
  assert.ok(asset);
  const enemy = r.makeEnemy("sys01-return-prey", asset.enemyIds[0], mission.id,
    state.player.x + 120, state.world.width, 80, 10, 0, 1, 1);
  enemy.scanned = true;
  state.enemies = [enemy];
  r.damageEnemy(state, mission, enemy, enemy.maxHealth + 1, "melee");
  assert.equal(state.regularTrophyDrops.length, 1, "a real enemy death generates a physical claim");
  assert.equal(state.regularTrophyDrops[0].collected, false);
  assert.equal(r.orderHuntRetreatV1(state), null);
  state.dropShip.phase = "complete";
  const notCollected = r.resultFor(state, mission, "hunter", "abandoned");
  assert.equal(notCollected.trophyClaims.length, 0, "prey killed but left behind is not a trophy");
  // The actual ritual owns this flag. Here the fixture supplies the completed
  // rite result to test ONLY the downstream extraction and save settlement.
  state.regularTrophyDrops[0].collected = true;
  const extracted = r.resultFor(state, mission, "hunter", "abandoned");
  assert.equal(extracted.trophyClaims.length, 1);
  assert.equal(extracted.trophyClaims[0].sourceEnemyId, enemy.archetype);
  assert.equal(extracted.physicalExtractionV1, true);
  const next = r.applyMissionResult(save, extracted);
  assert.equal(next.missionProgress[mission.id].completions, save.missionProgress[mission.id].completions);
  assert.equal(next.missionProgress[mission.id].attempts, save.missionProgress[mission.id].attempts + 1);
  assert.equal(next.profile.honor, save.profile.honor);
  assert.equal(next.profile.clanMarks, save.profile.clanMarks);
  assert.equal(next.trophies.length, save.trophies.length + 1);
  assert.equal(next.trophies.at(-1).sourceEnemyId, enemy.archetype);
  assert.equal(next.missionProgress[mission.id].lastPhysicalRetreatV1.secondaryTrophies, 1);
  assert.equal(next.missionProgress[mission.id].lastPhysicalRetreatV1.encounterRun, 0);
  assert.equal(next.missionProgress[mission.id].lastPhysicalRetreatV1.anatomicalSpecimens, 0);
  // A real save/export/import cycle must not lose the confirmed-return fact.
  const reread = r.normalizeSave(JSON.parse(JSON.stringify(next)));
  assert.equal(reread.missionProgress[mission.id].lastPhysicalRetreatV1.encounterRun, 0);
  assert.equal(reread.missionProgress[mission.id].lastPhysicalRetreatV1.secondaryTrophies, 1);
  const old = r.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.equal(old.missionProgress[mission.id].lastPhysicalRetreatV1, undefined);
});

test("SYS-01 completed retreat memory validates the exact previous encounter, never invents history", () => {
  const fact = { at: "2026-12-07T18:35:00.000Z", encounterRun: 0,
    secondaryTrophies: 2, anatomicalSpecimens: 3, kills: 4, scans: 5 };
  assert.deepEqual(sys.normalizeConfirmedHuntRetreatV1(fact, 1), fact);
  for (const [invalid, attempts] of [
    [null, 1], [fact, 0],
    [{...fact, encounterRun: 1}, 1],
    [{...fact, encounterRun: -1}, 2],
    [{...fact, at: "not-an-iso-date"}, 1],
    [{...fact, secondaryTrophies: -1}, 1],
    [{...fact, anatomicalSpecimens: 1.5}, 1],
    [{...fact, scans: 100001}, 1],
  ]) assert.equal(sys.normalizeConfirmedHuntRetreatV1(invalid, attempts), null);
});
