import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const qa = homeworldSceneSsrV78();
const catalog = qa.load("app/game/systems/spaceHuntSitesV4.ts");
const trophyHunts = qa.load("app/game/systems/trophyWallHuntsV5.ts");
const playable = qa.load("app/game/systems/spaceHuntPlayableV4.ts");
const hunts = qa.load("app/game/systems/spaceHuntCampaignV4.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const stations = qa.load("app/game/systems/spaceStationOpsV3.ts");
const registry = qa.load("app/game/galaxyRegistry.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-12-07T08:30:00.000Z";

function ownedSave() {
  const save = saves.defaultSave(owner);
  save.profile.honor = 250;
  save.profile.rankId = "blooded";
  return playShipAcquisitionV161(qa, save);
}
const acquired = ownedSave();
const hull = routes.spacePersonalShipV159(acquired).shipId;
assert(hull);

function context(save = acquired) {
  return {
    ownerCreatedAt: owner,
    ship: routes.spacePersonalShipV159(save),
    confirmedYear: null,
  };
}
function startState(systemId = "system-oseris") {
  return {
    ...routes.createSpaceRoutesV159(owner),
    currentSystemId: systemId,
    location: { kind: "system", systemId },
  };
}
function anchorOf(site) {
  const system = registry.GALAXY_SYSTEM_REGISTRY.find(item => item.id === site.systemId);
  return system?.bodies.find(body => body.id === site.anchorBodyId);
}
function launch(site, position = anchorOf(site)?.position ?? { x: 0, y: 0 }) {
  return {
    kind: "space-hunt-start", siteId: site.id, flightHull: hull,
    position, aspect: 16 / 9,
  };
}
function accepted(state, action, ctx = context()) {
  const result = routes.actSpaceRoutesV159(state, action, ctx);
  assert(result.accepted, result.message);
  assert(result.changed);
  return result.state;
}
function scanSite(site, original = startState(site.systemId)) {
  return accepted(original, {
    kind: "survey-pulse", systemId: site.systemId, flightHull: hull,
    position: anchorOf(site).position, aspect: 16 / 9,
  });
}
function realStationRecon(site, initial = startState(site.systemId)) {
  let state = initial;
  for (const step of stations.stationReconStepsV3(site.anchorBodyId)) {
    state = accepted(state, {
      kind: step.order, systemId: site.systemId, stationId: site.anchorBodyId,
      flightHull: hull, position: step.position, aspect: 16 / 9,
    });
  }
  return state;
}
function successfulReport(site, sequence) {
  const p = playable.createPlayableSpaceHuntV4(site.id, sequence);
  return {
    kind: "space-hunt-settle",
    runId: "spacehunt-v4-" + sequence,
    flightHull: hull,
    result: {
      missionId: p.mission.id, outcome: "success",
      score: 1250, elapsedSeconds: 240,
      kills: 4, scans: 3,
      completedObjectiveIds: p.mission.objectives.filter(item => item.required).map(item => item.id),
      honorEvents: [], completedAt: "2026-12-07T10:00:00.000Z",
    },
  };
}

test("original space sites plus all trophy-skull analogues use real systems and preexisting V8 fauna", () => {
  assert.equal(catalog.SPACE_HUNT_SITES_V4.length, 22 + trophyHunts.TROPHY_WALL_HUNTS_V5.length);
  assert.deepEqual(catalog.auditSpaceHuntSitesV4(), []);
  const ids = new Set();
  for (const site of catalog.SPACE_HUNT_SITES_V4) {
    assert(!ids.has(site.id));
    ids.add(site.id);
    assert(anchorOf(site), site.id);
    assert(catalog.spaceHuntSitesInV4(site.systemId).includes(site));
  }
  assert(catalog.SPACE_HUNT_SITES_V4.some(x => x.kind === "planet"));
  assert(catalog.SPACE_HUNT_SITES_V4.some(x => x.kind === "station"));
  assert(catalog.SPACE_HUNT_SITES_V4.some(x => x.kind === "derelict"));
  assert(catalog.SPACE_HUNT_SITES_V4.some(x => x.kind === "memory"));
});

test("all playable levels reuse genuine HuntCanvas host missions with compatible, validated geometry", () => {
  for (const site of catalog.SPACE_HUNT_SITES_V4) {
    const p = playable.createPlayableSpaceHuntV4(site.id, 1);
    assert(p, site.id);
    assert.deepEqual(p.errors, [], site.id + ": " + p.errors.join(" | "));
    assert.equal(p.mission.baseRewards.clanMarks, 0);
    assert.equal(p.mission.baseRewards.honor, 0);
    assert.equal(p.mission.codexUnlockIds.length, 0);
    assert.equal(p.mission.id, site.hostMissionId, site.id);
    assert.equal(p.level.world.missionId, site.hostMissionId);
    assert.equal(p.level.roster.bossSpecies, site.bossSpeciesId);
    assert(p.mission.enemyWaves.every(wave => p.level.roster.waveSpecies[wave.id] === site.waveSpeciesId));
    assert(playable.createPlayableSpaceHuntV4(site.id, 1) === p, "stable resumed instance " + site.id);
    assert.equal(p.encounterRun, 2);
    assert(p.level.id.length <= 64);
  }
  assert.equal(playable.createPlayableSpaceHuntV4("unknown", 1), null);
  assert.equal(playable.createPlayableSpaceHuntV4("sh-oseris-amber", 0), null);
});

test("a real planet requires scan and proximity; the hunt is persisted and blocks a second trip", () => {
  const site = catalog.spaceHuntSiteV4("sh-oseris-amber");
  assert(site);
  const empty = startState();
  const cannot = routes.actSpaceRoutesV159(empty, launch(site), context());
  assert.equal(cannot.accepted, false);
  assert.match(cannot.message, /balayage/);
  const scanned = scanSite(site, empty);
  const far = routes.actSpaceRoutesV159(scanned, launch(site, { x: 99, y: 1 }), context());
  assert.equal(far.accepted, false);
  assert.match(far.message, /Approche/);
  const started = accepted(scanned, launch(site));
  assert.equal(started.spaceHuntsV4.active.siteId, site.id);
  assert.equal(started.spaceHuntsV4.active.runId, hunts.spaceHuntRunIdV4(1));
  assert.equal(started.spaceHuntsV4.sequence, 1);
  assert.equal(routes.inspectSpaceRoutesV159(started, owner).status, "valid");
  assert.deepEqual(routes.normalizeSpaceRoutesV159(structuredClone(started), owner).spaceHuntsV4, started.spaceHuntsV4);
  assert.equal(routes.actSpaceRoutesV159(started, { kind: "engage", routeId: "route-oseris-nivalis" }, context()).accepted, false);
  assert.equal(routes.actSpaceRoutesV159(started, launch(site), context()).accepted, false);
});

test("successful 2D report archives only a no-reward receipt and refuses replays", () => {
  const site = catalog.spaceHuntSiteV4("sh-oseris-amber");
  const started = accepted(scanSite(site), launch(site));
  const settled = accepted(started, successfulReport(site, 1));
  assert.equal(settled.spaceHuntsV4.active, null);
  assert.equal(settled.spaceHuntsV4.reports.length, 1);
  assert.equal(settled.spaceHuntsV4.reports[0].outcome, "success");
  assert.equal(settled.spaceHuntsV4.reports[0].honorViolations, 0);
  assert.equal(settled.profile, undefined);
  assert.equal(settled.inventory, undefined);
  assert.equal(settled.trophies, undefined);
  assert.equal(routes.inspectSpaceRoutesV159(settled, owner).status, "valid");
  assert.equal(routes.actSpaceRoutesV159(settled, successfulReport(site, 1), context()).accepted, false);
  const reentered = accepted(settled, launch(site));
  assert.equal(reentered.spaceHuntsV4.active.runId, "spacehunt-v4-2");
  const cancelled = accepted(reentered, { kind: "space-hunt-cancel", runId: "spacehunt-v4-2", flightHull: hull });
  assert.equal(cancelled.spaceHuntsV4.active, null);
  assert.equal(cancelled.spaceHuntsV4.reports.length, 1);
  assert.equal(cancelled.spaceHuntsV4.sequence, 2);
});

test("an archive easter egg needs three station scans but not a time portal or a film canon kill", () => {
  const site = catalog.spaceHuntSiteV4("sh-echo-avp-rite");
  assert.equal(site.kind, "memory");
  assert.equal(site.referenceYear, 2004);
  const empty = startState(site.systemId);
  assert.equal(routes.actSpaceRoutesV159(empty, launch(site), context()).accepted, false);
  const inspected = realStationRecon(site);
  const started = accepted(inspected, launch(site));
  assert.equal(started.spaceHuntsV4.active.siteId, site.id);
  assert.equal(started.spaceHuntsV4.active.year, null, "an archive doesn't alter actual time");
  const settled = accepted(started, successfulReport(site, 1));
  assert.equal(settled.spaceHuntsV4.reports[0].outcome, "success");
  assert.equal(settled.spaceHuntsV4.reports[0].siteId, site.id);
});

test("a derelict is an original instanced site, not a reskinned named actor or a free ship", () => {
  const site = catalog.spaceHuntSiteV4("sh-derelict-spore");
  const state = scanSite(site);
  const started = accepted(state, launch(site));
  assert.equal(started.currentSystemId, site.systemId);
  assert.equal(started.spaceHuntsV4.active.shipId, hull);
  assert.equal(started.arrivals.length, 0);
  assert.equal(started.trip, null);
});

test("protect body position, ship receipt, save, objective proof and replay identity", () => {
  const site = catalog.spaceHuntSiteV4("sh-oseris-amber");
  const original = accepted(scanSite(site), launch(site));
  const forged = structuredClone(original);
  forged.spaceHuntsV4.active.siteId = "sh-echo-avp-rite";
  assert.equal(routes.inspectSpaceRoutesV159(forged, owner).status, "invalid-save");
  const duplicated = structuredClone(original);
  duplicated.spaceHuntsV4.active.runId = "spacehunt-v4-999";
  assert.equal(routes.inspectSpaceRoutesV159(duplicated, owner).status, "invalid-save");
  const badResult = successfulReport(site, 1);
  badResult.result.completedObjectiveIds = ["not-an-objective"];
  assert.equal(routes.actSpaceRoutesV159(original, badResult, context()).accepted, false);
  const missingExtraction = successfulReport(site, 1);
  missingExtraction.result.completedObjectiveIds =
    missingExtraction.result.completedObjectiveIds.filter(id => id !== "extract-jungle-trophy");
  assert.equal(routes.actSpaceRoutesV159(original, missingExtraction, context()).accepted, false);
  const wrongHull = { ...launch(site), flightHull: "invented" };
  assert.equal(routes.actSpaceRoutesV159(scanSite(site), wrongHull, context()).accepted, false);
  const young = saves.defaultSave(owner);
  assert.equal(routes.actSpaceRoutesV159(scanSite(site), launch(site), context(young)).accepted, false);
});

test("screen and campaign wiring uses real route commitments and a full-screen existing HuntCanvas", () => {
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  const board = fs.readFileSync("app/game/SpaceHuntBoardV4.tsx", "utf8");
  const scene = fs.readFileSync("app/game/SpaceHuntHandoffV4.tsx", "utf8");
  const shell = fs.readFileSync("app/game/GameClient.tsx", "utf8");
  assert.match(map, /<SpaceHuntBoardV4/);
  assert.match(board, /data-launch-space-hunt=/);
  assert.match(board, /space-hunt-start/);
  assert.match(scene, /<HuntCanvas/);
  assert.match(scene, /data-space-hunt-v4="debrief"/);
  assert.match(scene, /space-hunt-settle/);
  assert.match(shell, /data-space-hunt-overlay-v4/);
  assert.match(shell, /spaceTravelFightingV1 \|\| activeHuntSessionRef/);
});


test("campaign import/export retains a started physical hunt and its completed receipt", () => {
  const site = catalog.spaceHuntSiteV4("sh-oseris-amber");
  const started = accepted(scanSite(site), launch(site));
  const pending = saves.parseSaveImport(JSON.stringify({
    ...acquired, spaceRoutesV159: started,
  }));
  assert(pending.save, pending.failure);
  assert.equal(pending.save.spaceRoutesV159.spaceHuntsV4.active.siteId, site.id);
  const completed = accepted(pending.save.spaceRoutesV159, successfulReport(site, 1));
  const archived = saves.parseSaveImport(JSON.stringify({
    ...acquired, spaceRoutesV159: completed,
  }));
  assert(archived.save, archived.failure);
  assert.equal(archived.save.spaceRoutesV159.spaceHuntsV4.active, null);
  assert.deepEqual(archived.save.spaceRoutesV159.spaceHuntsV4.reports,
    completed.spaceHuntsV4.reports);
  // Import migration normalises this legacy fixture's rankId ("blooded")
  // against its unchanged acquiredRankIdV166 ("young-blood"). Compare to the
  // *same* baseline import, not the pre-validation fixture, so the hunt still
  // proves it never mints honor, rank, marks, gear or campaign rewards.
  const baseline = saves.parseSaveImport(JSON.stringify(acquired));
  assert(baseline.save, baseline.failure);
  assert.deepEqual(archived.save.profile, baseline.save.profile);
  assert.deepEqual(archived.save.inventory, baseline.save.inventory);
});
