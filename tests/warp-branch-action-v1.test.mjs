import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Warp W-01 → W-05 played in real time (V1). Real modules, no mock: the
// simulation is driven with scripted keyboard input and every emitted action is
// applied with the untouched button reducer; the result is compared with the
// same branch played through the button actions.
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/warpBranchActionV1';
export * as W from './app/game/systems/warpEpochsV165';
export { WARP_BRANCH_ENCOUNTERS, warpEncounterView } from './app/game/systems/warpBranchEncounterV165';
export { cliffView } from './app/game/systems/warpCliffW01';
export { defaultSave, normalizeSave, parseSaveImport, exportSave } from './app/game/save';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const W = m.W;
const DATA = m.WARP_BRANCH_ACTION_DATA_V1;
const OWNER = "2026-11-20T10:00:00.000Z";
const FULL = { blooded: true, personalShip: true, adjutant: true };
const ok = (update) => { assert.equal(update.accepted, true, update.message); return update.state; };
const FRAME = 1 / 30;

function ready(branch) {
  let s = W.createWarpEpochsV165(OWNER);
  s = ok(W.startWarpCommonQuestV165(s, FULL, "stabilite"));
  for (const c of W.WARP_COMPONENTS_V165) s = ok(W.verifyWarpComponentV165(s, c.id, "reparer"));
  s = ok(W.installWarpModuleV165(s, "marge"));
  return ok(W.departWarpV165(ok(W.selectWarpBranchV165(s, branch)), FULL));
}
const depart = (s) => ok(W.departWarpV165(s, FULL));
const idle = () => ({ ...m.WARP_ACTION_IDLE_V1 });

/**
 * Autopilot: walks to the first emitting target (or to a layer change), waits
 * for sweeps and the beam, crouches when needed and answers duels/fights with
 * `fight(view)`. Every emit is applied at once, like the panel does.
 */
function playRealtime(start, sceneId, { branch, route, fight, duel, maxSeconds = 240, onEmit } = {}) {
  let state = start;
  let scene = m.warpActionSceneFromStateV1(state, sceneId, branch);
  let sim = m.createWarpActionSimV1(scene);
  const actions = [];
  for (let frame = 0; frame < maxSeconds / FRAME; frame += 1) {
    const plan = m.warpActionPlanV1(scene, sim.layer);
    // The panel stops showing a branch scene once the trip has returned.
    if (plan.mode === "done" || !state.activeWarpTripId) break;
    const input = idle();
    if (plan.mode === "walk") {
      let target = plan.targets.find((t) => t.emit);
      if (sceneId === "fjord") {
        const wantLayer = scene.record ? "grotte" : route;
        if (sim.layer !== wantLayer) target = plan.targets.find((t) => t.layer === wantLayer);
      }
      assert.ok(target, `no target in ${sceneId}`);
      const crouchHazard = plan.hazards.some((h) => (h.crouchSafe || h.kind === "beam") && sim.x > h.from - 1 && sim.x < h.to + 1);
      const coverNeeded = sceneId === "plains" && target.id === "tracked" && Math.abs(sim.x - target.at) < 1;
      input.crouch = crouchHazard || coverNeeded;
      const dx = target.at - sim.x;
      if (Math.abs(dx) <= 0.2) {
        input[target.key] = true;
      } else {
        const dir = dx > 0 ? 1 : -1;
        const speed = input.crouch ? DATA.tuning.crouchSpeed : DATA.tuning.walkSpeed;
        const blocking = plan.hazards.find((h) => !(h.crouchSafe && input.crouch) &&
          (dir > 0 ? sim.x <= h.from && h.from - sim.x < 0.25 : sim.x >= h.to && sim.x - h.to < 0.25));
        let wait = false;
        if (blocking) {
          const cross = (blocking.to - blocking.from + 0.6) / speed;
          for (let t = 0; t <= cross; t += 0.05) if (m.warpActionHazardActiveV1(blocking, sim.t + t)) wait = true;
        }
        if (!wait) input[dir > 0 ? "right" : "left"] = true;
      }
    } else if (plan.mode === "duel") {
      if (duel) Object.assign(input, duel(plan, sim));
    } else if (plan.mode === "fight") {
      if (fight) Object.assign(input, fight(W.branchVisitV165(state, branch).branchEncounter, sim));
    } else if (plan.mode === "flight") {
      const want = m.WARP_FLIGHT_LANES_V1.indexOf(plan.lane);
      if (want < sim.flightLane) input.up = true; else if (want > sim.flightLane) input.down = true;
    }
    const step = m.stepWarpActionV1(sim, scene, input, FRAME);
    sim = step.sim;
    for (const emit of step.emits) {
      onEmit?.(emit, state);
      const update = m.applyWarpBranchActionV1(state, emit);
      assert.equal(update.accepted, true, `${JSON.stringify(emit)}: ${update.message}`);
      state = update.state;
      actions.push(emit);
    }
    scene = m.warpActionSceneFromStateV1(state, sceneId, branch);
  }
  return { state, actions, sim };
}
const buttons = (start, apply, list) => list.reduce((s, action) => ok(apply(s, action)), start);
const strip = (actions) => actions.map((emit) => emit.action ?? { retreat: true });

