import assert from "node:assert/strict";
import test from "node:test";
import { biomaskCampaignHuntV2 as r, campaignHuntFixtureV2 as fixture, freshCampaignV2 } from "./helpers/biomask-campaign-hunt-v2.mjs";

const clone = value => JSON.parse(JSON.stringify(value));
function settle(f, sequence = 1, outcome = "abandoned") {
  const result = r.settleCampaignBiomaskV2(f.save, f.configuration, f.result(outcome), sequence);
  assert(result.ok, result.message);
  return { ...f.save, biomaskCampaignV2: result.state };
}
function checkpoint(f, sequence) {
  const snapshot = f.snapshot(); assert(snapshot);
  const recorded = r.recordCampaignBiomaskCheckpointV2(f.save, f.configuration, snapshot, sequence);
  assert(recorded.ok, recorded.message);
  f.save = { ...f.save, biomaskCampaignV2: recorded.state };
  return snapshot;
}
function recover(f) {
  const p = f.state.player, ground = p.biomaskV1.ground;
  p.x = ground.x - p.width / 2; p.y = ground.y - p.height;
  assert.equal(f.command("recover"), true); f.advance(1);
}

test("real HuntCanvas head damage survives its report, the campaign ledger and the next sortie", () => {
  const f = fixture(); f.hit(12);
  assert.equal(f.state.player.biomaskV1.condition, 70);
  const saved = settle(f);
  const next = fixture(clone(saved), "campaign-mask:2");
  assert.equal(next.state.player.biomaskV1.condition, 70);
  assert.equal(next.state.player.maskOn, true);
  assert.equal(next.flight.maskId, f.flight.maskId);
});

test("a suspended ground mask remains recoverable, while an abandoned ground mask is unavailable next mission", () => {
  const f = fixture(); f.hit(8); assert(f.command("drop")); f.advance(2);
  const snapshot = checkpoint(f, 1);
  assert.equal(f.save.biomaskCampaignV2.pieces[0].disposition, "carried", "active sortie is not yet a loss");
  assert.equal(f.save.biomaskCampaignV2.activeSortie.latest.runtime.location, "ground");
  const decoded = r.deserializeActiveHuntCheckpoint(clone(snapshot)); assert(decoded);
  const restored = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(restored.player.biomaskV1.ground, f.state.player.biomaskV1.ground);
  const saved = settle(f, 2);
  assert.equal(saved.biomaskCampaignV2.pieces[0].disposition, "lost");
  const next = fixture(saved, "campaign-mask:2");
  assert.equal(next.state.player.biomaskV1, null);
  assert.equal(next.state.player.maskOn, false);
  assert.equal(next.command("equip"), false);
});

test("a recovered broken shell stays broken at mission change and cannot be worn", () => {
  const f = fixture(); f.hit(24); f.hit(24); f.advance(2);
  assert.equal(f.state.player.biomaskV1.condition, 0);
  assert.equal(f.state.player.biomaskV1.location, "ground");
  recover(f);
  const saved = settle(f);
  assert.equal(saved.biomaskCampaignV2.pieces[0].disposition, "carried");
  const next = fixture(saved, "campaign-mask:2");
  assert.equal(next.state.player.biomaskV1.condition, 0);
  assert.equal(next.state.player.biomaskV1.location, "stowed");
  assert.equal(next.state.player.maskOn, false);
  assert.equal(next.command("equip"), false);
});

test("disconnect phase resumes through the actual native serializer without rebooting the mask", () => {
  const f = fixture(); assert(f.command("remove")); f.advance(.5);
  const snapshot = checkpoint(f, 3);
  const save = clone(f.save), config = clone(f.configuration);
  assert(r.readCampaignBiomaskFlightV2(save, config).ok);
  const decoded = r.deserializeActiveHuntCheckpoint(clone(snapshot)); assert(decoded);
  const resumed = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(resumed.player.maskOn, false);
  assert.equal(resumed.player.biomaskV1.location, "worn");
  assert.equal(resumed.player.biomaskV1.operation.elapsed, .5);
  assert.equal(r.recordCampaignBiomaskCheckpointV2(save, config, snapshot, 3).repeated, true);
});

