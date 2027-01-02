import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// Use the native host, including real authored actor identities, escort steps,
// wave delays and checkpoint serialization. No extra entry point in production.
const url = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const result = await build({ stdin: { contents: (await readFile(url, "utf8")) + `
  export { makeGameState, captureCheckpoint, stepAuthoredHuntV1, stepHuntCustomExtensionsV1, spawnEligibleWaves,
    nativeHuntFpsUnavailableV1, nativeHuntFpsFrameV1, createEmptyHunterAssetBank, drawNativeHuntEnemyV1, huntFpsOfferV1, startHuntFpsEncounterV1, stepHuntFpsEncounterV1 };
  export { defaultSave } from "./save";
  export { createAmengiNativeHuntV1 } from "./systems/amengiNativeHuntV1";
  export { createQueenDescentActionV1 } from "./systems/queenDescentActionV1";
  export { warHeroActionMissionV116 } from "./systems/clanWarHeroActionV116";
  export { createEnforcerPursuitHuntV5 } from "./systems/enforcerPursuitV5";
  export { fpsBossSheetV1 } from "./fps/fpsBossFacingV1";
  export { MISSION_BY_ID } from "./data";`,
  resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(url), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", loader: { ".module.css": "empty" },
  external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const bundledModule = { exports: {} };
runInNewContext(result.outputFiles[0].text, { module: bundledModule, exports: bundledModule.exports, require: createRequire(import.meta.url), console,
  document: { hasFocus: () => true, visibilityState: "visible", createElement: () => ({ getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = bundledModule.exports;
function fixture(host) {
  const { mission, level, encounterRun = 1 } = typeof host === "string" ? r.createAmengiNativeHuntV1(host) : host;
  const save = r.defaultSave("2026-12-12T12:00:00.000Z");
  const game = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false,
    encounterRun, save.exploration, undefined, undefined, undefined, level);
  const held = new Set();
  const offer = () => r.huntFpsOfferV1(game, held);
  const start = (expected = offer()) => {
    game.paused = true;
    const session = r.startHuntFpsEncounterV1(game, held, "classic", expected);
    game.paused = false;
    return session;
  };
  const advance = (session, mode = session.mode) => r.stepHuntFpsEncounterV1(game, session, held, mode);
  const place = (x, y = game.world.floorY) => Object.assign(game.player, { x: x - game.player.width / 2,
    y: y - game.player.height, grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: 1 });
  const scene = level?.authoredScene;
  const tick = (action = "tick") => r.stepAuthoredHuntV1(game, mission, 1 / 60, action);
  const operate = (objective, site = 0) => {
    const step = scene.objectives[objective - 1], target = step.sites[site];
    place(target.x, target.y);
    tick(step.action === "reach" ? "tick" : step.action);
  };
  const convoy = seconds => r.stepHuntCustomExtensionsV1(game, mission, seconds, game.boss.x);
  const frame = () => r.nativeHuntFpsFrameV1({ canvas: { width: 960, height: 720 } }, game, mission,
    save.loadout, save.appearance, r.createEmptyHunterAssetBank(), { mode: "mobile", pointer: null }, false, encounterRun);
  return { game, mission, level, offer, start, advance, held, place, operate, tick, convoy, frame };
}

test("corniche follows native patrol deaths, the beacon and all three physical traces including the upper ledge", () => {
  const { game, mission, level, offer, start, advance, operate, tick, place, held } = fixture("AME-P-M01");
  assert.equal(r.nativeHuntFpsUnavailableV1(mission, level), null);
  const before = JSON.stringify(r.captureCheckpoint(game));
  const card = offer();
  assert.equal(card.id, "corniche-patrol");
  assert.equal(r.startHuntFpsEncounterV1(game, held, "classic", card), null, "pause is required");
  let session = start();
  assert.equal(session.stage, "patrol");
  assert.equal(session.mode, "mobile");
  assert.equal(advance(session, "classic"), "interrupted");
  assert.equal(JSON.stringify(r.captureCheckpoint(game)), before);
  const missing = game.enemies.shift();
  assert.equal(offer(), null);
  game.enemies.unshift(missing);
  game.enemies[0].alive = false;
  tick();
  assert.match(advance(session).progress, /1\/2/);
  game.enemies[1].alive = false;
  tick();
  session = advance(session);
  assert.equal(session.stage, "beacon");
  assert.equal(start(card), null, "stale patrol prompt cannot start the next stage");
  tick("interact");
  assert.equal(offer().stage, "beacon");
  operate(2);
  session = advance(session);
  assert.equal(session.stage, "traces");
  operate(3);
  place(2580);
  tick("scan");
  assert.match(advance(session).progress, /1\/3.*corniche/);
  operate(3, 1);
  assert.match(advance(session).progress, /2\/3/);
  operate(3, 2);
  assert.equal(advance(session), "complete");
  assert.equal(offer(), null);
  assert.equal(game.enemies[2].active, true, "the native ambush is still armed");
  assert.equal(game.completedObjectives.size, 3, "the signal and shelter remain to play");
});

test("towpath starts only on an opened relay, follows real convoy threats, then releases the post to walk", () => {
  const { game, offer, start, advance, operate, place, convoy, tick, frame } = fixture("AME-P-M04");
  const marker = () => frame().markers.find(item => item.label.startsWith("Relais "));
  convoy(.1);
  assert.equal(offer(), null);
  assert.equal(marker(), undefined);
  for (const step of [1, 2, 3]) operate(step);
  convoy(.1);
  assert.ok(offer().blocked);
  assert.equal(start(), null);
  assert.equal(marker().x, 2200);
  place(2210);
  convoy(.1);
  assert.equal(marker().x, 2940);
  game.player.velocityX = 25;
  assert.equal(start(), null);
  game.player.velocityX = 0;
  let session = start();
  assert.equal(session.mode, "fixed");
  assert.equal(session.relay, 1);
  const guard = game.enemies.find(enemy => enemy.active);
  guard.x = game.customRuntimeV1.escort.convoyX;
  convoy(1);
  assert.match(advance(session).progress, /menacé/);
  assert.equal(advance(session).mode, "mobile", "a threat behind the post releases turning");
  game.player.facing = -1;
  assert.equal(advance(session).mode, "fixed", "front contact can be met from a fixed post");
  game.player.facing = 1;
  assert.ok(game.customRuntimeV1.escort.integrity < 100);
  assert.equal(advance(session, "mobile"), "interrupted", "a physical shove frees movement");
  guard.alive = false;
  convoy(8);
  session = advance(session);
  assert.equal(session.mode, "mobile");
  assert.equal(session.stage, "escort");
  assert.equal(game.completedObjectives.size, 3);
  const saved = game.customRuntimeV1.escort;
  game.customRuntimeV1.escort = { ...saved, phase: "failed", integrity: 0 };
  assert.equal(advance(session), "interrupted");
  game.customRuntimeV1.escort = saved;
  place(3900);
  convoy(20);
  tick();
  assert.equal(advance(session), "complete");
  assert.equal(marker(), undefined);
  assert.equal(game.completedObjectives.size, 4);
});

test("duels require the real champion after observation or the claimant after disconnection", () => {
  for (const [key, id] of [["AME-A-M08", "court-duel"], ["AME-P-M10", "ash-duel"]]) {
    const { game, mission, level, offer, start, advance, operate, place, tick } = fixture(key);
    assert.equal(r.nativeHuntFpsUnavailableV1(mission, level), null);
    assert.equal(offer(), null);
    operate(1);
    if (key === "AME-A-M08") {
      for (const actor of game.enemies) if (actor.active) actor.alive = false;
      tick();
      assert.equal(offer(), null);
      operate(3);
      assert.equal(level.restrictions.observationOnly, true);
    } else {
      operate(1, 1);
      assert.equal(offer(), null);
      operate(2);
    }
    const session = start();
    assert.equal(session.id, id);
    assert.equal(session.mode, "mobile");
    assert.equal(session.stage, "approach");
    place(game.boss.x - 100);
    game.boss.health = game.boss.maxHealth / 2;
    assert.equal(advance(session).stage, "duel");
    assert.match(advance(session).progress, /50 %/);
    game.boss.alive = false;
    assert.equal(advance(session), "interrupted", "the objective, not mere disappearance, closes the duel");
    tick();
    assert.equal(advance(session), "complete");
    assert.equal(offer(), null);
  }
});

test("the war exercise offers the forge duel on the live target only and yields to the purge", () => {
  const { game, offer, start } = fixture({ mission: r.warHeroActionMissionV116("Test") });
  assert.equal(offer(), null);
  game.phase = "target";
  game.boss.active = true;
  assert.equal(start().id, "forge-duel");
  game.bossMechanics.purgeSeconds = 12;
  assert.equal(offer(), null);
  const flooded = fixture("AME-P-M03");
  assert.ok(r.nativeHuntFpsUnavailableV1(flooded.mission, flooded.level));
  assert.equal(flooded.offer(), null);
});

test("a descent watch binds actual wave members, runs on simulation time and never clears the host", () => {
  const { game, mission, level, offer, start, advance, place, held } = fixture(r.createQueenDescentActionV1({ seed: 7 }));
  assert.equal(r.nativeHuntFpsUnavailableV1(mission, level), null);
  const first = game.enemies[0];
  assert.equal(first.archetype, "xeno-drone");
  place(first.x - 250);
  game.player.facing = -1;
  assert.equal(offer(), null);
  game.player.facing = 1;
  game.player.climbing = true;
  assert.equal(start(), null);
  game.player.climbing = false;
  let session = start();
  assert.equal(session.id, "brood-watch");
  assert.equal(session.mode, "fixed");
  assert.equal(session.targets.length, 3);
  assert.equal(session.wave, "scouts");
  game.paused = true;
  assert.equal(advance(session), session);
  game.paused = false;
  session = advance(session);
  assert.equal(session.called, true);
  assert.equal(advance(session, "mobile"), "interrupted");
  game.elapsed += 11.5;
  assert.match(advance(session).progress, /1 s/);
  first.alive = false;
  assert.match(advance(session).progress, /2 en vie/, "a delayed member is still pending");
  const removed = game.enemies.pop();
  assert.equal(advance(session), "interrupted");
  game.enemies.push(removed);
  game.elapsed += .5;
  game.player.health = 0;
  assert.equal(advance(session), "interrupted");
  game.player.health = 80;
  assert.equal(advance(session), "complete");
  held.add(session.wave);
  assert.equal(offer(), null);
  assert.equal(game.completedObjectives.size, 0);
  for (const key of ["scan", "hunt"]) {
    r.spawnEligibleWaves(game, mission, "hunter", "objective", mission.objectives.find(step => step.kind === key).id);
    const actor = game.enemies.find(enemy => enemy.id === (key === "scan" ? "descente-garde-0" : "descente-arriere-garde-0"));
    place(actor.x - 180);
    const next = start();
    assert.equal(next.wave, key === "scan" ? "brood" : "rearguard");
    assert.equal(next.targets.length, key === "scan" ? 4 : 2);
    for (const enemy of game.enemies) if (next.targets.includes(enemy.id)) enemy.alive = false;
    assert.equal(advance(next), "complete");
  }
  assert.doesNotMatch(JSON.stringify(r.captureCheckpoint(game)), /brood-watch|heldWaves|fpsEncounter|firstPerson/);
});

test("tunnel, quarry and regent duels start on the native fourth objective and finish on its receipt",()=>{
  for(const [key,id] of [["AME-P-M05","tunnel-duel"],["AME-A-M03","quarry-duel"],["AME-A-M09","regent-duel"]]){
    const f=fixture(key);
    f.game.paused=false;
    assert.equal(f.offer(),null);
    const objectives=f.level.authoredScene.objectives;
    for(const [index,objective] of objectives.slice(0,3).entries()){
      if(objective.action==="defeat"){
        for(const actor of f.game.enemies)if(objective.targetActorIds.includes(actor.id))actor.alive=false;
        f.tick();
      }else for(let j=0;j<objective.sites.length;j++)f.operate(index+1,j);
      assert.ok(f.game.completedObjectives.has(objective.id),objective.id);
    }
    const session=f.start();
    assert.equal(session?.id,id,key);
    assert.equal(session.mode,"mobile");
    f.game.boss.alive=false;
    f.tick();
    assert.equal(f.advance(session),"complete");
  }
});

test("the Alpha is only offered while the bottom-floor boss is active and no front wave is waiting",()=>{
  const f=fixture(r.createQueenDescentActionV1({seed:7}));
  f.game.phase="target";f.game.boss.active=true;
  f.place(f.game.enemies[0].x-180);
  assert.equal(f.offer().id,"brood-watch");
  for(const enemy of f.game.enemies)enemy.alive=false;
  assert.equal(f.start()?.id,"alpha-duel");
  f.game.boss.alive=false;
  assert.equal(f.offer(),null);
});

// Records every image reaching the canvas through the native enemy renderer.
function paintedBoss(f, { firstPerson = true, facing = 1 } = {}) {
  const sheet = r.fpsBossSheetV1(f.game.boss.archetype);
  const portrait = { complete: true, naturalWidth: sheet.width, naturalHeight: sheet.height, width: sheet.width, height: sheet.height };
  const assets = r.createEmptyHunterAssetBank(), images = [];
  assets.fpsEnemyViewsV1 = { [sheet.src]: portrait };
  const gradient = { addColorStop() {} };
  const context = new Proxy({ globalAlpha: 1, canvas: { width: 960, height: 600 } }, {
    get: (target, key) => key in target ? target[key] : key === "drawImage" ? image => images.push(image)
      : key === "measureText" ? () => ({ width: 10 }) : () => gradient });
  f.game.player.facing = facing;
  r.drawNativeHuntEnemyV1(context, f.game.boss, f.game, f.mission, assets, false, firstPerson, 0);
  return images.filter(image => image === portrait).length;
}

test("poursuivant : dessin d'origine, sans portrait de campagne ni rencontre proposée", () => {
  const f = fixture(r.createEnforcerPursuitHuntV5());
  f.game.phase = "target";
  Object.assign(f.game.boss, { active: true, alive: true });
  // The relay pursuer shares the archetype of a registered campaign boss.
  assert.ok(r.fpsBossSheetV1(f.game.boss.archetype), f.game.boss.archetype);
  assert.equal(paintedBoss(f), 1, "control: the campaign boss would use its portrait");
  assert.equal(paintedBoss(f, { firstPerson: false }), 0, "the top view never uses it");
  for (const marker of ["enforcerPursuitV5", "badBloodNativeV3"]) {
    f.game[marker] = {};
    for (const facing of [1, -1]) assert.equal(paintedBoss(f, { facing }), 0, marker);
    assert.equal(f.offer(), null, marker);
    delete f.game[marker];
  }
  const forge = fixture({ mission: r.warHeroActionMissionV116("Test") });
  forge.game.phase = "target";
  forge.game.boss.active = true;
  const card = forge.offer();
  assert.equal(card.id, "forge-duel");
  for (const marker of ["enforcerPursuitV5", "badBloodNativeV3"]) {
    forge.game[marker] = {};
    assert.equal(forge.offer(), null, marker);
    assert.equal(forge.start(card), null, marker + " refuses an older card");
    delete forge.game[marker];
  }
});

test("aucun acteur ajouté : une rencontre suit les adversaires de la mission sans les modifier", () => {
  const hosts = [
    ["forge", { mission: r.MISSION_BY_ID["volcano-bad-blood"] }],
    ["jungle", { mission: r.MISSION_BY_ID["jungle-vey"] }],
    ["glace", { mission: r.MISSION_BY_ID["ice-cryostalker"] }],
    ["descente", r.createQueenDescentActionV1({ seed: 7 })],
    ["corniche", "AME-P-M01"],
  ];
  for (const [name, host] of hosts) {
    const f = fixture(host), { game } = f;
    if (name !== "corniche") {
      game.phase = "target";
      Object.assign(game.boss, { active: true, alive: true });
      if (name === "descente") for (const enemy of game.enemies) enemy.alive = false;
      f.place(game.boss.x - 260);
    }
    const adversaries = () => JSON.stringify([game.enemies, game.boss]);
    const before = adversaries(), saved = JSON.stringify(r.captureCheckpoint(game));
    const expected = [...game.enemies, game.boss].filter(enemy => enemy.active && (enemy.alive || enemy.deathAnimation > 0)).map(enemy => enemy.id).sort();
    const visible = () => f.frame().actors.filter(actor => actor.hostile).map(actor => actor.id).sort();
    assert.deepEqual([...visible()], expected, name);
    const session = f.start();
    assert.equal(!!session, !["jungle", "glace"].includes(name), name);
    if (session) f.advance(session);
    assert.deepEqual([...visible()], expected, name);
    assert.equal(adversaries(), before, name + " keeps health, range and position");
    assert.equal(JSON.stringify(r.captureCheckpoint(game)), saved, name + " keeps its save");
  }
});

test("six traversals follow real sites and require each native receipt including the selected approach", () => {
  for (const [key, id, n] of [["AME-P-M02", "workshop-entry", 3], ["AME-P-M07", "statue-search", 2],
    ["AME-P-M08", "forge-supply", 2], ["AME-P-M09", "court-path", 1], ["AME-A-M01", "prison-relay", 3],
    ["AME-A-M05", "cage-escape", 2]]) {
    const f = fixture(key);
    assert.equal(r.nativeHuntFpsUnavailableV1(f.mission, f.level), null);
    const before = JSON.stringify(r.captureCheckpoint(f.game));
    let session = f.start();
    assert.equal(session?.id, id, key);
    assert.equal(session.mode, "mobile");
    assert.equal(JSON.stringify(r.captureCheckpoint(f.game)), before, "the route cannot advance a save");
    for (const [i, step] of f.level.authoredScene.objectives.slice(0, n).entries()) {
      // Remove threats with a clear radius as a native prior kill.
      for (const actor of f.game.enemies) if (actor.active) actor.alive = false;
      for (let j = step.sites.length - 1; j >= 0; j--) {
        const card = f.offer();
        f.operate(i + 1, j);
        assert.equal(f.start(card), null, "stale accepted prompt");
        session = f.advance(session);
        if (step.sitePolicy === "any") break;
      }
      assert.ok(f.game.completedObjectives.has(step.id), step.id);
    }
    assert.equal(session, "complete", key);
    assert.equal(f.game.completedObjectives.size, n);
  }
  for (const index of [0, 1, 2]) {
    const f = fixture("AME-P-M09"), session = f.start();
    f.operate(1, index);
    assert.equal(f.advance(session), "complete");
    assert.equal(f.game.authoredRuntimeV1.completedSiteIds.length, 1);
  }
});

test("nine native watches follow only the current hold, each of their thirteen sites and the host timer", () => {
  let watches = 0, sites = 0;
  for (const key of ["AME-P-M07", "AME-P-M09", "AME-A-M01", "AME-A-M02", "AME-A-M04", "AME-A-M05", "AME-A-M06", "AME-A-M07"]) {
    const f = fixture(key);
    const objectives = f.level.authoredScene.objectives;
    for (const [i, step] of objectives.entries()) {
      if (step.action !== "hold") { f.game.completedObjectives.add(step.id); continue; }
      watches++;
      f.place(300);
      let session = f.start();
      assert.equal(session?.id, "site-watch", step.id);
      assert.equal(session.mode, "mobile");
      for (const [j, site] of step.sites.entries()) {
        sites++;
        for (const enemy of f.game.enemies) enemy.alive = false;
        f.operate(i + 1, j);
        session = f.advance(session);
        assert.equal(session.mode, "fixed", site.id);
        const initial = session.progress;
        f.game.elapsed += 13;
        assert.equal(f.advance(session).progress, initial, "elapsed time alone never finishes a hold");
        for (let k = 0; k < Math.ceil(site.holdSeconds * 60) + 1; k++) f.tick();
        session = f.advance(session);
        if (j + 1 < step.sites.length) assert.equal(session.mode, "mobile", "release between posts");
      }
      assert.equal(session, "complete", step.id);
    }
  }
  assert.equal(watches, 9); assert.equal(sites, 13);
});

test("hostile behind a forge post restores movement and the dropped hold must be earned again", () => {
  const f = fixture("AME-A-M04");
  const [a, b, step] = f.level.authoredScene.objectives;
  f.game.completedObjectives.add(a.id); f.game.completedObjectives.add(b.id);
  for (const enemy of f.game.enemies) enemy.active = false;
  f.operate(3);
  const post = f.start();
  assert.equal(post.mode, "fixed");
  for (let i = 0; i < 80; i++) f.tick();
  assert.match(f.advance(post).progress, /3 s/);
  const enemy = f.game.enemies[0], site = step.sites[0];
  Object.assign(enemy, {active: true, x: site.x - enemy.width / 2 - 40, y: site.y - enemy.height});
  f.tick();
  const free = f.advance(post);
  assert.equal(free.mode, "mobile");
  assert.match(free.progress, /demi-tour/);
  assert.equal(f.game.authoredRuntimeV1.heldSeconds[site.id], 0);
  f.game.player.facing = -1;
  assert.equal(f.advance(free).mode, "fixed");
});

test("archive escort opens on its own first scan and offers the native forward relay", () => {
  const f = fixture("AME-P-M06");
  assert.equal(f.offer(), null);
  f.operate(1);
  f.convoy(.1);
  assert.ok(f.offer().blocked);
  const relay = f.frame().markers.find(m => m.label.startsWith("Relais "));
  assert.equal(relay.x, 1750);
  f.place(relay.x + 10);
  f.convoy(.1);
  assert.equal(f.start()?.id, "archive-relay");
});
