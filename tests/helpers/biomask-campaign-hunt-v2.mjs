import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInThisContext } from "node:vm";
import { build } from "esbuild";

// Append test exports in memory. Keeping the same JS realm also exercises the
// production ledger's plain-data checks instead of weakening them for the VM.
const source = await readFile(new URL("../../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const bundle = await build({
  stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, commandHunterBiomaskV1, updateHunterBiomaskV1, hurtPlayer, interact,
  captureCheckpoint, restoreCheckpoint, deserializeActiveHuntCheckpoint, serializeActiveHuntCheckpoint,
  resultFor, hunterBiomaskWornV1, huntBiomaskVisionV1, supportRetryPayloadV2 };
export { defaultSave } from "./save";
export { MISSION_BY_ID } from "./data";
export * from "./biomaskCampaignBridgeV2";
export * from "./systems/biomaskCampaignV2";
export { activeHuntSnapshotChecksum } from "./systems/activeHuntSave";`,
    resolveDir: fileURLToPath(new URL("../../app/game/", import.meta.url)), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const compiled = { exports: {} };
const execute = runInThisContext(`(function(module,exports,require,Path2D,document,navigator){${bundle.outputFiles[0].text}\n})`);
execute(compiled, compiled.exports, createRequire(import.meta.url), class { constructor(path) { this.path = path; } },
  { hidden: false, hasFocus: () => true }, { getGamepads: () => [] });
export const biomaskCampaignHuntV2 = compiled.exports;
const r = compiled.exports;
export const freshCampaignV2 = () => {
  const save = r.defaultSave("2026-12-10T12:00:00.000Z");
  Object.assign(save.appearance, { biomaskId: "jungle", bodyMorphId: "classic", userVariant: undefined });
  return save;
};
export function campaignHuntFixtureV2(save = freshCampaignV2(), runId = "campaign-mask:1", legacy = false) {
  const mission = r.MISSION_BY_ID["jungle-vey"];
  const departure = legacy ? null : r.prepareCampaignBiomaskV2(save, runId, mission.id, save.appearance);
  if (departure && !departure.ok) throw new Error(departure.message);
  const campaign = departure ? { ...save, biomaskCampaignV2: departure.state } : save;
  const flight = departure?.flight ?? undefined;
  const configuration = flight ? { biomaskFlightV2: flight } : {};
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 0, save.exploration, undefined, runId, undefined, null, undefined, [], 1,
    undefined, undefined, "standard", false, undefined, flight);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  state.paused = false;
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set() };
  return { state, save: campaign, mission, flight, configuration,
    command(type) { return r.commandHunterBiomaskV1(state, { type }); },
    advance(seconds) { state.elapsed += seconds; r.updateHunterBiomaskV1(state, input, seconds); },
    hit(amount) { const p = state.player; p.invulnerability = 0;
      r.hurtPlayer(state, amount, mission, p.x - 100, undefined, { x: p.x + p.width / 2, y: p.y + p.height * .1 }); },
    snapshot() { return r.serializeActiveHuntCheckpoint(r.captureCheckpoint(state, "resume"), 0); },
    result(outcome = "abandoned") { return r.resultFor(state, mission, "hunter", outcome); },
  };
}