test("checkpoint ownership, checksum and lower durability all remain enforced at the campaign bridge", () => {
  const f = fixture(), old = f.snapshot(); f.hit(24); const worn = checkpoint(f, 2);
  assert.equal(r.recordCampaignBiomaskCheckpointV2(f.save, f.configuration, old, 1).ok, false);
  assert.equal(r.recordCampaignBiomaskCheckpointV2(f.save, f.configuration, old, 3).ok, false, "new sequence cannot heal");
  const corrupt = clone(worn); corrupt.checkpoint.player.biomaskV1.condition = 100;
  assert.equal(r.recordCampaignBiomaskCheckpointV2(f.save, f.configuration, corrupt, 3).ok, false);
  const foreign = clone(worn); foreign.checkpoint.biomaskFlightV2.lease.runId = "other";
  foreign.checksum = r.activeHuntSnapshotChecksum(JSON.stringify(foreign.checkpoint));
  assert.equal(r.recordCampaignBiomaskCheckpointV2(f.save, f.configuration, foreign, 3).ok, false);
});

test("the original departure lease survives a renewed browser run, but cannot be replaced", () => {
  const f = fixture(); f.hit(4); const snapshot = checkpoint(f, 7);
  const config = clone(f.configuration);
  assert.equal(r.recordCampaignBiomaskCheckpointV2(clone(f.save), config, snapshot, 8).ok, true);
  config.biomaskFlightV2.lease.runId = "new-browser-run";
  assert.equal(r.readCampaignBiomaskFlightV2(f.save, config).ok, false);
});

test("actual terminal reports use the host sequence and replay without duplicating settlement", () => {
  const f = fixture(); f.hit(8); checkpoint(f, 3);
  const report = f.result(); report.biomaskCampaignV2.sequence = 99999;
  const first = r.settleCampaignBiomaskV2(f.save, f.configuration, report, 4); assert(first.ok);
  assert.equal(first.state.lastReturn.report.sequence, 4);
  const saved = { ...f.save, biomaskCampaignV2: first.state };
  const repeat = r.settleCampaignBiomaskV2(saved, f.configuration, report, 4);
  assert(repeat.ok); assert(repeat.repeated); assert.deepEqual(repeat.state, first.state);
  const next = fixture(saved, "campaign-mask:2");
  assert.equal(r.settleCampaignBiomaskV2(next.save, f.configuration, report, 5).ok, false);
});

test("retrying a managed hunt preserves its damaged object and its immutable flight", () => {
  const f = fixture(), initial = r.captureCheckpoint(f.state, "retry");
  f.hit(24); assert(f.command("drop")); f.advance(2);
  const retained = r.supportRetryPayloadV2(f.state, initial); assert(retained);
  const decoded = r.deserializeActiveHuntCheckpoint(retained.snapshot); assert(decoded);
  assert.equal(decoded.checkpoint.player.biomaskV1.condition, 40);
  assert.equal(decoded.checkpoint.player.biomaskV1.location, "ground");
  assert(r.sameBiomaskFlightV2(decoded.checkpoint.biomaskFlightV2, f.flight));
  const write = r.recordCampaignBiomaskCheckpointV2(f.save, f.configuration, retained.snapshot, 1);
  assert(write.ok, write.message);
});

test("a V1 hunt terminal imports its actual wear instead of creating an intact piece", () => {
  const f = fixture(freshCampaignV2(), "legacy:1", true); f.hit(18);
  const result = f.result(); assert.equal(result.biomaskCampaignV2, undefined);
  const imported = r.settleCampaignBiomaskV2(f.save, {}, result, 4,
    { runId: "legacy:1", missionId: f.mission.id, maskId: "jungle" });
  assert(imported.ok, imported.message); assert(imported.state.lastReturn.legacy);
  const next = fixture({ ...f.save, biomaskCampaignV2: imported.state }, "campaign-mask:2");
  assert.equal(next.state.player.biomaskV1.condition, 55);
});

