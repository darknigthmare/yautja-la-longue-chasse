import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { build } from "esbuild";
const load = async path => {
  const output = await build({ entryPoints: [path], bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
  return import("data:text/javascript;base64," + Buffer.from(output.outputFiles[0].text).toString("base64"));
};
const museum = await load("app/game/systems/mausoleum.ts"), hw = await load("app/game/systems/homeworld.ts");
const interiors = await load("app/game/systems/homeworldInteriorsV64.ts");
const access = (rank = "blooded", adjutant = false, preview = false) => ({ rank, adjutant, preview });
const ticket = { ownerCreatedAt: "2026-09-30T09:00:00.000Z", chronicleId: "predator", galleryId: "first", actorX: 450, source: "homeworld" };

test("ten chronicles retain their records; Badlands and Killer of Killers are the installed players", () => {
  assert.equal(museum.MAUSOLEUM_CHRONICLES.length, 10);
  const ids = new Set(museum.MAUSOLEUM_CHRONICLES.map(item => item.id));
  assert.equal(ids.size, 10);
  for (const id of ["prey", "predator", "predator-2", "avp", "avp-requiem", "the-predator", "predators", "badlands", "jim-hopper", "killer-of-killers"]) assert.ok(ids.has(id), id);
  assert.deepEqual(museum.MAUSOLEUM_INSTALLED_CAMPAIGNS.map(item => item.chronicleId), ["badlands", "killer-of-killers"]);
  for (const item of museum.MAUSOLEUM_CHRONICLES) {
    if (item.id === "badlands") {
      assert.equal(item.production, "standalone");
      assert.equal(museum.mausoleumDlcState(item.id), "ready");
    } else if (item.id === "killer-of-killers") {
      assert.equal(item.production, "prototype");
      assert.equal(museum.mausoleumDlcState(item.id), "ready");
      assert.ok(existsSync("public" + item.portrait.src));
    } else if (item.id === "prey") {
      assert.equal(item.production, "prototype");
      assert.equal(museum.mausoleumDlcState(item.id), "unavailable");
      assert.match(item.unavailableReason, /locale et PC/);
    } else if (item.id === "predators") {
      assert.equal(item.production, "not-produced");
      assert.equal(museum.mausoleumDlcState(item.id), "unavailable");
      assert.match(item.unavailableReason, /non produite et non installée/);
    } else {
      assert.equal(item.production, "prototype");
      assert.equal(museum.mausoleumDlcState(item.id), "unavailable");
      assert.match(item.unavailableReason, /lecteur doit être installé/);
    }
    for (const mask of item.masks) if (mask.src) assert(existsSync("public" + mask.src), mask.src);
  }
  const records = Object.fromEntries(museum.MAUSOLEUM_CHRONICLES.map(item => [item.id, item]));
  assert.deepEqual(records.avp.masks.map(item => item.id), ["celtic", "scar", "chopper"]);
  assert.equal(records.predators.masks.find(item => item.id === "tracker").src, "/game/interface/v213/mausolee/tracker.webp");
  assert.equal(records["jim-hopper"].masks[0].src, null);
  for (const path of ["/game/homeworld/v56/mausoleum-hall.png", "/game/homeworld/v56/mask-pedestal.png"]) assert(existsSync("public" + path));
});

test("rank access distinguishes youngling, first galleries, Blooded, Elite and actual Adjutant function", () => {
  assert.equal(museum.canVisitMausoleumGallery(access("youngling"), "first"), false);
  assert.equal(museum.canVisitMausoleumGallery(access("unblooded"), "first"), true);
  assert.equal(museum.canConsultMausoleum(access("unblooded"), "predator"), false);
  assert.equal(museum.canConsultMausoleum(access("young-blood"), "predator"), true);
  assert.equal(museum.canConsultMausoleum(access("young-blood"), "avp"), false);
  assert.equal(museum.canConsultMausoleum(access("blooded"), "avp"), true);
  assert.equal(museum.canVisitMausoleumGallery(access("blooded"), "forbidden"), false);
  assert.equal(museum.canVisitMausoleumGallery(access("elite"), "forbidden"), true);
  assert.equal(museum.canVisitMausoleumGallery(access("ancient"), "temporal"), false);
  assert.equal(museum.canVisitMausoleumGallery(access("blooded", true), "temporal"), true);
});

test("menu preview is read-only and cannot bypass campaign rank or take a mask", () => {
  const preview = museum.mausoleumAccess(null), original = museum.defaultMausoleumProgress();
  assert.equal(preview.preview, true);
  for (const item of museum.MAUSOLEUM_CHRONICLES) {
    assert.equal(museum.canConsultMausoleum(preview, item.id), false);
    assert.deepEqual(museum.recordMausoleumVisit(original, item.id, "consulted", preview), original);
  }
});

test("visits sanitize IDs, preserve provenance and never manufacture completion or rank", () => {
  const original = museum.defaultMausoleumProgress();
  const visited = museum.recordMausoleumVisit(original, "predator", "consulted", access());
  assert.deepEqual(original, museum.defaultMausoleumProgress());
  assert.deepEqual(visited.examinedIds, ["predator"]);
  assert.deepEqual(visited.consultedIds, ["predator"]);
  assert.deepEqual(museum.recordMausoleumVisit(visited, "predator", "consulted", access()), visited);
  assert.deepEqual(museum.normalizeMausoleumProgress({ version: 1, examinedIds: ["alien", "predator", "predator", 123], consultedIds: ["prey"], completedIds: ["predator"], rank: "ancient" }), { version: 1, examinedIds: ["predator", "prey"], consultedIds: ["prey"] });
  assert.deepEqual(museum.normalizeMausoleumProgress({ version: 99, consultedIds: ["predator"] }), original);
});

test("old Homeworld progress migrates without a fabricated visit; new studies round-trip beside existing quest proof", () => {
  const original = hw.defaultHomeworldProgress();
  const before = structuredClone(original); delete before.mausoleum;
  assert.deepEqual(hw.normalizeHomeworldProgress(before), original);
  original.mausoleum = museum.recordMausoleumVisit(original.mausoleum, "prey", "consulted", access());
  assert.deepEqual(hw.normalizeHomeworldProgress(JSON.parse(JSON.stringify(original))), original);
  assert.deepEqual(original.evidenceIds, []);
  assert.deepEqual(original.visitedDistrictIds, []);
});

test("mausoleum is a separate real Homeworld point, leaving trophies and investigation unchanged", () => {
  const point = hw.HOMEWORLD_POINTS.find(item => item.id === "mausoleum-service");
  assert.equal(point.service, "mausoleum");
  assert.equal(point.districtId, "esplanade");
  const room = interiors.homeworldInteriorForPointV64(point.id);
  assert.equal(room?.buildingId, "trophy-mausoleum");
  const socket = room.points.find(item => item.pointId === point.id);
  const approach = { x: socket.x, y: socket.y + 45 };
  assert.equal(interiors.isHomeworldInteriorWalkableV64(room, approach), true);
  assert.equal(interiors.nearestHomeworldInteriorTargetV64(room, approach)?.pointId, point.id);
  assert.notEqual(hw.nearestHomeworldPoint(point)?.id, point.id, "the service must not also remain remotely usable outdoors");
  assert.equal(hw.HOMEWORLD_POINTS.find(item => item.id === "trophy-service").service, "trophies");
  assert.equal(hw.HOMEWORLD_POINTS.find(item => item.id === "memory-register-point").evidenceId, "memory-register");
  const trophySocket = room.points.find(item => item.pointId === "trophy-service");
  assert.ok(trophySocket);
  assert.notDeepEqual({ x: socket.x, y: socket.y }, { x: trophySocket.x, y: trophySocket.y }, "archives and trophy service keep distinct physical sockets");
});

test("unavailable DLC and invalid access cannot even save a launch ticket", async () => {
  let saves = 0;
  for (const attempt of [ticket, { ...ticket, chronicleId: "alien" }, { ...ticket, actorX: NaN }, { ...ticket, galleryId: "forbidden" }]) {
    const result = await museum.launchMausoleumChronicle(attempt, access(), () => { saves++; return true; });
    assert.equal(result.started, false);
  }
  assert.equal(saves, 0);
});

test("campaign return restores this hunter's allowed pedestal and ignores stale or invalid tickets", () => {
  const point = { ...ticket, galleryId: "first", chronicleId: "prey", actorX: 180 };
  const progress = museum.normalizeMausoleumProgress({ ...museum.defaultMausoleumProgress(), lastCampaignReturn: point });
  assert.deepEqual(museum.mausoleumReturnPosition(progress, point.ownerCreatedAt, point.source, access()),
    { gallery: "first", page: 0, x: 180 });
  for (const [owner, source, visitor] of [
    ["another", point.source, access()], [point.ownerCreatedAt, "menu", access()],
    [point.ownerCreatedAt, point.source, access("youngling")],
  ]) assert.equal(museum.mausoleumReturnPosition(progress, owner, source, visitor), undefined);
  for (const bad of [null, { ...point, actorX: Infinity }, { ...point, galleryId: "great" }]) {
    assert.equal(museum.normalizeMausoleumProgress({ ...progress, lastCampaignReturn: bad }).lastCampaignReturn, undefined);
  }
});

test("Badlands opens the installed player only after an eligible hunter saves the return pedestal", async () => {
  const point = { ...ticket, chronicleId: "badlands", galleryId: "great", actorX: 188 };
  const progress = museum.defaultMausoleumProgress();
  const persist = value => { progress.lastCampaignReturn = value; return true; };
  for (const visitor of [museum.mausoleumAccess(null), access("young-blood")]) {
    assert.equal((await museum.launchMausoleumChronicle(point, visitor, persist)).started, false);
  }
  assert.equal(progress.lastCampaignReturn, undefined);
  assert.equal((await museum.launchMausoleumChronicle(point, access(), () => false)).started, false);
  const result = await museum.launchMausoleumChronicle(point, access(), persist);
  assert.equal(result.started, true);
  const url = new URL(result.playerUrl, "https://game.example");
  assert.equal(url.pathname, "/game/dlc/predator-badlands/index.html");
  assert.equal(url.searchParams.get("owner"), point.ownerCreatedAt);
  assert.ok(existsSync("public" + url.pathname));
  const restored = museum.normalizeMausoleumProgress(JSON.parse(JSON.stringify(progress)));
  assert.deepEqual(museum.mausoleumReturnPosition(restored, point.ownerCreatedAt, "homeworld", access()),
    { gallery: "great", page: 1, x: point.actorX });
  for (const [owner, source, visitor] of [
    ["different-owner", "homeworld", access()], [point.ownerCreatedAt, "menu", access()],
    [point.ownerCreatedAt, "homeworld", access("youngling")],
  ]) assert.equal(museum.mausoleumReturnPosition(restored, owner, source, visitor), undefined);
  assert.equal(museum.normalizeMausoleumProgress({
    ...progress, lastCampaignReturn: { ...point, actorX: Infinity },
  }).lastCampaignReturn, undefined);
});

test("one adapter list launches Badlands and a detected PREY pack, each with its own pause and return protocol", async () => {
  const prey = await load("app/game/systems/preyMausoleum.ts");
  const adapters = [...museum.MAUSOLEUM_INSTALLED_CAMPAIGNS, prey.preyAdapter(false)];
  assert.equal(museum.mausoleumDlcState("prey"), "unavailable");
  assert.equal(museum.mausoleumDlcState("prey", adapters), "ready");
  assert.equal(museum.mausoleumDlcState("badlands", adapters), "ready");
  const saved = [];
  const launch = point => museum.launchMausoleumChronicle(point, access(), value => { saved.push(value.chronicleId); return true; }, adapters);
  const badlands = await launch({ ...ticket, chronicleId: "badlands", galleryId: "great", actorX: 188 });
  const pack = await launch({ ...ticket, chronicleId: "prey", galleryId: "first", actorX: 180 });
  assert.equal(new URL(badlands.playerUrl, "https://game.example").pathname, "/game/dlc/predator-badlands/index.html");
  assert.equal(new URL(pack.playerUrl, "https://game.example").pathname, "/game/dlc/prey-1719/index.html");
  assert.deepEqual(saved, ["badlands", "prey"]);
  const protocol = id => adapters.find(item => item.chronicleId === id).player;
  assert.deepEqual(museum.mausoleumPlayerSignal("badlands", true, protocol("badlands")), { kind: "message", data: "yautja:badlands:suspend" });
  assert.equal(museum.mausoleumPlayerSignal("badlands", false, protocol("badlands")), null);
  for (const paused of [true, false]) {
    assert.deepEqual(museum.mausoleumPlayerSignal("prey", paused, protocol("prey")), { kind: "event", type: "prey-1719:pause", paused });
  }
  assert.equal(protocol("prey").returnMessage, "prey-1719:return");
  assert.deepEqual(museum.mausoleumPlayerSignal("predator", true), { kind: "message", data: "yautja:predator:suspend" });
  const killer = adapters.find(item => item.chronicleId === "killer-of-killers").player;
  assert.equal(killer.returnMessage, "yautja:killer-of-killers:return");
  assert.deepEqual(museum.mausoleumPlayerSignal("killer-of-killers", true, killer), { kind: "message", data: "yautja:killer-of-killers:suspend" });
});

test("future executable adapter starts only after durable return coordinates; storage failure refuses launch", async () => {
  const calls = [], adapter = { chronicleId: "predator", installed: true, owned: true, campaignVersion: "test-fixture-only", status: "ready", start: async value => { calls.push(["start", value]); return { started: true }; } };
  let result = await museum.launchMausoleumChronicle(ticket, access(), () => false, [adapter]);
  assert.equal(result.started, false); assert.equal(calls.length, 0);
  result = await museum.launchMausoleumChronicle(ticket, access(), value => { calls.push(["save", value]); return true; }, [adapter]);
  assert.equal(result.started, true);
  assert.deepEqual(calls.map(item => item[0]), ["save", "start"]);
  assert.deepEqual(calls[0][1], ticket); assert.deepEqual(calls[1][1], ticket);
  assert.notEqual(calls[0][1], ticket);
});

test("unfinished, complete and honorary states come from the registered campaign, never archive consultation", () => {
  const fixture = { chronicleId: "predator", installed: true, owned: true, campaignVersion: "fixture", status: "completed", start: async () => ({ started: true }) };
  assert.equal(museum.mausoleumDlcState("predator", [fixture]), "completed");
  assert.equal(museum.mausoleumDlcState("predator", [{ ...fixture, status: "mastered" }]), "mastered");
  assert.equal(museum.mausoleumDlcState("predator", [{ ...fixture, owned: false }]), "unavailable");
  assert.equal(museum.mausoleumDlcState("predator", [{ ...fixture, installed: false }]), "unavailable");
  assert.equal(museum.mausoleumDlcState("predator", [{ ...fixture, campaignVersion: "" }]), "unavailable");
});

test("UI explicitly distinguishes mask visualization from missing full cinematics and no production script reads owner-only DLC", () => {
  const ui = readFileSync("app/game/Mausoleum.tsx", "utf8");
  assert.match(ui, /Visualisation animée du masque en 2D/);
  assert.match(ui, /Lancer la chronique · non installée/);
  assert.match(ui, /Retirer le masque et revenir/);
  assert.doesNotMatch(ui, /private-dlc\//);
});

test("the archival cabinet saves only readings made at its own alcove with the campaign access", () => {
  const old = museum.recordMausoleumVisit(undefined, "predator", "consulted", access());
  assert.equal(old.cabinetReadIds, undefined);
  const at = { galleryId: "first", page: 0, actorX: museum.MAUSOLEUM_CABINET_X };
  for (const place of [{ ...at, actorX: 720 }, { ...at, page: 1 }, { ...at, actorX: Infinity }, { ...at, galleryId: "great" }]) {
    assert.equal(museum.recordMausoleumCabinetReading(old, "prey", place, access()), null);
  }
  assert.equal(museum.recordMausoleumCabinetReading(old, "prey", at, access("blooded", false, true)), null);
  assert.equal(museum.recordMausoleumCabinetReading(old, "prey", at, access("unblooded")), null);
  const read = museum.recordMausoleumCabinetReading(old, "prey", at, access());
  assert.deepEqual(read.consultedIds, ["predator", "prey"]);
  assert.deepEqual(read.cabinetReadIds, ["prey"]);
  assert.deepEqual(museum.recordMausoleumCabinetReading(read, "prey", at, access()), read);
  const save = hw.defaultHomeworldProgress();
  save.mausoleum = read;
  assert.deepEqual(hw.normalizeHomeworldProgress(JSON.parse(JSON.stringify(save))).mausoleum, read);
  const cleaned = museum.normalizeMausoleumProgress({ ...read, cabinetReadIds: ["avp", "prey", "prey", "forged"] });
  assert.deepEqual(cleaned.cabinetReadIds, ["prey"]);
  assert.equal(museum.mausoleumDlcState("prey"), "unavailable");
});

test("the physical Ancient visit at the Wall retains the exact alcove without reading the cabinet", () => {
  const cabinet = museum.recordMausoleumCabinetReading(undefined, "prey",
    { galleryId: "first", page: 0, actorX: museum.MAUSOLEUM_CABINET_X }, access());
  const at = { galleryId: "first", page: 0, actorX: museum.MAUSOLEUM_WALL_X };
  const ancient = access("ancient");
  assert.equal(cabinet.visited, undefined);
  for (const position of [{ ...at, actorX: 90 }, { ...at, actorX: Infinity }, { ...at, page: 2 },
    { ...at, galleryId: "chroniques-clan" }, { ...at, galleryId: "temporal" }]) {
    assert.equal(museum.recordMausoleumWallVisit(cabinet, position, ancient), null);
  }
  assert.equal(museum.recordMausoleumWallVisit(cabinet, at, access("elder")), null);
  assert.equal(museum.recordMausoleumWallVisit(cabinet, at, access("ancient", false, true)), null);
  const wall = museum.recordMausoleumWallVisit(cabinet, at, ancient);
  assert.deepEqual(wall, { ...cabinet, visited: true, wallPages: [{ galleryId: "first", page: 0 }] });
  assert.deepEqual(museum.recordMausoleumWallVisit(wall, at, ancient), wall);
  const second = museum.recordMausoleumWallVisit(wall, { ...at, page: 1 }, ancient);
  assert.deepEqual(second.wallPages, [{ galleryId: "first", page: 0 }, { galleryId: "first", page: 1 }]);
  assert.deepEqual(second.consultedIds, ["prey"]);
  assert.deepEqual(second.cabinetReadIds, ["prey"]);
  assert.equal(museum.mausoleumDlcState("prey"), "unavailable");
  const save = hw.defaultHomeworldProgress();
  save.mausoleum = second;
  assert.deepEqual(hw.normalizeHomeworldProgress(JSON.parse(JSON.stringify(save))).mausoleum, second);
  assert.equal(museum.normalizeMausoleumProgress({
    ...wall, wallPages: [null, { galleryId: "unknown", page: 0 }, { galleryId: "first", page: "1" }],
  }).visited, undefined);
  assert.deepEqual(museum.normalizeMausoleumProgress({ ...wall, wallPages: [...wall.wallPages, ...wall.wallPages] }), wall);
});

test("Killer of Killers opens an owner-scoped campaign after committing a valid museum ticket", async () => {
  const visit = { ...ticket, chronicleId: "killer-of-killers", galleryId: "great", actorX: 450 };
  assert.equal((await museum.launchMausoleumChronicle(visit, access(), () => false)).started, false);
  assert.equal((await museum.launchMausoleumChronicle(visit, access("young-blood"), () => true)).started, false);
  let stored;
  const result = await museum.launchMausoleumChronicle(visit, access(), value => { stored = value; return true; });
  assert.deepEqual(stored, visit);
  assert.equal(result.started, true);
  const url = new URL(result.playerUrl, "https://example.test");
  assert.equal(url.pathname, "/game/dlc/killer-of-killers/index.html");
  assert.equal(url.searchParams.get("host"), "mausoleum");
  assert.equal(url.searchParams.get("owner"), visit.ownerCreatedAt);
});

test("a throwing return writer cannot start the campaign or lose its refusal reason", async () => {
  let starts = 0;
  const adapter = { chronicleId: "predator", installed: true, owned: true, campaignVersion: "fixture", status: "ready",
    start: async () => { starts++; return { started: true }; } };
  const result = await museum.launchMausoleumChronicle(ticket, access(), () => { throw Error("quota"); }, [adapter]);
  assert.equal(result.started, false);
  assert.match(result.reason, /Point de retour non sauvegardé/);
  assert.equal(starts, 0);
});

test("absent Killer and Predator 2 executables cannot be launched by their archive intake", async () => {
  for (const id of ["predator-2", "killer-of-killers"]) {
    assert.equal(museum.mausoleumDlcState(id, []), "unavailable");
    let writes = 0;
    assert.equal((await museum.launchMausoleumChronicle({ ...ticket, chronicleId: id }, access(), () => { writes++; return true; }, [])).started, false);
    assert.equal(writes, 0);
  }
});
