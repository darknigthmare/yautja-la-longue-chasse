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
      'export { defaultSave } from "./save";\nexport { MISSION_BY_ID } from "./data";',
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
