import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const q = homeworldSceneSsrV78();
const {
  createPitTeamRound: start,
  stepPitTeamRound: step,
  TEAM_RULES,
  assistFighter
} = q.load("app/game/systems/pitTeamV209.ts");
const {
  PIT_FIGHTERS
} = q.load("app/game/systems/pitCombat.ts");
const blank = [{}, {}],
  pass = (r, n) => {
    for (let i = 0; i < n; i++) r = step(r, blank);
    return r;
  };
function close(r) {
  r.combat.fighters[0].x = 440;
  r.combat.fighters[1].x = 507;
  return r;
}
test("compatible authored pairs have two independent body kits, life and Traque", () => {
  const r = start(1, true);
  assert.deepEqual(Array.from(r.combat.fighters, f => f.definitionId), ["celtic", "tracker"]);
  r.combat.fighters[0].health = 299;
  r.combat.fighters[0].traque = 345;
  const swapped = step(r, blank, ["RELAIS", null]);
  assert.equal(swapped.combat.fighters[0].definitionId, "scar");
  assert.equal(swapped.combat.fighters[0].traque, 0);
  assert.equal(swapped.sides[0].reserve.health, 299);
  assert.equal(swapped.sides[0].reserve.traque, 345);
  assert.equal(swapped.sides[0].meter, 30);
  assert.equal(r.sides[0].meter, 50);
  const again = step(swapped, blank, ["RELAIS", null]);
  assert.equal(again.sides[0].meter, 30);
});
test("support is reserved once and resolves one physical hit followed by exit and cooldown", () => {
  let r = close(start()),
    seen = new Set(),
    hp = r.combat.fighters[1].health;
  r = step(r, blank, ["ASSISTANCE", null]);
  assert.equal(r.sides[0].meter, 25);
  for (let i = 0; i < 220; i++) {
    seen.add(r.sides[0].phase);
    r = step(r, blank, [i === 4 ? "RELAIS" : null, null]);
  }
  assert.equal(r.combat.fighters[0].definitionId, "tracker");
  assert.ok(r.combat.fighters[1].health < hp);
  assert.equal(r.sides[0].meter, 25);
  for (const phase of ["arrivee", "intervention", "sortie", "indisponible", "disponible"]) assert.ok(seen.has(phase), phase);
});
test("an out-of-range assist whiffs and an actual guard reduces its damage", () => {
  const far = start(),
    hp = far.combat.fighters[1].health;
  assert.equal(pass(step(far, blank, ["ASSISTANCE", null]), 100).combat.fighters[1].health, hp);
  let r = close(start());
  r = step(r, [{}, {
    guardHigh: true
  }], ["ASSISTANCE", null]);
  for (let i = 0; i < 80; i++) r = step(r, [{}, {
    guardHigh: true
  }]);
  assert.ok(hp - r.combat.fighters[1].health < PIT_FIGHTERS.falconer.attacks.light.damage * .65);
});
test("native opponent hitboxes interrupt the assisting reserve and repeated hits can knock it out", () => {
  for (const survives of [true, false]) {
    let r = close(start());
    r = step(r, blank, ["ASSISTANCE", null]);
    if (!survives) r.sides[0].reserve.health = 1;
    r.sides[0].remaining = 1;
    r = step(r, blank);
    const actor = assistFighter(r, 0);
    r.combat.fighters[1].x = actor.x + 48;
    r.combat.fighters[1].facing = -1;
    r.combat.fighters[1].action = {
      kind: "attack",
      attack: "heavy",
      frame: PIT_FIGHTERS.scar.attacks.heavy.startup,
      connected: false
    };
    r.combat.fighters[1].phase = "active";
    r = step(r, blank);
    if (survives) {
      assert.equal(r.sides[0].phase, "touche");
      assert.ok(r.sides[0].reserve.health > 0);
      assert.equal(step(r, blank, ["RELAIS", null]).sides[0].meter, 25);
      continue;
    }
    assert.equal(r.sides[0].phase, "ko");
    assert.equal(r.sides[0].reserve.health, 0);
    assert.equal(assistFighter(r, 0), null);
    assert.equal(step(r, blank, ["RELAIS", null]).sides[0].meter, 25);
  }
});
test("free KO relay, double elimination, refusal without debit and hitstop share the round clock", () => {
  let r = start();
  r.combat.fighters[0].health = 0;
  r.sides[0].meter = 0;
  r = step(r, blank);
  assert.equal(r.combat.fighters[0].definitionId, "falconer");
  assert.equal(r.sides[0].phase, "ko");
  assert.equal(r.outcome, null);
  r.combat.fighters[0].health = 0;
  r = step(r, blank);
  assert.equal(r.outcome, 1);
  assert.equal(step(r, blank), r);
  let t = start();
  t.sides[0].meter = 10;
  t = step(t, blank, ["ASSISTANCE", null]);
  assert.equal(t.sides[0].phase, "disponible");
  assert.equal(t.sides[0].meter, 10);
  t.stop = 3;
  const before = t.combat.frame;
  assert.equal(pass(t, 3).combat.frame, before);
  const draw = start();
  for (const side of [0, 1]) {
    draw.combat.fighters[side].health = 0;
    draw.sides[side].reserve.health = 0;
  }
  assert.equal(step(draw, blank).outcome, "draw");
  assert.equal(TEAM_RULES.version, 1);
});
test("solo assistance disables tag without charging and ends on active KO; tag forbids assistance", () => {
  let a = start(0, false, "assist");
  a = step(a, blank, ["RELAIS", null]);
  assert.equal(a.sides[0].meter, 50);
  assert.equal(a.combat.fighters[0].definitionId, "tracker");
  a.combat.fighters[0].health = 0;
  a = step(a, blank);
  assert.equal(a.outcome, 1);
  assert.ok(a.sides[0].reserve.health > 0);
  let t = start(1, false, "tag");
  t = step(t, blank, ["ASSISTANCE", null]);
  assert.equal(t.sides[0].meter, 50);
  assert.equal(t.sides[0].phase, "disponible");
  t.combat.fighters[0].health = 0;
  t = step(t, blank);
  assert.equal(t.outcome, null);
  assert.equal(t.combat.fighters[0].definitionId, "celtic");
  assert.equal(t.sides[0].meter, 50);
});
test("actual point-blank strikes build the shared meter on hit and on block, capped independently from Traque", () => {
  for (const [guarded, startMeter, expected] of [[false, 50, 60], [true, 50, 54], [false, 96, 100]]) {
    let r = close(start());
    r.sides[0].meter = startMeter;
    r.combat.fighters[0].traque = 320;
    for (let tick = 0; tick < 45; tick++) r = step(r, [{
      attack: tick === 0 ? "light" : undefined
    }, guarded ? {
      guardHigh: true
    } : {}]);
    assert.equal(r.sides[0].meter, expected);
    assert.equal(r.sides[1].meter, 50);
    assert.notEqual(r.combat.fighters[0].traque, r.sides[0].meter);
  }
});