test("abandoning a V1 archive adopts its real ground object as a loss", () => {
  const f = fixture(freshCampaignV2(), "legacy:1", true); assert(f.command("drop")); f.advance(2);
  const imported = r.abandonCampaignBiomaskV2(f.save, {}, f.snapshot(), 4, undefined, false,
    { runId: "legacy:1", missionId: f.mission.id, maskId: "jungle" });
  assert(imported.ok, imported.message); assert.equal(imported.state.pieces[0].disposition, "lost");
});

test("unreadable recovery retains only the last confirmed state and requires the expected revision", () => {
  const f = fixture(); f.hit(12); checkpoint(f, 5);
  const state = f.save.biomaskCampaignV2;
  assert.equal(r.abandonCampaignBiomaskV2(f.save, f.configuration, { broken: true }, 6).ok, false);
  const request = { runId: f.flight.lease.runId, missionId: f.mission.id, expectedRevision: state.revision };
  assert.equal(r.forfeitCampaignBiomaskV2(f.save, { ...request, expectedRevision: state.revision - 1 }).ok, false);
  const closed = r.forfeitCampaignBiomaskV2(f.save, request);
  assert(closed.ok); assert.equal(closed.state.pieces[0].condition, 70);
  assert.equal(closed.state.pieces[0].disposition, "carried");
  assert(closed.state.lastReturn.forfeited);
  const repeated = r.forfeitCampaignBiomaskV2({ ...f.save, biomaskCampaignV2: closed.state }, request);
  assert(repeated.ok); assert(repeated.repeated); assert.deepEqual(repeated.state, closed.state);
});

test("sidecar cleanup after an already saved success or failure keeps its original receipt", () => {
  for (const outcome of ["success", "failed"]) {
    const f = fixture(); f.hit(12); const snapshot = checkpoint(f, 2);
    const saved = settle(f, 3, outcome);
    const retired = r.abandonCampaignBiomaskV2(saved, f.configuration, snapshot, 4);
    assert(retired.ok, retired.message); assert(retired.repeated);
    assert.deepEqual(retired.state, saved.biomaskCampaignV2);
    assert.equal(retired.state.lastReturn.report.outcome, outcome === "success" ? "extracted" : "failed");
  }
});

test("a refused nearby-mask recovery falls through to real objective interactions and extraction", () => {
  for (const obstruction of [false, true]) {
    const f = fixture(); assert(f.command("drop")); f.advance(2);
    const p = f.state.player, x = p.x + p.width / 2, y = p.y + p.height;
    p.biomaskV1.ground = { x: x + (obstruction ? 20 : 50), y };
    if (obstruction) f.state.world.covers = [{ id: "mask-wall", x: x + 7, y: y - 25,
      width: 7, height: 30, protection: 1, destructible: false }];
    f.state.phase = "target";
    f.state.recoveryNodes = [{ id: "recover-tech", x, y: p.y + p.height / 2, recovered: false }];
    r.interact(f.state, f.mission);
    assert.equal(p.biomaskV1.operation, null, "refused mask remains on the ground");
    assert.equal(f.state.recoveryNodes[0].recovered, true, obstruction ? "obstacle does not block the objective" : "short arm reach does not block the objective");
    f.state.phase = "extraction"; f.state.world.extraction = { x, y }; f.state.dropShip = null;
    r.interact(f.state, f.mission);
    assert(f.state.dropShip, "the beacon still calls the extraction ship");
  }
});

test("an accepted reachable pickup consumes interaction before a nearby objective", () => {
  const f = fixture(); assert(f.command("drop")); f.advance(2);
  const p = f.state.player, x = p.x + p.width / 2, y = p.y + p.height;
  p.biomaskV1.ground = { x: x + 20, y }; f.state.phase = "target";
  f.state.recoveryNodes = [{ id: "recover-tech", x, y: p.y + p.height / 2, recovered: false }];
  r.interact(f.state, f.mission);
  assert.equal(p.biomaskV1.operation?.kind, "recover");
  assert.equal(f.state.recoveryNodes[0].recovered, false);
});
