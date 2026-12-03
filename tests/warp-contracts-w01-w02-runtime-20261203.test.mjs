import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const source = homeworldSceneSsrV78();
const warp = source.load("app/game/systems/warpEpochsV165.ts");
const contracts = source.load("app/game/systems/warpContractsR2.ts");
const fjord = source.load("app/game/systems/warpFjordW01.ts");
const fortress = source.load("app/game/systems/warpFortressW01.ts");
const cliff = source.load("app/game/systems/warpCliffW01.ts");
const realtime = source.load("app/game/systems/warpRealtimeV207.ts");
const saves = source.load("app/game/save.ts");
const devExercise = source.load("app/dev/exercise-fixtures.ts");
const menus = source.load("app/game/systems/mainMenuModesV81.ts");
const { MISSIONS } = source.load("app/game/data.ts");
const owner = "2026-12-03T08:00:00.000Z";
const access = { blooded: true, personalShip: true, adjutant: true };
const ok = result => { assert.equal(result.accepted && result.changed, true, result.message); return result.state; };

function ready(branch) {
  let state = ok(warp.startWarpCommonQuestV165(warp.createWarpEpochsV165(owner), access, "stabilite"));
  for (const { id } of warp.WARP_COMPONENTS_V165) state = ok(warp.verifyWarpComponentV165(state, id, "reparer"));
  state = ok(warp.installWarpModuleV165(state, "marge"));
  return ok(warp.selectWarpBranchV165(state, branch));
}

function roundtrip(state) {
  const imported = saves.parseSaveImport(saves.exportSave({ ...saves.defaultSave(owner), warpEpochsV165: state }));
  assert.ok(imported.save, imported.failure);
  assert.deepEqual(imported.save.warpEpochsV165, state);
  return imported.save.warpEpochsV165;
}

function firstFjord() {
  let state = ok(warp.departWarpV165(ready("W-01"), access));
  state = ok(warp.advanceWarpFjordW01(state, { kind: "observe", route: "quai", at: fjord.W01_FJORD_ROUTES.quai.checkpoint }));
  return ok(warp.advanceWarpFjordW01(state, { kind: "report", route: "grotte", at: 0 }));
}

function archiveW01() {
  let state = firstFjord();
  assert.equal(warp.warpContractAvailableV165(state, "W-01"), false, "A reconnaissance is not the epoch trophy.");
  state = ok(warp.departWarpV165(state, access));
  for (const [kind, at] of [
    ["sounded", fortress.W01_FORTRESS_TIDE_POST], ["entered", fortress.W01_FORTRESS_APPROACH.quai.gate],
    ["copied", fortress.W01_FORTRESS_TABLE], ["returned", 0],
  ]) state = ok(warp.advanceWarpFortressW01(state, { kind, at }));
  assert.equal(warp.warpContractAvailableV165(state, "W-01"), false, "A copied fortress register is not a trophy.");
  state = ok(warp.departWarpV165(state, access));
  const act = action => { state = ok(warp.advanceWarpCliffW01(state, action)); };
  act({ kind: "tracks", at: cliff.W01_CLIFF.tracks });
  act({ kind: "shelter", at: cliff.W01_CLIFF.wall, cover: "wall" });
  act({ kind: "duel", at: cliff.W01_CLIFF.duel });
  for (const response of ["cover", "strike", "step", "strike", "cover", "strike"])
    act({ kind: "exchange", at: cliff.W01_CLIFF.duel, response });
  act({ kind: "clasp", at: cliff.W01_CLIFF.clasp });
  assert.equal(warp.warpContractAvailableV165(state, "W-01"), false, "Taking the clasp does not archive it before returning.");
  assert.equal(warp.departWarpContractV165(state, access).accepted, false);
  act({ kind: "return", at: 0 });
  assert.equal(warp.warpContractTrophyTripV215("W-01", warp.branchVisitV165(state, "W-01")), "warp-trip-3");
  return roundtrip(state);
}

/** Explicit synthetic hunt-result fixture for reducer admission only.
 * It neither plays HuntCanvas nor marks the campaign mission catalogue complete. */
function syntheticW02Result() {
  const base = MISSIONS.find(mission => mission.id === warp.W02_HUNT_BASE_MISSION_ID_V165);
  assert.ok(base);
  const mission = warp.warpW02HuntMissionV165(base);
  return {
    outcome: "success", completedObjectiveIds: mission.objectives.map(objective => objective.id),
    kills: 6, trophyClaims: [{ id: "synthetic-w02-reducer-proof" }], completedAt: owner,
  };
}

