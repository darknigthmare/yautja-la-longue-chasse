import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

/** The real HuntCanvas loop, not a copy: only React and the DOM shell are external. */
const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const bundle = await build({
  stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, stepGame, updateBoss, damageEnemy, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint, renderGame };
export { MISSION_BY_ID } from "./data"; export { defaultSave } from "./save"; export { WORLD_BLUEPRINTS_BY_MISSION } from "./systems/worldBlueprints";
export { drawHuntCourseZonesV1, drawHuntCourseVeilV1 } from "./huntCourseDrawV1";`,
    loader: "tsx", resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)) },
  bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom", "/game/*"], logLevel: "silent",
});
const mod = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url), structuredClone,
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] }, TextEncoder, TextDecoder });
const r = mod.exports;
const DT = 1 / 60;
const plain = (value) => JSON.parse(JSON.stringify(value));

function hunt(missionId, { boss = false, health = 1 } = {}) {
  const save = r.defaultSave("2026-12-22T00:00:00.000Z"), mission = r.MISSION_BY_ID[missionId];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 7, save.exploration);
  state.paused = false;
  state.enemies.length = 0;
  state.player.maxHealth = state.player.health = 100_000;
  if (boss) { state.phase = "target"; state.boss.active = true; state.boss.health = state.boss.maxHealth * health; }
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), previousGamepadButtons: [],
    activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  return { state, mission, save, input };
}
function stand(f, centerX, feet = f.state.world.floorY) {
  Object.assign(f.state.player, { x: centerX - f.state.player.width / 2, y: feet - f.state.player.height, velocityX: 0, velocityY: 0,
    grounded: true, climbing: false, climbZoneId: null });
}
function play(f, seconds, each = () => {}) {
  for (let tick = 0; tick < Math.round(seconds / DT); tick += 1) {
    f.input.pressed.clear();
    r.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, DT, () => {});
    f.state.enemies.length = 0;
    each(f.state, tick);
  }
}
const fight = (f, seconds, each = () => {}) => {
  for (let tick = 0; tick < Math.round(seconds / DT); tick += 1) {
    f.state.elapsed += DT;
    f.state.player.invulnerability = Math.max(0, f.state.player.invulnerability - DT);
    r.updateBoss(f.state, f.mission, "hunter", DT);
    each(f.state, tick);
  }
};

test("les chasses 1 à 3 n'ont pas de déroulé ajouté", () => {
  for (const id of ["jungle-vey", "ice-cryostalker", "volcano-bad-blood"]) assert.equal(hunt(id).state.huntCourseV1, undefined);
});

test("Naraka en jeu : la marée haute freine dans le chenal, jamais sur la couronne", () => {
  const travel = (clock, feet) => {
    const f = hunt("swamp-hydra");
    f.state.huntCourseV1 = { ...f.state.huntCourseV1, clock };
    stand(f, 3_450, feet);
    f.input.keyboardHeld.add("right");
    const before = f.state.player.x;
    play(f, 0.4);
    return f.state.player.x - before;
  };
  const low = travel(1), high = travel(31);
  assert.ok(low > 20, `course ${low}`);
  assert.ok(high < low * 0.85, `${high} contre ${low}`);
  assert.ok(Math.abs(travel(31, 452) - travel(1, 452)) < 0.01);
});

test("Serekh en jeu : courir sur le sable déclenche l'effondrement, annoncé avant tout dégât", () => {
  const f = hunt("desert-sandmaw");
  stand(f, 1_100);
  f.input.keyboardHeld.add("right");
  let warned = 0, active = 0;
  play(f, 9, (state) => {
    for (const zone of state.huntCourseFrameV1.zones) {
      if (zone.phase === "telegraph") warned += 1;
      else { active += 1; assert.ok(warned * DT > 1.1); }
    }
  });
  assert.ok(warned > 0 && active > 0, `${warned}/${active}`);
});

test("Acheron en jeu : la stèle lue éteint son danger, la reprise aussi, le plan partagé reste intact", () => {
  const f = hunt("ruins-ancient-guardian");
  const kinds = (state) => state.world.hazards.map((hazard) => hazard.kind);
  const authored = plain(r.WORLD_BLUEPRINTS_BY_MISSION["ruins-ancient-guardian"].hazards);
  play(f, 0.1);
  assert.ok(kinds(f.state).includes("nanite-field"));
  f.state.scanNodes[1].scanned = true;
  play(f, 0.1);
  assert.ok(!kinds(f.state).includes("nanite-field") && kinds(f.state).includes("laser-grid"));
  f.state = r.restoreCheckpoint(hunt("ruins-ancient-guardian").state, r.captureCheckpoint(f.state), "resume");
  f.state.paused = false;
  play(f, 0.1);
  assert.ok(!kinds(f.state).includes("nanite-field"));
  assert.deepEqual(plain(r.WORLD_BLUEPRINTS_BY_MISSION["ruins-ancient-guardian"].hazards), authored);
});

test("Léviathan en jeu : il bondit, retombe au sol et reste dans l'arène", () => {
  const f = hunt("ocean-leviathan", { boss: true });
  const ground = f.state.world.floorY - f.state.boss.height;
  stand(f, 6_300);
  let lifted = 0, landings = 0, previous = false;
  fight(f, 25, (state) => {
    const up = state.boss.y < ground - 1;
    if (up) lifted = Math.max(lifted, ground - state.boss.y);
    if (previous && !up) { landings += 1; assert.ok(Math.abs(state.boss.y - ground) < 1); }
    previous = up;
    assert.ok(state.boss.x >= state.boss.patrolLeft && state.boss.x <= state.boss.patrolRight);
  });
  assert.ok(lifted > 200 && landings >= 1, `${lifted} px, ${landings} bond(s)`);
});

test("Sandmaw en jeu : au changement de phase elle voyage sous le sable au lieu de se téléporter", () => {
  const f = hunt("desert-sandmaw", { boss: true });
  stand(f, 6_500);
  f.state.player.velocityX = 260;
  fight(f, 0.2, (state) => { state.player.velocityX = 260; });
  f.state.boss.health = f.state.boss.maxHealth * 0.5;
  f.state.boss.x = f.state.boss.patrolRight;
  let last = f.state.boss.x, buried = 0;
  fight(f, 3, (state) => {
    assert.ok(Math.abs(state.boss.x - last) < 760 * DT * 2, "aucun saut de position");
    last = state.boss.x;
    if (state.bossSignatureFrameV1?.body?.buried) buried += 1;
  });
  assert.ok(buried > 60);
});

test("Gardien en jeu : le quatrième coup de la même arme perd 40 %, une autre arme non", () => {
  const f = hunt("ruins-ancient-guardian", { boss: true });
  stand(f, 6_500);
  fight(f, 0.05);
  f.state.bossVulnerabilityMultiplier = 1;
  const strike = (weapon) => {
    const before = f.state.boss.health;
    r.damageEnemy(f.state, f.mission, f.state.boss, 10, "melee", "player", undefined, weapon);
    return Math.round((before - f.state.boss.health) * 100) / 100;
  };
  assert.deepEqual(["combistick", "combistick", "combistick", "combistick", "wristblades"].map(strike), [10, 10, 10, 6, 10]);
  const before = f.state.boss.health;
  r.damageEnemy(f.state, f.mission, f.state.boss, 10, "hound");
  assert.equal(before - f.state.boss.health, 10, "les alliés ne sont pas concernés");
});

test("sauvegarde réelle : aller-retour identique, ancienne sauvegarde acceptée, état falsifié refusé", () => {
  for (const id of ["swamp-hydra", "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian"]) {
    const f = hunt(id, { boss: true, health: 0.5 });
    f.state.player.health = f.state.player.maxHealth = 100;
    stand(f, 6_500);
    play(f, 0.5, (state) => { state.player.health = 100; });
    const saved = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0);
    assert.ok(saved, id);
    const open = r.deserializeActiveHuntCheckpoint(saved);
    assert.ok(open, `${id} relu`);
    const back = r.restoreCheckpoint(hunt(id).state, open.checkpoint, "resume");
    assert.deepEqual(plain(back.huntCourseV1), plain(f.state.huntCourseV1), id);
    assert.deepEqual(plain(back.bossMechanics.signature), plain(f.state.bossMechanics.signature), id);
    assert.notEqual(back.bossMechanics.signature.zones, open.checkpoint.bossMechanics.signature.zones);
    const again = (edit) => {
      const checkpoint = r.captureCheckpoint(f.state, "resume");
      edit(checkpoint);
      return r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(checkpoint, 0));
    };
    const legacy = again((checkpoint) => { delete checkpoint.huntCourseV1; delete checkpoint.bossMechanics.signature; });
    assert.ok(legacy, `${id} : ancienne sauvegarde`);
    assert.equal(r.restoreCheckpoint(hunt(id).state, legacy.checkpoint, "resume").huntCourseV1.missionId, id);
    assert.equal(again((checkpoint) => { checkpoint.huntCourseV1.missionId = "jungle-vey"; }), null);
    assert.equal(again((checkpoint) => { checkpoint.bossMechanics.signature.cooldown = -1; }), null);
  }
});

test("dessin : l'avertissement est en tirets, le contact non, et rien n'est peint hors écran", () => {
  const paint = (zone) => {
    const calls = [];
    const context = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]), set: () => true });
    r.drawHuntCourseZonesV1(context, [zone], { left: 0, right: 1_280, top: 0, bottom: 720, floorY: 624, elapsed: 1, reducedMotion: false });
    return calls.map(([name]) => name);
  };
  const zone = { id: "bile", kind: "bile", x: 100, y: 500, width: 200, height: 30, phase: "telegraph", progress: 0.5 };
  assert.ok(paint(zone).includes("setLineDash"));
  assert.ok(!paint({ ...zone, phase: "active" }).includes("setLineDash"));
  assert.deepEqual(paint({ ...zone, x: 5_000 }), []);
});

test("les cinq chasses tiennent 40 s de combat simulé et rendu à chaque phase, sans valeur invalide", () => {
  const surface = new Proxy({ globalAlpha: 1, createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    measureText: () => ({ width: 20 }) }, { get: (target, key) => key in target ? target[key] : () => {} });
  const assets = { huntEffectsV209: {}, campaignTrophies: {}, enemyV8: {}, enemyV4: {}, enemyV7: {}, enemyTrophies: {}, environmentProps: {}, hunterBodyParts: {}, hunterNetParts: {}, hunterArmor: {}, hunterWeapons: {}, hunterGear: {}, hunterGauntlet: {},
    hunterPlasma: {}, hunterWristblades: {}, hunterTrophies: {}, iceRegionTextures: {},
    expansionDeviceTextures: { module: null, bindings: null } };
  for (const id of ["swamp-hydra", "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian"]) {
    for (const health of [1, 0.5, 0.2]) {
      const f = hunt(id, { boss: true, health });
      stand(f, 6_500);
      const seen = new Set();
      play(f, 40 / 3, (state, tick) => {
        state.player.health = 100_000;
        for (const zone of state.bossSignatureFrameV1?.zones ?? []) seen.add(zone.kind);
        assert.ok([state.player.x, state.player.y, state.boss.x, state.boss.y, state.player.health].every(Number.isFinite), id);
        if (tick % 30 === 0) r.renderGame(surface, state, f.mission, f.save.loadout, f.save.appearance, assets, 0, 1);
      });
      if (process.env.HUNT_TRACE) console.log(id, health, [...seen].join(","), "y", Math.round(f.state.player.y));
    }
  }
});

test("perché dans l'arène : floraison et voile de Mycora, écho d'Acheron et foudre de Pelagos arrivent bien en jeu", () => {
  const perch = (id, health, seconds) => {
    const f = hunt(id, { boss: true, health });
    const arena = f.state.world.bossArena;
    const ledges = f.state.world.platforms.filter((item) => item.x >= arena.x && item.x + item.width <= arena.x + arena.width &&
      item.y < f.state.world.floorY - 40 && (id !== "ocean-leviathan" || item.material === "metal"));
    assert.ok(ledges.length, `${id} a un appui dans l'arène`);
    const kinds = new Set();
    let veil = 0;
    fight(f, seconds, (state, tick) => {
      // Mycora remembers a ledge left by a jump and taken again.
      const hop = id === "fungal-hivemind" && tick % 90 >= 60;
      const ledge = ledges[id === "fungal-hivemind" ? 0 : Math.floor(tick / 240) % Math.min(2, ledges.length)];
      stand(f, ledge.x + ledge.width / 2, ledge.y - (hop ? 60 : 0));
      if (hop) state.player.grounded = false;
      state.player.health = 100_000;
      state.boss.health = state.boss.maxHealth * health;
      for (const zone of state.bossSignatureFrameV1?.zones ?? []) kinds.add(zone.kind);
      veil = Math.max(veil, state.bossSignatureFrameV1?.veil ?? 0);
    });
    if (process.env.HUNT_TRACE) console.log(id, [...kinds], veil);
    return { kinds, veil };
  };
  const mycora = perch("fungal-hivemind", 0.2, 40);
  assert.ok(mycora.kinds.has("bloom") && mycora.veil > 0);
  // In the vacuum the Guardian must sense the hunter (here a scan) and no pillar may stand between them.
  const echoes = (x, feet, scanning) => {
    const f = hunt("ruins-ancient-guardian", { boss: true, health: 0.5 });
    let seen = false;
    fight(f, 12, (state) => {
      stand(f, x, feet);
      state.scanPulse = scanning ? 1 : 0;
      state.player.health = 100_000;
      seen ||= Boolean(state.bossSignatureFrameV1?.zones.some((zone) => zone.kind === "echo"));
    });
    return seen;
  };
  assert.equal(echoes(6_800, 440, true), true);
  assert.equal(echoes(6_800, 440, false), false, "silencieux, il n'est pas perçu");
  assert.equal(echoes(6_350, 624, true), false, "derrière le pilier, il est à couvert");
  assert.ok(perch("ocean-leviathan", 0.2, 60).kinds.has("lightning"));
});

test("un boss tué en plein bond ou sous le sable laisse son corps au sol", () => {
  for (const id of ["ocean-leviathan", "desert-sandmaw"]) {
    const f = hunt(id, { boss: true, health: 0.5 });
    const ground = f.state.world.floorY - f.state.boss.height;
    stand(f, 6_300);
    let away = false;
    fight(f, 40, (state) => {
      if (away) return;
      state.player.velocityX = id === "desert-sandmaw" ? 260 : 0;
      if (Math.abs(state.boss.y - ground) > 20 && state.boss.alive) {
        away = true;
        r.damageEnemy(state, f.mission, state.boss, 1e6, "melee", "player", undefined, "combistick");
        assert.equal(state.boss.alive, false);
      }
    });
    assert.ok(away, id);
    play(f, 1.5);
    assert.ok(Math.abs(f.state.boss.y - ground) < 1, `${id} : ${f.state.boss.y} au lieu de ${ground}`);
  }
});
