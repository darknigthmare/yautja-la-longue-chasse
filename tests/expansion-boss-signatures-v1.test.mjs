import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: `export * from "./app/game/systems/expansionBossSignaturesV1.ts"; export * from "./app/game/systems/huntSystems.ts";
export { default as data } from "./app/game/data/huntCourseV1.json"; export { WORLD_BLUEPRINTS_BY_MISSION } from "./app/game/systems/worldBlueprints.ts";`,
    resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, logLevel: "silent",
});
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const FLOOR = 624, DT = 0.05, ARENA = { x: 6_100, width: 1_700 };
const IDS = ["swamp-hydra", "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian"];
const LEDGE = { id: "fg-arena-cap", x: 6_840, y: 420, width: 360 };
const hunter = (centerX, feetY = FLOOR, velocityX = 0) => ({ x: centerX - 36, y: feetY - 116, width: 72, height: 116, velocityX });
const facts = (overrides = {}) => ({ floorY: FLOOR, arena: ARENA, boss: { x: 6_800, width: 180 }, player: hunter(6_400), playerInWater: false,
  playerOnSand: false, lineOfSight: true, support: "floor", busy: false, immobilized: false, ...overrides });
const input = (missionId, overrides = {}) => ({ ...facts(), missionId, deltaSeconds: DT, phaseIndex: 1, enteredPhase: false, attackId: null,
  pursuingDecoy: false, ...overrides });
function run(id, seconds, make, state = m.createExpansionBossSignatureV1(id)) {
  const steps = [];
  for (let tick = 0; tick < Math.round(seconds / DT); tick += 1) {
    const step = m.stepExpansionBossSignatureV1(state, input(id, make(tick * DT, state, tick)));
    steps.push(step);
    state = step.state;
  }
  return steps;
}
const events = (steps) => steps.flatMap((step) => step.frame.events.map((event) => event.id));
const hits = (steps) => steps.flatMap((step) => step.frame.hits);
/** Damage needs an active zone, and an active zone needs its full warning first. */
function assertWarned(steps, id, warnSeconds) {
  let warned = 0, active = 0;
  for (const { frame } of steps) {
    const zone = frame.zones.find((entry) => entry.id === id || entry.kind === id);
    if (!zone) { warned = 0; continue; }
    if (zone.phase === "telegraph") { warned += DT; assert.equal(frame.hits.some((hit) => hit.id === zone.id), false); }
    else { active += 1; assert.ok(warned >= warnSeconds - DT * 1.5, `${id} : ${warned.toFixed(2)} s`); }
  }
  assert.ok(active > 0, `${id} doit s'activer`);
}
const bossInput = (overrides = {}) => ({ deltaSeconds: 0.1, elapsedSeconds: 1, healthRatio: 1, distanceToPlayer: 300, lineOfSight: true,
  playerCloaked: false, playerOnHighGround: false, playerUsedRangedWeapon: false, playerUsedEnergyWeapon: false, bossHitPillar: false,
  disabledConsoleId: null, activeSupportCount: 0, ...overrides });

test("sans injection, le boss garde sa boucle : ni état ni image de signature", () => {
  for (const id of IDS) for (const healthRatio of [1, 0.5, 0.2]) {
    const step = m.stepBossMechanics({ ...m.createBossMechanicState(id), attackCooldownSeconds: 0 }, bossInput({ healthRatio }));
    assert.equal("signature" in step, false);
    assert.equal("signature" in step.state, false);
  }
});

test("injectée, la signature garde les effets de phase et rend son image, même pendant un leurre", () => {
  for (const id of IDS) {
    const signature = { step: m.stepExpansionBossSignatureV1, facts: facts() };
    const base = { ...m.createBossMechanicState(id), attackCooldownSeconds: 0 };
    const plain = m.stepBossMechanics(base, bossInput({ healthRatio: 0.55 }));
    const step = m.stepBossMechanics(base, bossInput({ healthRatio: 0.55, signature }));
    assert.deepEqual(step.effects, plain.effects, id);
    assert.ok(step.signature);
    assert.ok(m.isExpansionBossSignatureV1(step.state.signature, id));
    if (id === "fungal-hivemind" || id === "ruins-ancient-guardian") continue;
    const lured = m.stepBossMechanics(base, bossInput({ signature, heardAudioDecoys: [{ deviceId: "a", strength: 1, x: 1, y: 1 }] }));
    assert.ok(lured.signature && lured.state.audioDecoy && lured.state.signature, id);
  }
});

