import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

test("la bile de l’Hydre est signalée pendant le véritable télégraphe du jet acide", async () => {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const compiled = await build({
    stdin: {
      contents: source.replace("export default function HuntCanvas", "function HuntCanvas") +
        '\nexport { makeGameState, updateBoss, snapshot }; export { MISSION_BY_ID } from "./data"; export { defaultSave } from "./save";',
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
  const { defaultSave, MISSION_BY_ID, makeGameState, updateBoss, snapshot } = mod.exports;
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