// Correct cliff answer / ideal encounter policy.
const duelRight = (plan) => ({ [{ cover: "guard", step: "dodge", strike: "attack" }[plan.threat]]: true });
function fightWell(branch, air) {
  return (record) => {
    const view = m.warpEncounterView(branch, record);
    if (view.warning) return { guard: true };
    if (view.lane === view.target) return { attack: true };
    const raise = view.target > view.lane;
    return air ? (raise ? { up: true } : { down: true }) : (raise ? { laneRight: true } : { laneLeft: true });
  };
}

test("data: tuning is complete and every hazard leaves its scene's posts free", () => {
  assert.equal(DATA.version, 1);
  for (const key of ["walkSpeed", "crouchSpeed", "maxFrameSeconds", "subStepSeconds", "pendingSeconds"]) assert.ok(DATA.tuning[key] > 0, key);
  const posts = { "fjord:quai": [4, 11], "fjord:falaise": [4, 12], "fortress:hall": [10, 14], "cliff:approach": [0, 4], survey: [0, 4, 11],
    "harbor:alerted": [0, 4, 9], "harbor:clear": [0, 4, 13], plains: [0, 4, 12], airfield: [0, 4, 8, 12, 18] };
  for (const [key, list] of Object.entries(DATA.hazards)) {
    for (const h of list) {
      assert.ok(h.from < h.to && h.activeFrom < h.activeTo && h.activeTo - h.activeFrom < 1, `${key}:${h.id}`);
      for (const at of posts[key]) assert.ok(at <= h.from - 0.45 || at >= h.to + 0.45, `${key}:${h.id} covers post ${at}`);
    }
  }
  const beam = DATA.hazards.airfield[0];
  const darkSeconds = (1 - beam.activeTo) * beam.periodSeconds;
  assert.ok(darkSeconds > (beam.to - beam.from) / DATA.tuning.crouchSpeed + 0.2, "the dark beat leaves time to cross crouched");
});

test("W-01 fjord (both routes): real-time emits the button actions and writes the same state", () => {
  for (const [route, at] of [["quai", 11], ["falaise", 12]]) {
    const start = ready("W-01");
    const live = playRealtime(start, "fjord", { route });
    assert.deepEqual(strip(live.actions).map((a) => a.kind), ["observe", "report"]);
    assert.equal(live.actions[0].action.route, route);
    const viaButtons = buttons(start, W.advanceWarpFjordW01, strip(live.actions));
    assert.deepEqual(live.state, viaButtons);
    // The exact button posts write the same register.
    const exact = buttons(start, W.advanceWarpFjordW01, [{ kind: "observe", route, at }, { kind: "report", route: "grotte", at: 0 }]);
    assert.deepEqual(W.branchVisitV165(live.state, "W-01").fjordW01, W.branchVisitV165(exact, "W-01").fjordW01);
    assert.equal(live.state.activeWarpTripId, null);
  }
});

test("W-01 fortress then cliff: same records, trophy and return as the buttons", () => {
  let s = ready("W-01");
  s = playRealtime(s, "fjord", { route: "falaise" }).state;
  s = depart(s);
  const fortress = playRealtime(s, "fortress");
  assert.deepEqual(strip(fortress.actions).map((a) => a.kind), ["sounded", "entered", "copied", "returned"]);
  assert.deepEqual(fortress.state, buttons(s, W.advanceWarpFortressW01, [
    { kind: "sounded", at: 4 }, { kind: "entered", at: 9 }, { kind: "copied", at: 14 }, { kind: "returned", at: 0 }]));
  const cliffStart = depart(fortress.state);
  const cliff = playRealtime(cliffStart, "cliff", { duel: duelRight });
  const visit = W.branchVisitV165(cliff.state, "W-01");
  assert.equal(m.cliffView(visit.cliffW01).phase, "complete");
  assert.equal(visit.trophy.id, "trophy-warp-w01-cliff");
  assert.deepEqual(cliff.state, buttons(cliffStart, W.advanceWarpCliffW01, strip(cliff.actions)));
  assert.equal(cliff.state.activeWarpTripId, null);
});