function archiveW02() {
  let state = ok(warp.departWarpV165(ready("W-02"), access));
  state = ok(warp.resolveW02StepV165(state, "WARP-M16", "contourner"));
  state = ok(warp.resolveW02StepV165(state, "WARP-M17", "affronter"));
  assert.equal(warp.canLaunchW02HuntV165(state).allowed, true);
  assert.equal(warp.warpContractAvailableV165(state, "W-02"), false);
  state = ok(warp.applyW02HuntResultV165(state, syntheticW02Result(), false));
  assert.equal(warp.warpContractAvailableV165(state, "W-02"), false, "A trophy alone does not close the epoch.");
  state = ok(warp.resolveW02StepV165(state, "WARP-M18", "accepter-don"));
  assert.equal(warp.departWarpContractV165(state, access).accepted, false, "The original voyage must return first.");
  state = ok(warp.returnFromWarpV165(state));
  assert.equal(warp.warpContractTrophyTripV215("W-02", warp.branchVisitV165(state, "W-02")), "warp-trip-1");
  return roundtrip(state);
}

function solve(start) {
  const queue = [start], visited = new Set();
  for (const run of queue) for (const order of contracts.WARP_CONTRACT_ORDERS) {
    const next = contracts.advanceWarpContract(run, order);
    if (!next || next.view.phase === "retreat" || next.view.exposure !== 0) continue;
    const { x, lane, turn, covered, observations, phase } = next.view;
    if (phase === "complete") return next.run.orders.slice(start.orders.length);
    const key = [x, lane, turn % 3, covered, observations].join("/");
    if (visited.has(key)) continue;
    visited.add(key); queue.push(next.run);
  }
  throw new Error("No safe route: " + start.branch + "/" + start.serial);
}

function memoryDisk() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
}

for (const [branch, archive] of [["W-01", archiveW01], ["W-02", archiveW02]]) {
  test(branch + " requires its played epoch chain, preserves the trophy and persists three real contracts", () => {
    const before = ready(branch);
    assert.equal(warp.warpContractAvailableV165(before, branch), false);
    assert.equal(warp.departWarpContractV165(before, access).accepted, false);
    let state = archive();
    assert.equal(warp.warpContractAvailableV165(state, branch), true);
    for (const flag of ["blooded", "personalShip", "adjutant"])
      assert.equal(warp.departWarpContractV165(state, { ...access, [flag]: false }).accepted, false, flag);

    const otherBranch = branch === "W-01" ? "W-02" : "W-01";
    assert.equal(warp.warpContractAvailableV165(state, otherBranch), false, "The other epoch is not unlocked.");
    const originalVisit = structuredClone(warp.branchVisitV165(state, branch));
    const disk = memoryDisk();
    // The disk gate derives admission from this save, not the domain's injected access.
    // Reuse the explicitly synthetic dev eligibility, then play the real V161 ship acquisition.
    let admission = devExercise.prepareDevExercise(saves.defaultSave(owner), branch === "W-01" ? "dev-warp" : "dev-warp-w02");
    admission = playShipAcquisitionV161(source, admission);
    const seeded = saves.replaceSaveWithStatus({ ...admission, warpEpochsV165: state }, disk);
    assert.equal(seeded.persisted, true, seeded.failure);
    let save = saves.loadSave(disk);
    const originalProfile = structuredClone(save.profile);
    const originalInventory = structuredClone(save.inventory);
    const titles = new Set();
    function diskAccess() {
      return warp.warpAccessContextFromSaveV165(save, menus.mainMenuShipContextV81(save, disk));
    }
    assert.deepEqual(diskAccess(), access, "The same disk-backed admission as writeSaveWithStatus is present.");
    function persist(next) {
      assert.deepEqual(diskAccess(), access);
      assert.equal(warp.isWarpContractSuccessorV165(state, next, diskAccess), true);
      const written = saves.writeSaveWithStatus({ ...save, warpEpochsV165: next }, disk);
      assert.equal(written.persisted, true, written.failure);
      save = saves.loadSave(disk);
      assert.deepEqual(save.warpEpochsV165, next);
      state = save.warpEpochsV165;
    }

    for (let serial = 1; serial <= 3; serial++) {
      const initial = state;
      const departure = ok(warp.departWarpContractV165(state, access));
      assert.equal(warp.isWarpContractSuccessorV165(state, departure, () => ({ ...access, adjutant: false })), false);
      persist(departure);
      assert.equal(state.contractsR2.active.serial, serial);
      assert.equal(state.warpReturnReservation, "reservee");
      assert.equal(warp.advanceWarpContractV165(state, "inspect").accepted, false);
      assert.equal(warp.advanceWarpContractV165(state, "return").accepted, false);
      assert.equal(warp.selectWarpBranchV165(state, otherBranch).accepted, false);
      assert.equal(warp.departWarpContractV165(state, access).accepted, false);
      titles.add(contracts.warpContractRoute(state.contractsR2.active).title);
      const plan = solve(state.contractsR2.active);
      for (const order of plan) {
        const previous = state;
        const next = ok(warp.advanceWarpContractV165(state, order));
        persist(next);
        if (order === "return") {
          assert.equal(warp.advanceWarpContractV165(next, "return").accepted, false);
          assert.equal(saves.writeSaveWithStatus({ ...save, warpEpochsV165: previous }, disk).persisted, false, "An old active run cannot replace its archived return.");
        }
      }
      assert.equal(state.contractsR2.active, null);
      assert.equal(state.contractsR2.reports.length, serial);
      assert.equal(state.activeWarpTripId, null);
      assert.equal(state.warpReturnReservation, "utilisee");
      assert.equal(warp.isWarpContractSuccessorV165(initial, state, () => access), false, "A complete report cannot skip its played orders.");
      roundtrip(state);
    }
    assert.equal(titles.size, 3);
    const again = ok(warp.departWarpContractV165(state, access));
    persist(again);
    persist(ok(warp.advanceWarpContractV165(state, "forward")));
    const aborted = ok(warp.returnFromWarpV165(state));
    persist(aborted);
    assert.equal(state.contractsR2.reports.length, 3);
    persist(ok(warp.departWarpContractV165(state, access)));
    assert.equal(state.contractsR2.active.serial, 5);
    persist(ok(warp.returnFromWarpV165(state)));
    assert.deepEqual(warp.branchVisitV165(state, branch).trophy, originalVisit.trophy);
    assert.deepEqual(warp.branchVisitV165(state, branch).takenObjectIds, originalVisit.takenObjectIds);
    assert.deepEqual(warp.branchVisitV165(state, branch).deadIds, originalVisit.deadIds);
    assert.deepEqual(save.profile, originalProfile);
    assert.deepEqual(save.inventory, originalInventory);

    const altered = structuredClone(state);
    altered.contractsR2.reports[0].orders = ["return"];
    assert.equal(warp.normalizeWarpEpochsV165(altered, owner), null);
    const missing = structuredClone(state);
    const report = missing.contractsR2.reports[0];
    missing.consumedEventIds = missing.consumedEventIds.filter(id => id !== contracts.warpContractEvent(report, "report"));
    assert.equal(warp.normalizeWarpEpochsV165(missing, owner), null);
  });
}

