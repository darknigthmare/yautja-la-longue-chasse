import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const C = await homeworldSceneSsrV78().load("app/game/systems/warpContractsR2.ts");
const E = await homeworldSceneSsrV78().load("app/game/systems/warpEpochsV165.ts");

test("V215 : W-01 et W-02 ont des contrats rejouables", () => {
  assert.ok(C.isWarpContractBranch("W-01"));
  assert.ok(C.isWarpContractBranch("W-02"));
  for (const branch of ["W-01", "W-02"]) for (const serial of [1, 2, 3]) {
    const route = C.warpContractRoute({ branch, serial });
    assert.equal(route.posts.length, 2);
    assert.ok(route.posts.every(p => !route.blocks.some(b => b.x === p.x && b.lane === p.lane)));
  }
  assert.equal(C.nextWarpContractSerial(["trip:warp-trip-4:warp-contract-r2:W-01:1:start"], "W-01"), 2);
});

test("V215 : contrat ouvert après l'époque terminée et le trophée", () => {
  const trophy = { id: "t", name: "t", branchId: "W-02", year: 1629, ownerCreatedAt: "x", container: "vaisseau",
    circumstances: "Chasse personnelle dans la branche W-02 (1629), voyage warp-trip-7. Pas une chronique de film." };
  assert.equal(E.warpContractTrophyTripV215("W-02", { trophy, epochCompleted: true }), "warp-trip-7");
  assert.equal(E.warpContractTrophyTripV215("W-02", { trophy, epochCompleted: false }), null);
  assert.equal(E.warpContractTrophyTripV215("W-01", { trophy, epochCompleted: true, cliffW01: { tripId: "warp-trip-3" } }), "warp-trip-3");
  assert.equal(E.warpContractTrophyTripV215("W-01", { trophy: null, epochCompleted: true }), null);
});

test("V215 : un contrat W-01 se joue jusqu'au retour", () => {
  const run = { branch: "W-01", tripId: "warp-trip-4", serial: 1, orders: [] };
  const view = C.warpContractView(run);
  assert.equal(view.phase, "field");
  assert.ok(C.canPlayWarpContract(run, view, "forward") || C.canPlayWarpContract(run, view, "up"));
});
