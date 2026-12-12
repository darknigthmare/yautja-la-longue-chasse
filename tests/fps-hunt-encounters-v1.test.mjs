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
    nativeHuntFpsUnavailableV1, nativeHuntFpsFrameV1, createEmptyHunterAssetBank, huntFpsOfferV1, startHuntFpsEncounterV1, stepHuntFpsEncounterV1 };
  export { defaultSave } from "./save";
  export { createAmengiNativeHuntV1 } from "./systems/amengiNativeHuntV1";
  export { createQueenDescentActionV1 } from "./systems/queenDescentActionV1";
  export { warHeroActionMissionV116 } from "./systems/clanWarHeroActionV116";`,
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

test("mapped Amengi doors admit both views without unlocking terrain or unrelated scenes", () => {
  for (const key of ["AME-P-M05","AME-P-M06","AME-P-M09","AME-A-M01","AME-A-M04","AME-A-M07","AME-A-M09"]) {
    const f=fixture(key);
    const parts=f.level.terrain.primitives;
    assert.equal(r.nativeHuntFpsUnavailableV1(f.mission,f.level),null,key);
    assert.ok(r.nativeHuntFpsUnavailableV1(f.mission,{...f.level,authoredScene:undefined}));
    assert.ok(r.nativeHuntFpsUnavailableV1(f.mission,{...f.level,terrain:{primitives:parts.slice(1)}}));
    const gate=parts.find(p=>p.kind==="sealed-door");
    f.place(gate.x-400);
    const before=JSON.stringify(f.game.customTerrainV1);
    const frame=f.frame();
    assert.ok(frame.actors.find(a=>a.id==="door:"+gate.id),key);
    assert.ok(frame.actors.find(a=>a.id==="plate:"+gate.plateId),key);
    assert.equal(JSON.stringify(f.game.customTerrainV1),before);
  }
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