test("Hydre : trois secondes immobile dans l'eau, remous, puis surgissement", () => {
  const { ambush } = m.data.boss["swamp-hydra"];
  const waiting = run("swamp-hydra", 5, () => ({ playerInWater: true }));
  assertWarned(waiting, "ambush", ambush.warnSeconds);
  const first = waiting.findIndex((step) => step.frame.events.length);
  assert.ok(Math.abs(first * DT - ambush.stillSeconds) < 0.15);
  assert.equal(hits(waiting).length, 1);
  assert.ok(waiting.some((step) => step.frame.body?.x === 6_400), "le corps surgit sous le joueur");
  assert.deepEqual(events(run("swamp-hydra", 5, () => ({}))), [], "au sec, rien");
  assert.deepEqual(events(run("swamp-hydra", 5, () => ({ playerInWater: true, player: hunter(6_400, FLOOR, 200) }))), [], "en mouvement, rien");
  const dodge = run("swamp-hydra", 5, (_, state) => ({ playerInWater: true, player: hunter(state.action ? 6_700 : 6_400) }));
  assert.ok(events(dodge).includes("ambush"));
  assert.equal(hits(dodge).length, 0, "partir au premier remous suffit");
});

test("Hydre : la bile laisse une flaque de quatre secondes, annoncée, deux au plus", () => {
  const { bile } = m.data.boss["swamp-hydra"];
  const cast = (state) => m.registerExpansionBossAttackV1(state, { id: "hydra-spit", phaseIndex: 1, targetX: 6_400, targetY: FLOOR, floorY: FLOOR, metal: [] }).state;
  const start = cast(m.createExpansionBossSignatureV1("swamp-hydra"));
  const steps = run("swamp-hydra", 6, () => ({}), start);
  assertWarned(steps, "bile", bile.warnSeconds);
  const burning = steps.filter((step) => step.frame.damagePerSecond > 0).length * DT;
  assert.ok(Math.abs(burning - bile.activeSeconds) < 0.15, `${burning} s`);
  assert.equal(steps.at(-1).state.zones.length, 0);
  assert.ok(run("swamp-hydra", 6, () => ({ player: hunter(6_400, 540) }), start).every((step) => step.frame.damagePerSecond === 0), "un appui suffit");
  assert.equal(cast(cast(cast(m.createExpansionBossSignatureV1("swamp-hydra")))).zones.length, bile.maximum);
});

test("Sandmaw : la crête suit la dernière vibration à 172 px/s, jamais une position muette", () => {
  const { ridge } = m.data.boss["desert-sandmaw"];
  const deaf = run("desert-sandmaw", 6, (time) => ({ phaseIndex: 2, enteredPhase: time === 0 }));
  assert.deepEqual(events(deaf), [], "aucune vibration, aucune poursuite");
  const heard = run("desert-sandmaw", 8, (time) => time < 0.1
    ? { playerOnSand: true, player: hunter(6_400, FLOOR, 260), phaseIndex: 2, enteredPhase: time === 0 }
    : { player: hunter(7_300, 500), phaseIndex: 2 });
  assert.deepEqual(events(heard), ["ridge", "erupt"]);
  assertWarned(heard, "erupt", ridge.warnSeconds);
  assert.equal(hits(heard).length, 0, "la pierre protège");
  const travel = heard.filter((step) => step.state.action?.kind === "ridge").map((step) => step.state.action.x);
  for (let index = 1; index < travel.length; index += 1) assert.ok(Math.abs(travel[index] - travel[index - 1]) <= ridge.speed * DT + 1e-6);
  assert.ok(Math.abs(travel.at(-1) - 6_400) < 40);
  assert.equal(heard[20].frame.aimX, 6_400, "elle vise encore le bruit");
  const caught = run("desert-sandmaw", 8, (time) => ({ playerOnSand: true, player: hunter(6_400, FLOOR, 260), phaseIndex: 2, enteredPhase: time === 0 }));
  assert.equal(hits(caught).length, 1);
});

test("Léviathan : bond d'une fosse à l'autre, ombre au moins une seconde avant l'impact", () => {
  const { leap } = m.data.boss["ocean-leviathan"];
  assert.ok(leap.warnSeconds + leap.flightSeconds >= 1);
  for (const [bossX, ratio] of [[6_200, leap.pits[1]], [7_500, leap.pits[0]]]) {
    const pit = ARENA.x + ARENA.width * ratio;
    const steps = run("ocean-leviathan", 3, (time) => ({ boss: { x: bossX, width: 180 }, attackId: time === 0 ? "leviathan-breach" : null, player: hunter(pit) }));
    assertWarned(steps, "leap", leap.warnSeconds + leap.flightSeconds);
    assert.equal(hits(steps).length, 1);
    assert.ok(Math.max(...steps.map((step) => step.frame.body?.lift ?? 0)) > leap.lift * 0.95);
    const last = steps.findLast((step) => step.frame.body).frame.body;
    assert.ok(Math.abs(last.x - pit) < 1 && last.lift < 1, "il retombe au sol");
    assert.equal(hits(run("ocean-leviathan", 3, (time) => ({ boss: { x: bossX, width: 180 }, attackId: time === 0 ? "leviathan-breach" : null,
      player: hunter(ARENA.x + ARENA.width / 2) }))).length, 0, "le centre de l'arène est sûr");
  }
});