test("V207: every source obstacle blocks both directions and the jump permits the same crossing", () => {
  for (const [key, terrain] of Object.entries(realtime.WARP_TERRAIN_V207)) {
    for (const obstacle of terrain.obstacles) {
      assert.equal(realtime.warpStepBlockedV207(key, obstacle.cell - 1, obstacle.cell, false)?.cell, obstacle.cell);
      assert.equal(realtime.warpStepBlockedV207(key, obstacle.cell, obstacle.cell - 1, false)?.cell, obstacle.cell);
      assert.equal(realtime.warpStepBlockedV207(key, obstacle.cell - 1, obstacle.cell, true), null);
      assert.equal(realtime.warpStepBlockedV207(key, obstacle.cell, obstacle.cell - 1, true), null);
    }
    assert.equal(realtime.warpStepBlockedV207(key, 0, 0, false), null);
  }
});

test("V207: injected clocks preserve period, sight direction, crouching and decay without a timer mock", () => {
  for (const [key, terrain] of Object.entries(realtime.WARP_TERRAIN_V207)) {
    for (const sentry of terrain.sentries) {
      assert.deepEqual(realtime.warpSentryPoseV207(sentry, 0), realtime.warpSentryPoseV207(sentry, sentry.period));
      assert.deepEqual(realtime.warpSentryPoseV207(sentry, -sentry.period / 4), realtime.warpSentryPoseV207(sentry, sentry.period * 3 / 4));
      for (const time of [0, sentry.period / 4, sentry.period / 2, sentry.period * 3 / 4]) {
        const pose = realtime.warpSentryPoseV207(sentry, time);
        assert.equal(realtime.warpSentrySeesV207(sentry, time, pose.x + pose.facing * sentry.sight / 2), true);
        assert.equal(realtime.warpSentrySeesV207(sentry, time, pose.x - pose.facing * .01), false);
        assert.equal(realtime.warpSentrySeesV207(sentry, time, pose.x + pose.facing * (sentry.sight + .01)), false);
      }
      let standing = 0, crouched = 0;
      for (let index = 0; index < 4; index++) {
        standing = realtime.warpAlertStepV207(key, standing, 0, .3, sentry.from + .5, false).alert;
        crouched = realtime.warpAlertStepV207(key, crouched, 0, .3, sentry.from + .5, true).alert;
      }
      assert.equal(standing, 1);
      assert.equal(crouched, .5);
      assert.equal(realtime.warpAlertStepV207(key, standing, 0, 1.2, 0, false).alert, 0);
      assert.equal(realtime.warpAlertStepV207(key, crouched, 0, 0, 0, false).alert, crouched);
    }
  }
  assert.equal(realtime.warpFallbackCellV207(1), 0);
  assert.equal(realtime.warpFallbackCellV207(9), 6);
});
