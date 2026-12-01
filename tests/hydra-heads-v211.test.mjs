import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

async function huntRuntime() {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const compiled = await build({
    stdin: {
      contents: source.replace("export default function HuntCanvas", "function HuntCanvas") +
        '\nexport { makeGameState, updateBoss, snapshot, damageEnemy, targetHydraHead, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint }; export { MISSION_BY_ID } from "./data"; export { defaultSave } from "./save";',
      loader: "tsx",
      resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
    },
    bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
    loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom", "/game/*"],
    logLevel: "silent",
  });
  const mod = { exports: {} };
  runInNewContext(compiled.outputFiles[0].text, {
    module: mod, exports: mod.exports, require: createRequire(import.meta.url),
    document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] },
    TextEncoder, TextDecoder,
  });
  return mod.exports;
}

const runtime = huntRuntime();

test("la bile de l’Hydre est signalée pendant le véritable télégraphe du jet acide", async () => {
  const { defaultSave, MISSION_BY_ID, makeGameState, updateBoss, snapshot } = await runtime;
  const save = defaultSave("2026-11-29T00:00:00.000Z");
  const mission = MISSION_BY_ID["swamp-hydra"];
  const game = makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 7, save.exploration);
  assert.equal(snapshot(game, mission).hydraBileIncoming, false);
  game.boss.active = true;
  game.player.x = game.boss.x - 700;
  game.player.y = game.boss.y;
  const activeAttacks = new Set();
  let warningTicks = 0;
  let fired = false;
  for (let tick = 0; tick < 1200; tick += 1) {
    game.elapsed += 1 / 60;
    updateBoss(game, mission, "hunter", 1 / 60);
    const ui = snapshot(game, mission);
    const attack = game.boss.pendingAttackId;
    if (attack) activeAttacks.add(attack);
    assert.equal(ui.hydraBileIncoming, attack === "hydra-spit" && game.boss.telegraph > 0);
    assert.equal(ui.bossHealth, game.boss.health);
    if (ui.hydraBileIncoming) warningTicks += 1;
    else if (warningTicks > 0) { fired = true; break; }
  }
  assert.ok(activeAttacks.has("hydra-lunge") && activeAttacks.has("hydra-spit"));
  assert.ok(fired, "le signal disparaît après le tir");
  assert.ok(Math.abs(warningTicks / 60 - .9) < .025, "la durée suit les 900 ms définies pour le jet");
  game.boss.pendingAttackId = "hydra-spit";
  game.boss.telegraph = .5;
  game.boss.alive = false;
  assert.equal(snapshot(game, mission).hydraBileIncoming, false);
});

test("cibler, interrompre, reprendre et vaincre les trois têtes de la matriarche", async () => {
  const { defaultSave, MISSION_BY_ID, makeGameState, snapshot, damageEnemy, targetHydraHead, updateBoss,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint } = await runtime;
  const save = defaultSave("2026-11-29T00:00:00.000Z");
  const mission = MISSION_BY_ID["swamp-hydra"];
  const make = () => makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, true, false, 7, save.exploration);
  const game = make();
  const hit = amount => damageEnemy(game, mission, game.boss, amount, "weapon");
  const select = head => targetHydraHead(game, mission, head);
  const read = () => snapshot(game, mission).hydraHeads;
  assert.equal(read(), null);
  assert.equal(select("bile"), false);
  game.boss.active = true;
  game.boss.scanned = true;
  const full = game.boss.maxHealth;
  assert.equal(select("bile"), true);
  hit(60);
  assert.equal(read().bile, full / 3 - 60);
  assert.equal(read().morsure, full / 3);
  game.boss.pendingAttackId = "hydra-spit";
  game.boss.telegraph = .5;
  hit(full);
  assert.equal(game.boss.pendingAttackId, null);
  assert.equal(read().bile, 0);
  assert.equal(select("bile"), false);
  assert.equal(select("feinte"), true);
  const checkpoint = captureCheckpoint(game, "resume");
  const encoded = serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = deserializeActiveHuntCheckpoint(encoded);
  assert.ok(decoded);
  const resumed = restoreCheckpoint(make(), decoded.checkpoint, "resume");
  assert.deepEqual(snapshot(resumed, mission).hydraHeads, read());
  const historic = { ...checkpoint, boss: { ...checkpoint.boss } };
  delete historic.boss.hydraHeads;
  const legacy = deserializeActiveHuntCheckpoint(serializeActiveHuntCheckpoint(historic, 0));
  assert.ok(legacy);
  assert.equal(snapshot(restoreCheckpoint(make(), legacy.checkpoint, "resume"), mission).hydraHeads.bile, historic.boss.health / 3);
  const corrupt = { ...checkpoint, boss: { ...checkpoint.boss, hydraHeads: { ...read(), bile: 500 } } };
  assert.equal(deserializeActiveHuntCheckpoint(serializeActiveHuntCheckpoint(corrupt, 0)), null);
  game.player.x = game.boss.x - 650;
  const attacks = new Set();
  for (let tick = 0; tick < 900; tick++) {
    game.elapsed += 1 / 60;
    updateBoss(game, mission, "hunter", 1 / 60);
    if (game.boss.pendingAttackId) attacks.add(game.boss.pendingAttackId);
  }
  assert.ok(attacks.has("hydra-lunge"));
  assert.equal(attacks.has("hydra-spit"), false);
  hit(full);
  assert.equal(game.boss.alive, true);
  assert.equal(game.boss.hydraHeads.target, "morsure");
  hit(full);
  assert.equal(game.boss.health, 0);
  assert.equal(game.boss.alive, false);
  assert.equal(game.kills, 1);
  assert.equal(game.phase, "trophy");
});