test("Léviathan : en phase 3 seulement, le sonar foudroie le métal le plus proche 1,2 s plus tard", () => {
  const world = m.WORLD_BLUEPRINTS_BY_MISSION["ocean-leviathan"];
  const metal = world.platforms.filter((ledge) => ledge.material === "metal" && ledge.x >= world.bossArena.x);
  assert.ok(metal.length >= 2);
  assert.ok(world.platforms.some((ledge) => ledge.material !== "metal" && ledge.x >= world.bossArena.x), "un appui hors métal reste");
  const cast = (phaseIndex, ledges = metal) => m.registerExpansionBossAttackV1(m.createExpansionBossSignatureV1("ocean-leviathan"),
    { id: "leviathan-sonar", phaseIndex, targetX: 6_900, targetY: 400, floorY: FLOOR, metal: ledges });
  assert.equal(cast(2).state.zones.length, 0);
  assert.equal(cast(3, []).state.zones.length, 0);
  const { state } = cast(3);
  assert.equal(state.zones[0].id, "oc-arena-mast");
  const on = run("ocean-leviathan", 2, () => ({ phaseIndex: 3, player: hunter(6_900, 400) }), state);
  assertWarned(on, "lightning", m.data.boss["ocean-leviathan"].lightning.warnSeconds);
  assert.equal(hits(on).length, 1);
  assert.equal(hits(run("ocean-leviathan", 2, () => ({ phaseIndex: 3, player: hunter(6_900) }), state)).length, 0, "le sol est sûr");
});

test("Cœur-Mère : l'appui repris deux fois fleurit ; le sol jamais, un autre appui non plus", () => {
  const hop = (supports) => (time, _state, tick) => ({ support: supports[Math.floor(tick / 8) % supports.length], player: hunter(7_000, 420) });
  const again = run("fungal-hivemind", 4, hop([LEDGE, null]));
  assertWarned(again, "bloom", m.data.boss["fungal-hivemind"].bloom.warnSeconds);
  assert.ok(again.some((step) => step.frame.damagePerSecond > 0));
  assert.deepEqual(events(run("fungal-hivemind", 8, hop(["floor", null]))), []);
  assert.deepEqual(events(run("fungal-hivemind", 8, hop([LEDGE, null, "floor", null]))), []);
  assert.deepEqual(events(run("fungal-hivemind", 8, () => ({ support: LEDGE }))), [], "rester n'est pas reprendre");
  const safe = run("fungal-hivemind", 4, (time, state, tick) => state.zones.length ? { player: hunter(7_000) } : hop([LEDGE, null])(time, state, tick));
  assert.ok(events(safe).includes("bloom") && safe.every((step) => step.frame.damagePerSecond === 0), "le sol reste sûr");
});

test("Cœur-Mère : voile en phase 3, progressif, intermittent et jamais total", () => {
  assert.ok(run("fungal-hivemind", 30, () => ({ phaseIndex: 2 })).every((step) => step.frame.veil === 0));
  const veils = run("fungal-hivemind", 30, () => ({ phaseIndex: 3 })).map((step) => step.frame.veil);
  assert.ok(Math.max(...veils) < 0.8 && Math.max(...veils) > 0.5);
  assert.ok(veils.filter((veil) => veil === 0).length > veils.length * 0.4);
  for (let index = 1; index < veils.length; index += 1) assert.ok(Math.abs(veils[index] - veils[index - 1]) < 0.06);
});

test("Gardien : la même arme trois fois de suite perd 40 % pendant dix secondes", () => {
  const { counter } = m.data.boss["ruins-ancient-guardian"];
  let state = m.createExpansionBossSignatureV1("ruins-ancient-guardian");
  const hit = (weapon) => { const next = m.registerExpansionBossHitV1(state, weapon); state = next.state; return next.events.length; };
  assert.deepEqual(["combistick", "combistick", "wristblades", "combistick", "combistick"].map(hit), [0, 0, 0, 0, 0], "varier suffit");
  assert.equal(hit("combistick"), 1);
  assert.equal(m.expansionBossResistanceV1(state, "combistick"), counter.damageMultiplier);
  assert.equal(m.expansionBossResistanceV1(state, "wristblades"), 1);
  assert.equal(hit("combistick"), 0);
  const steps = run("ruins-ancient-guardian", counter.seconds + 0.2, () => ({}), state);
  assert.equal(m.expansionBossResistanceV1(steps[Math.round((counter.seconds - 0.2) / DT)].state, "combistick"), counter.damageMultiplier);
  assert.equal(m.expansionBossResistanceV1(steps.at(-1).state, "combistick"), 1);
  assert.deepEqual(events(steps), ["counter-clear"]);
  assert.equal(m.expansionBossResistanceV1(undefined, "combistick"), 1);
});