test("W-01 cliff: letting every telegraph lapse sends wrong answers, three errors force the retreat", () => {
  let s = ready("W-01");
  s = playRealtime(s, "fjord", { route: "quai" }).state;
  s = playRealtime(depart(s), "fortress").state;
  const start = depart(s);
  const idleDuel = playRealtime(start, "cliff", { duel: () => ({}) });
  const exchanges = strip(idleDuel.actions).filter((a) => a.kind === "exchange");
  assert.equal(exchanges.length, 3);
  assert.equal(strip(idleDuel.actions).at(-1).kind, "retreat");
  assert.equal(idleDuel.state.activeWarpTripId, null, "retreat goes through the reserved return");
  assert.equal(W.branchVisitV165(idleDuel.state, "W-01").trophy, null);
  assert.deepEqual(idleDuel.state, buttons(start, W.advanceWarpCliffW01, strip(idleDuel.actions)));
});

test("W-02 survey: marker, alcove and report as the button survey", () => {
  const start = ready("W-02");
  const live = playRealtime(start, "survey");
  assert.deepEqual(strip(live.actions).map((a) => a.kind), ["marker", "niche", "return"]);
  assert.deepEqual(live.state, buttons(start, W.advanceWarpSurveyR2, strip(live.actions)));
  assert.equal(live.state.firstSurveyR2.stage, "complete");
  assert.equal(live.state.firstSurveyR2.nicheVisited, true);
});

test("W-03 harbor (clear and echo-alerted) then the quay duel: same register and trophy as the buttons", () => {
  const start = ready("W-03");
  const live = playRealtime(start, "harbor");
  assert.deepEqual(live.state, buttons(start, W.advanceWarpHarborW03, [{ kind: "observed", at: 4 }, { kind: "copied", at: 13 }, { kind: "returned", at: 0 }]));
  const duelStart = depart(live.state);
  const duel = playRealtime(duelStart, "encounter", { branch: "W-03", fight: fightWell("W-03", false) });
  const visit = W.branchVisitV165(duel.state, "W-03");
  assert.equal(m.warpEncounterView("W-03", visit.branchEncounter).phase, "complete");
  assert.equal(visit.trophy.id, "trophy-warp-w03-plaque-chaloupe");
  const viaButtons = strip(duel.actions).reduce((s, a) => ok(W.advanceWarpBranchEncounterV165(s, "W-03", a)), duelStart);
  assert.deepEqual(duel.state, viaButtons);
  // Alerted harbor (W-02 echo): the copy post moves to the low pontoon (9).
  const alerted = { ...start, echoes: [{ id: "echo-test", fromBranchId: "W-02", toBranchId: "W-03", text: "t", effect: "e" }] };
  const watched = playRealtime(alerted, "harbor");
  assert.deepEqual(strip(watched.actions).map((a) => a.at), [4, 9, 0]);
  assert.equal(W.branchVisitV165(watched.state, "W-03").harborW03.alerted, true);
});

test("W-04 plains: the track is read crouched; standing at the post is refused locally, nothing emitted", () => {
  const start = ready("W-04");
  const live = playRealtime(start, "plains");
  assert.deepEqual(strip(live.actions), [{ kind: "observed", at: 4, crouched: false }, { kind: "tracked", at: 12, crouched: true }, { kind: "returned", at: 0, crouched: false }]);
  assert.deepEqual(live.state, buttons(start, W.advanceWarpPlainsW04, strip(live.actions)));
  // Standing up at the coulée: refused by the scene, like the disabled button.
  const observed = ok(W.advanceWarpPlainsW04(start, { kind: "observed", at: 4, crouched: false }));
  const scene = m.warpActionSceneFromStateV1(observed, "plains");
  const sim = { ...m.createWarpActionSimV1(scene), x: 12 };
  const step = m.stepWarpActionV1(sim, scene, { ...idle(), interact: true }, FRAME);
  assert.deepEqual(step.emits, []);
  assert.match(step.sim.flash.text, /Accroupis-toi/);
  const duelStart = depart(live.state);
  const duel = playRealtime(duelStart, "encounter", { branch: "W-04", fight: fightWell("W-04", false) });
  assert.equal(W.branchVisitV165(duel.state, "W-04").trophy.id, "trophy-warp-w04-pointe-lisiere");
  assert.deepEqual(duel.state, strip(duel.actions).reduce((s, a) => ok(W.advanceWarpBranchEncounterV165(s, "W-04", a)), duelStart));
});