test("the team lobby requires both reserves and scans again before a loaded round starts", async () => {
  // Run the component's own loader and launch callback, as in the solo UI guard tests.
  const source = await readFile(new URL("../app/game/PitTeamArenaV209.tsx", import.meta.url), "utf8");
  const tree = ts.createSourceFile("PitTeamArenaV209.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const functions = new Map();
  let rosterDeclaration;
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name) functions.set(node.name.text, node);
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === "teamFighters") rosterDeclaration = node;
    ts.forEachChild(node, visit);
  }
  visit(tree);
  const model = q.load("app/game/systems/pitTeamV209.ts");
  const runtime = q.load("app/game/systems/pitDlcRuntime.ts");
  const { PIT_ARENA } = q.load("app/game/systems/pitCombat.ts");
  const ids = model.PIT_TEAM_PAIRS.flat().map(id => "pit-" + id);
  const installation = new Map(ids.map(id => [id, "installed"]));
  let scans = 0;
  async function fetchInstalled(url, options) {
    if (url.endsWith("/status.json")) {
      scans++;
      return Response.json({ schemaVersion: 1, packs: [...installation].map(([id, status]) => ({id, status})) });
    }
    if (options.method === 'HEAD') {
      const id = url.split('/')[4];
      assert(ids.includes(id));
      const manifest = JSON.parse(await readFile(new URL('../public/game/dlc/the-pit/' + id + '/manifest.json', import.meta.url), 'utf8'));
      const panorama = manifest.files.find(file => file.path === 'assets/stages/panorama.png');
      return new Response(null, { headers: { 'content-length': String(panorama.size) } });
    }
    const id = url.split("/").at(-2);
    assert.ok(ids.includes(id) && url.endsWith("/manifest.json"), url);
    return new Response(await readFile(new URL("../public/game/dlc/the-pit/" + id + "/manifest.json", import.meta.url)));
  }

  let artLoads = 0;
  let error, running = false, currentRound;
  const controller = new AbortController();
  const env = {
    PIT_TEAM_PAIRS: model.PIT_TEAM_PAIRS, PIT_ARENA, controller, options: { signal: controller.signal },
    refreshPitDlc: () => runtime.refreshPitDlc(fetchInstalled), getPitDlcBlockReason: runtime.getPitDlcBlockReason,
    createPitTeamRound: model.createPitTeamRound, pair: 0, reverse: false, profile: "hybrid",
    attempt: 0, setArtLoad: value => { env.art = value.bank; error = value.error; },
    activeLoad: {current: controller}, pendingStart: {current: false}, refs: {current: {}}, art: null,
    loadPitCombatBitmapArt: async () => { artLoads++; return {}; },
    loadPitArenaArt: async () => ({}), loadPitCompanionArt: async () => ({}), loadPitFalconerDroneArt: async () => ({}),
    getPitCombatBitmapFighterArtStatus: () => "sprite-sheet-animation",
    setArt: value => { env.art = value; }, setError: value => { error = value; },
    clear() {}, setCheckingStart() {}, setPaused() {}, setSnap: value => { currentRound = value; },
    setRun: value => { running = value; },
  };
  assert.ok(rosterDeclaration, "component declares the fighters for both teams");
  const declarations = ["checkTeamPacks", "load", "launch"].map(name => {
    assert.ok(functions.has(name), "missing team callback " + name);
    return functions.get(name).getText(tree);
  });
  const js = ts.transpileModule("const " + rosterDeclaration.getText(tree) + ";\n" + declarations.join("\n"), {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None},
  }).outputText;
  const { load, launch } = runInNewContext(js + "\n;({ load, launch })", env);

  installation.set("pit-falconer", "missing");
  await load();
  assert.match(error, /Falconer/);
  assert.equal(artLoads, 0, "the player's missing reserve blocks art and team selection");

  installation.set("pit-falconer", "installed");
  await load();
  assert.ok(env.art);
  installation.set("pit-celtic", "invalid");
  await launch();
  assert.equal(scans, 3, "launch rescan follows both lobby scans");
  assert.match(error, /Celtic/);
  assert.equal(env.art, null);
  assert.equal(running, false, "the opponent's invalid reserve blocks the round");
  assert.equal(currentRound, undefined);

  installation.set("pit-celtic", "installed");
  await load();
  await launch();
  assert.equal(scans, 5);
  assert.equal(running, true);
  assert.equal(currentRound.sides[0].reserve.definitionId, "falconer");
  assert.equal(currentRound.sides[1].reserve.definitionId, "celtic");
});