test("Gardien : dès la phase 2, l'écho frappe la hauteur vue, changer de niveau l'évite", () => {
  const { echo } = m.data.boss["ruins-ancient-guardian"];
  assert.deepEqual(events(run("ruins-ancient-guardian", 5, () => ({ phaseIndex: 1 }))), []);
  assert.deepEqual(events(run("ruins-ancient-guardian", 5, () => ({ phaseIndex: 2, lineOfSight: false }))), [], "caché, il ne sait rien");
  const steps = run("ruins-ancient-guardian", 5, () => ({ phaseIndex: 2 }));
  assertWarned(steps, "echo", echo.warnSeconds);
  assert.equal(hits(steps).length, 1);
  for (const [before, after] of [[FLOOR, 440], [440, FLOOR]])
    assert.equal(hits(run("ruins-ancient-guardian", 5, (_, state) => ({ phaseIndex: 2, player: hunter(6_800, state.action ? after : before) }))).length, 0);
});

test("filet, attaque en cours ou leurre : aucune signature ne s'ouvre", () => {
  const scenes = {
    "swamp-hydra": { playerInWater: true },
    "desert-sandmaw": { playerOnSand: true, player: hunter(6_300, FLOOR, 260), phaseIndex: 2 },
    "ocean-leviathan": { attackId: "leviathan-breach" },
    "ruins-ancient-guardian": { phaseIndex: 2 },
  };
  for (const [id, scene] of Object.entries(scenes)) {
    assert.ok(run(id, 5, () => scene).some((step) => step.state.action), id);
    for (const block of [{ immobilized: true }, { busy: true }, { pursuingDecoy: true }])
      assert.ok(run(id, 5, () => ({ ...scene, ...block })).every((step) => !step.state.action), `${id} ${JSON.stringify(block)}`);
  }
});

test("reprise : sauvée au milieu d'un comportement, la suite est identique", () => {
  const scenes = {
    "swamp-hydra": () => ({ playerInWater: true }),
    "desert-sandmaw": (time) => ({ playerOnSand: true, player: hunter(6_300, FLOOR, 260), phaseIndex: 2, enteredPhase: time === 0 }),
    "ocean-leviathan": (time) => ({ attackId: Math.abs(time % 2) < 0.01 ? "leviathan-breach" : null }),
    "fungal-hivemind": (time) => ({ phaseIndex: 3, support: Math.floor(time * 2 + 1e-6) % 2 ? null : LEDGE, player: hunter(7_000, 420) }),
    "ruins-ancient-guardian": () => ({ phaseIndex: 3 }),
  };
  for (const id of IDS) {
    const whole = run(id, 12, scenes[id]);
    for (const step of whole) assert.ok(m.isExpansionBossSignatureV1(step.state, id), id);
    for (const index of [15, 66, 130]) {
      const saved = JSON.parse(JSON.stringify(m.cloneExpansionBossSignatureV1(whole[index - 1].state)));
      assert.deepEqual(run(id, 12 - index * DT, (time) => scenes[id](time + index * DT), saved).at(-1), whole.at(-1), id);
    }
  }
});

test("validation stricte de la signature sauvée", () => {
  const refuse = (id, patch) => assert.equal(m.isExpansionBossSignatureV1({ ...m.createExpansionBossSignatureV1(id), ...patch }, id), false, JSON.stringify(patch));
  const action = { kind: "ambush", x: 1, y: 1, toX: 1, age: 0, hit: false };
  assert.ok(m.isExpansionBossSignatureV1({ ...m.createExpansionBossSignatureV1("swamp-hydra"), action }, "swamp-hydra"));
  refuse("ocean-leviathan", { action });
  refuse("swamp-hydra", { action: { ...action, age: Number.POSITIVE_INFINITY } });
  refuse("swamp-hydra", { missionId: "ocean-leviathan" }); refuse("swamp-hydra", { extra: true });
  refuse("desert-sandmaw", { zones: [{ kind: "bile", id: "a", x: 1, y: 1, width: 10, age: 0, hit: false }] });
  refuse("ruins-ancient-guardian", { resisted: "combistick" }); refuse("ruins-ancient-guardian", { strikes: 9 });
  for (const junk of [null, undefined, [], "x"]) assert.equal(m.isExpansionBossSignatureV1(junk, "swamp-hydra"), false);
  assert.equal(m.isExpansionBossSignatureV1(m.createExpansionBossSignatureV1("swamp-hydra"), "jungle-vey"), false);
});