test("W-05 airfield: beam, dial, three gates, landing and return; then the air duel — all as the buttons", () => {
  const start = ready("W-05");
  const live = playRealtime(start, "airfield", { maxSeconds: 400 });
  assert.deepEqual(strip(live.actions).map((a) => a.kind), ["observed", "powered", "logged", "launched", "cloud", "wake", "ridge", "landed", "returned"]);
  assert.equal(strip(live.actions)[2].dial, "anneau");
  assert.deepEqual(strip(live.actions).slice(4, 8).map((a) => a.lane), ["bas", "haut", "milieu", "bas"]);
  assert.deepEqual(live.state, buttons(start, W.advanceWarpAirfieldW05, strip(live.actions)));
  const duelStart = depart(live.state);
  const duel = playRealtime(duelStart, "encounter", { branch: "W-05", fight: fightWell("W-05", true) });
  assert.equal(W.branchVisitV165(duel.state, "W-05").trophy.id, "trophy-warp-w05-insigne-patrouille");
  assert.deepEqual(duel.state, strip(duel.actions).reduce((s, a) => ok(W.advanceWarpBranchEncounterV165(s, "W-05", a)), duelStart));
  // The saved game survives the real export/import validation (ledger checks included).
  const round = m.parseSaveImport(m.exportSave({ ...m.defaultSave(OWNER), warpEpochsV165: duel.state }));
  assert.deepEqual(round.save?.warpEpochsV165, duel.state);
});

test("W-05: crossing the lit beam standing is pushed back and never written", () => {
  const start = ready("W-05");
  let s = start;
  for (const a of [{ kind: "observed", at: 4 }, { kind: "powered", at: 8 }, { kind: "logged", at: 12, dial: "anneau" }]) s = ok(W.advanceWarpAirfieldW05(s, a));
  const scene = m.warpActionSceneFromStateV1(s, "airfield");
  let sim = m.createWarpActionSimV1(scene);
  assert.equal(sim.x, 12);
  for (let i = 0; i < 60; i += 1) sim = m.stepWarpActionV1(sim, scene, { ...idle(), right: true }, FRAME).sim;
  assert.ok(sim.spotted >= 1 && sim.x < 13.6, `pushed back (x=${sim.x})`);
  assert.equal(sim.emitted, 0);
});

test("encounter beats: an idle player is hit on warning beats and the duel ends in the retreat path", () => {
  let s = ready("W-03");
  s = playRealtime(s, "harbor").state;
  const start = depart(s);
  const live = playRealtime(start, "encounter", { branch: "W-03", fight: () => ({}) });
  const last = strip(live.actions).at(-1);
  assert.equal(last.retreat, true, "the retreat button path");
  assert.equal(live.state.activeWarpTripId, null);
  assert.equal(W.branchVisitV165(live.state, "W-03").trophy, null);
  const moves = strip(live.actions).filter((a) => a.kind === "move").map((a) => a.move);
  assert.ok(moves.includes("attack") && moves.includes("guard"));
  const expected = strip(live.actions).reduce((st, a) => a.retreat ? ok(W.returnFromWarpV165(st)) : ok(W.advanceWarpBranchEncounterV165(st, "W-03", a)), start);
  assert.deepEqual(live.state, expected);
});

test("a pending gesture is sent once: no double emit while the host has not persisted", () => {
  const start = ready("W-04");
  const scene = m.warpActionSceneFromStateV1(start, "plains");
  let sim = { ...m.createWarpActionSimV1(scene), x: 4 };
  const first = m.stepWarpActionV1(sim, scene, { ...idle(), interact: true }, FRAME);
  assert.equal(first.emits.length, 1);
  const second = m.stepWarpActionV1(first.sim, scene, { ...idle(), interact: true }, FRAME);
  assert.equal(second.emits.length, 0);
  // Large frame gaps are capped (2 fps headless): one step never moves more than maxFrameSeconds of walking.
  const far = m.stepWarpActionV1(m.createWarpActionSimV1(scene), scene, { ...idle(), right: true }, 10);
  assert.ok(far.sim.x <= DATA.tuning.walkSpeed * DATA.tuning.maxFrameSeconds + 1e-9);
});

test("panel wiring: chooser keeps the button scenes and lazy-loads the real-time hand-off", () => {
  const panel = readFileSync(new URL("../app/game/WarpEpochsPanelV165.tsx", import.meta.url), "utf8");
  const chooser = readFileSync(new URL("../app/game/WarpBranchActionChooserV1.tsx", import.meta.url), "utf8");
  for (const id of ["fjord", "fortress", "cliff", "survey", "harbor", "plains", "airfield", "encounter"]) assert.match(panel, new RegExp(`sceneId="${id}"`));
  assert.match(chooser, /lazy\(\(\) => import\("\.\/WarpBranchActionHandoffV1"\)\)/);
  assert.doesNotMatch(chooser, /from "react-dom/);
  const system = readFileSync(new URL("../app/game/systems/warpBranchActionV1.ts", import.meta.url), "utf8");
  assert.doesNotMatch(system, /Math\.random|Date\.now|performance\.now/);
});
