import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: `export * from "./app/game/systems/huntCourseV1.ts"; export { default as data } from "./app/game/data/huntCourseV1.json";
export { WORLD_BLUEPRINTS_BY_MISSION } from "./app/game/systems/worldBlueprints.ts";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, logLevel: "silent",
});
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const FLOOR = 624, DT = 0.05, HEIGHT = 116, WIDTH = 72;
const IDS = ["swamp-hydra", "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian"];
const at = (centerX, feetY = FLOOR, velocityX = 0) =>
  ({ x: centerX - WIDTH / 2, y: feetY - HEIGHT, width: WIDTH, height: HEIGHT, grounded: true, velocityX });
const input = (overrides = {}) => ({ deltaSeconds: DT, floorY: FLOOR, player: at(2_000), support: "soil", bossPhase: 0, quiet: false,
  scannedIds: [], scanComplete: false, recoverComplete: false, ...overrides });
/** Runs a hunt and keeps every step; `make` may read the previous state. */
function run(id, seconds, make, state = m.createHuntCourseStateV1(id)) {
  const steps = [];
  for (let tick = 0; tick < Math.round(seconds / DT); tick += 1) {
    const step = m.stepHuntCourseV1(state, input(make(tick * DT, state)));
    steps.push(step);
    state = step.state;
  }
  return steps;
}
const events = (steps) => steps.flatMap((step) => step.events.map((event) => event.id));

/** No active zone may appear before it was shown as a warning for the configured time. */
function assertWarned(steps, warnSeconds) {
  const warned = new Map();
  let active = 0;
  for (const { frame } of steps) {
    const live = new Set(frame.zones.map((zone) => zone.id));
    for (const id of warned.keys()) if (!live.has(id)) warned.delete(id);
    for (const zone of frame.zones) {
      if (zone.phase === "telegraph") warned.set(zone.id, (warned.get(zone.id) ?? 0) + DT);
      else { active += 1; assert.ok((warned.get(zone.id) ?? 0) >= warnSeconds - DT * 1.5, `${zone.id} sans avertissement`); }
    }
    if (frame.hits.length || frame.damagePerSecond) assert.ok(frame.zones.some((zone) => zone.phase === "active"));
  }
  assert.ok(active > 0, "le danger doit vraiment s'activer");
}

test("seules les chasses 4 à 8 ont un déroulé, et un état neuf est valide pour sa seule chasse", () => {
  assert.equal(m.createHuntCourseStateV1("jungle-vey"), null);
  assert.equal(m.isHuntCourseMissionV1("toString"), false);
  for (const id of IDS) {
    const state = m.createHuntCourseStateV1(id);
    assert.equal(m.isHuntCourseStateV1(state, id), true, id);
    for (const other of IDS) if (other !== id) assert.equal(m.isHuntCourseStateV1(state, other), false);
  }
});

test("Naraka : trois paliers tenus, chaque changement annoncé avant", () => {
  const { depths, cycle, warnSeconds } = m.data.course["swamp-hydra"];
  const steps = run("swamp-hydra", 48, () => ({ player: at(3_300) }));
  const channel = steps.map((step) => step.frame.water.find((strip) => strip.id === "tide-channel-west")?.depth ?? 0);
  for (const depth of Object.values(depths)) assert.ok(channel.filter((value) => value === depth).length > 40, `palier ${depth}`);
  assert.deepEqual(events(steps), ["tide-mid", "tide-high", "tide-mid", "tide-low"]);
  const first = steps.findIndex((step) => step.events.length);
  assert.ok(Math.abs(first * DT - (cycle[0].holdSeconds - warnSeconds)) < 0.15);
  assert.ok(channel.slice(0, first + 1).every((depth) => depth === 0), "rien ne monte avant l'annonce");
  assert.ok(steps.every((step) => step.frame.damagePerSecond === 0 && step.frame.hits.length === 0), "la marée ralentit, elle ne blesse pas");
});

test("Naraka : marée haute, les couronnes restent sèches et les plateformes basses sont couvertes", () => {
  const { depths, arena, channels } = m.data.course["swamp-hydra"];
  const world = m.WORLD_BLUEPRINTS_BY_MISSION["swamp-hydra"];
  const top = world.floorY - depths.high;
  for (const strip of [arena, ...channels]) {
    const ledges = world.platforms.filter((ledge) => ledge.x < strip.x + strip.width && ledge.x + ledge.width > strip.x);
    assert.ok(ledges.some((ledge) => ledge.y < top), `${strip.id} garde un refuge`);
    assert.ok(ledges.some((ledge) => ledge.y > top), `${strip.id} couvre un appui bas`);
  }
  const fight = run("swamp-hydra", 20, () => ({ bossPhase: 3, quiet: true, player: at(7_000) }));
  assert.equal(fight.at(-1).state.arenaDepth, depths.high);
  assert.ok(fight.at(-1).frame.movementMultiplier < 1);
  const crown = m.stepHuntCourseV1(fight.at(-1).state, input({ bossPhase: 3, player: at(7_000, 450) }));
  assert.equal(crown.frame.movementMultiplier, 1);
  const after = run("swamp-hydra", 20, () => ({ bossPhase: 0, player: at(7_000) }), fight.at(-1).state);
  assert.equal(after.at(-1).state.arenaDepth, depths.low, "l'arène se vide après le combat");
});

test("Serekh : courir sur le sable fait céder la dernière position entendue, la pierre et la pause non", () => {
  let x = 1_500;
  const runner = run("desert-sandmaw", 9, () => ({ support: "sand", player: at((x += 250 * DT), FLOOR, 250) }));
  assertWarned(runner, m.data.course["desert-sandmaw"].warnSeconds);
  assert.deepEqual(events(runner).slice(0, 2), ["sand-warning", "sand-collapse"]);
  assert.ok(runner.every((step) => step.frame.hits.length === 0), "qui continue sa route s'en sort");
  const trapped = run("desert-sandmaw", 9, () => ({ support: "sand", player: at(1_500, FLOOR, 250) }));
  assert.equal(trapped.flatMap((step) => step.frame.hits).length, 1, "un effondrement ne frappe qu'une fois");
  for (const calm of [{ support: "stone", player: at(1_500, FLOOR, 250) }, { support: "sand", player: at(1_500, FLOOR, 40) },
    { support: null, player: at(1_500, 400, 250) }, { support: "sand", quiet: true, player: at(1_500, FLOOR, 250) }])
    assert.ok(run("desert-sandmaw", 9, () => calm).every((step) => step.frame.zones.length === 0 && step.events.length === 0));
});

test("Serekh : quitter le sable après l'avertissement suffit", () => {
  const steps = run("desert-sandmaw", 9, (_, state) => state.collapse
    ? { support: "stone", player: at(1_500, 500, 0) } : { support: "sand", player: at(1_500, FLOOR, 250) });
  assert.ok(events(steps).includes("sand-collapse"));
  assert.ok(steps.every((step) => step.frame.hits.length === 0));
});

test("Pelagos : les lames se rapprochent à chaque étape, sont annoncées et passent sous les appuis du récif", () => {
  const low = run("ocean-leviathan", 60, () => ({ player: at(2_000) }));
  assertWarned(low, m.data.course["ocean-leviathan"].warnSeconds);
  const hits = low.flatMap((step) => step.frame.hits);
  assert.ok(hits.length >= 2 && hits.every((hit) => hit.pushX < 0));
  const count = (extra) => events(run("ocean-leviathan", 90, () => ({ player: at(2_000), ...extra }))).filter((id) => id === "swell-warning").length;
  const base = count({}), scanned = count({ scanComplete: true }), recovered = count({ scanComplete: true, recoverComplete: true });
  assert.ok(base < scanned && scanned < recovered, `${base} < ${scanned} < ${recovered}`);
  const world = m.WORLD_BLUEPRINTS_BY_MISSION["ocean-leviathan"];
  const highest = Math.max(...world.platforms.map((ledge) => ledge.y));
  assert.ok(run("ocean-leviathan", 60, () => ({ player: at(2_000, highest) })).every((step) => step.frame.hits.length === 0), "tout appui du récif est sûr");
  assert.deepEqual(events(run("ocean-leviathan", 60, () => ({ quiet: true }))), []);
});

test("Mycora : la même route deux fois de suite fleurit, une alternance jamais, et l'autre niveau reste libre", () => {
  const walk = (feet) => {
    let x = 1_500;
    return run("fungal-hivemind", 18, () => ({ support: "mycelium", player: at((x += 240 * DT), feet(x), 240) }));
  };
  const same = walk(() => FLOOR);
  assertWarned(same, m.data.course["fungal-hivemind"].warnSeconds);
  assert.ok(events(same).includes("memory-ground"));
  const alternate = walk((x) => (Math.floor(x / 1_400) % 2 ? FLOOR : 400));
  assert.deepEqual(events(alternate), []);
  for (const [route, safeFeet, risky] of [["ground", 400, FLOOR], ["canopy", FLOOR, 400]]) {
    const state = { ...m.createHuntCourseStateV1("fungal-hivemind"), sector: 2, routes: [route], bloom: { route, x: 3_200, age: 2.5 } };
    assert.equal(m.stepHuntCourseV1(state, input({ player: at(3_200, safeFeet) })).frame.damagePerSecond, 0, route);
    assert.ok(m.stepHuntCourseV1(state, input({ player: at(3_200, risky) })).frame.damagePerSecond > 0, route);
  }
});

test("Mycora : piétiner une frontière n'est pas une route, et la floraison finit toujours", () => {
  const dance = run("fungal-hivemind", 20, (time) => ({ player: at(2_800 + (Math.floor(time) % 2 ? 40 : -40)) }));
  assert.deepEqual(events(dance), []);
  const state = { ...m.createHuntCourseStateV1("fungal-hivemind"), sector: 2, bloom: { route: "ground", x: 3_200, age: 0 } };
  assert.equal(run("fungal-hivemind", 9, () => ({ player: at(3_200) }), state).at(-1).state.bloom, null);
});

test("Acheron : chaque stèle éteint une famille de dangers réellement posée dans la cité", () => {
  const kinds = new Set(m.WORLD_BLUEPRINTS_BY_MISSION["ruins-ancient-guardian"].hazards.map((hazard) => hazard.kind));
  const first = m.stepHuntCourseV1(m.createHuntCourseStateV1("ruins-ancient-guardian"), input({ scannedIds: ["trace-2"] }));
  assert.deepEqual(first.frame.silencedHazards, ["nanite-field"]);
  assert.equal(first.events.length, 1);
  const all = m.stepHuntCourseV1(first.state, input({ scannedIds: ["trace-1", "trace-2", "trace-3", "inconnue"] }));
  assert.equal(all.events.length, 2, "une stèle n'est annoncée qu'une fois");
  assert.deepEqual(new Set(all.frame.silencedHazards), kinds);
});

test("reprise : un état sauvé en cours de danger continue exactement à l'identique", () => {
  const scenes = {
    "swamp-hydra": () => ({ player: at(3_300) }),
    "desert-sandmaw": () => ({ support: "sand", player: at(1_500, FLOOR, 250) }),
    "ocean-leviathan": () => ({ player: at(2_000) }),
    "fungal-hivemind": (time) => ({ player: at(1_500 + time * 240, FLOOR, 240) }),
    "ruins-ancient-guardian": (time) => ({ scannedIds: time > 5 ? ["trace-1", "trace-2"] : ["trace-1"] }),
  };
  for (const id of IDS) {
    const whole = run(id, 24, scenes[id]);
    for (const cut of [7, 14.3, 20.5]) {
      const index = Math.round(cut / DT);
      const saved = JSON.parse(JSON.stringify(m.cloneHuntCourseStateV1(whole[index - 1].state)));
      assert.ok(m.isHuntCourseStateV1(saved, id), `${id} à ${cut} s`);
      const resumed = run(id, 24 - cut, (time) => scenes[id](time + index * DT), saved);
      assert.deepEqual(resumed.at(-1), whole.at(-1), id);
    }
  }
  const state = whole => whole.at(-1).state;
  const live = state(run("fungal-hivemind", 1, () => ({})));
  const copy = m.cloneHuntCourseStateV1(live);
  copy.dwell.ground = 99; copy.routes.push("canopy");
  assert.notDeepEqual(copy, live);
  assert.equal(live.routes.length, 0);
});

test("validation stricte : champ inconnu, absent, hors borne ou non fini est refusé", () => {
  const refuse = (id, patch) => assert.equal(m.isHuntCourseStateV1({ ...m.createHuntCourseStateV1(id), ...patch }, id), false, JSON.stringify(patch));
  for (const id of IDS) {
    refuse(id, { extra: 1 }); refuse(id, { version: 2 });
    assert.equal(m.isHuntCourseStateV1({ version: 1, missionId: id }, id), false);
  }
  for (const junk of [null, undefined, 3, "x", []]) assert.equal(m.isHuntCourseStateV1(junk, "swamp-hydra"), false);
  refuse("swamp-hydra", { clock: Number.NaN }); refuse("swamp-hydra", { arenaDepth: 500 });
  refuse("desert-sandmaw", { vibration: 2 }); refuse("desert-sandmaw", { collapse: { x: 1, age: 99, hit: false } });
  refuse("ocean-leviathan", { stage: 3 }); refuse("ocean-leviathan", { wave: { x: 1, age: 0 } });
  refuse("fungal-hivemind", { routes: ["ground", "ground", "ground", "ground"] }); refuse("fungal-hivemind", { routes: ["mer"] });
  refuse("ruins-ancient-guardian", { read: ["trace-1", "trace-1"] }); refuse("ruins-ancient-guardian", { read: ["toString"] });
});

test("un à-coup d'image ne saute jamais un avertissement", () => {
  let state = { ...m.createHuntCourseStateV1("desert-sandmaw"), vibration: 1, heardX: 1_500 };
  const scene = input({ deltaSeconds: 30, support: "sand", player: at(1_500, FLOOR, 250) });
  for (let step = 0; step < 5; step += 1) {
    const next = m.stepHuntCourseV1(state, scene);
    assert.equal(next.frame.hits.length, 0);
    state = next.state;
  }
  assert.equal(m.huntDangerDeltaV1(Number.NaN), 0);
  assert.equal(m.huntDangerDeltaV1(-1), 0);
});
