import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { resolveDir: process.cwd(), contents: [
  'export * from "./app/game/systems/pitCampaignCareer";',
  'export * from "./app/game/systems/pitCareerAdmissionV1";',
  'export { ACTIVE_HUNT_STORAGE_KEY } from "./app/game/systems/activeHuntSave";',
  'export { recordPlayerSevereInjuryV1, transactPlayerProstheticsV1 } from "./app/game/systems/playerProstheticsV1";',
  'export * from "./app/game/systems/pitCampaignCareerSave";',
  'export { createPitCombatState, stepPitCombat, PIT_FIGHTERS, PIT_ARENAS } from "./app/game/systems/pitCombat";',
  'export { defaultSave, parseSaveImport, writeSaveWithStatus, reconcileSaveWrite, SAVE_STORAGE_KEY } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm" });
const pit = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const events = pit.PIT_CAREER_EVENTS;
const owner = "2026-11-20T06:34:12.993Z";
const other = "2026-11-21T06:34:12.993Z";
const read = data => pit.parseSaveImport(JSON.stringify(data));
function careerState(tier, champion = false, remainingHealth) {
  const rival = events[(tier - 1) * 3 + (champion ? 2 : 0)].rivals[0];
  return pit.preparePitCareerDuel(pit.createPitCombatState("jungle-hunter", rival.id, { arenaId: rival.stageId }),
    { tier, champion, remainingHealth });
}
test("six ranks use thirty registered rivals, five relays, one simultaneous melee and six champions", () => {
  assert.equal(events.length, 18);
  assert.equal(events.filter(e => e.kind === "relay").length, 5);
  assert.equal(events[10].kind, "melee");
  const ids = new Set();
  for (const [i, e] of events.entries()) {
    assert.equal(e.index, i);
    assert.equal(e.tier, 1 + Math.floor(i / 3));
    assert.equal(e.kind, ["duel", i === 10 ? "melee" : "relay", "champion"][i % 3]);
    assert.equal(e.rivals.length, i % 3 === 1 ? 3 : 1);
    for (const rival of e.rivals) {
      assert.match(rival.id, /^campaign-/);
      assert(pit.PIT_FIGHTERS[rival.id], rival.id);
      assert(pit.PIT_ARENAS[rival.stageId], rival.stageId);
      assert(!ids.has(rival.id)); ids.add(rival.id);
    }
  }
  assert.equal(ids.size, 30);
});
test("native single-round bouts carry player health and escalate rival strength and initiative by rank", () => {
  const first = careerState(1, false, 133);
  const last = careerState(6);
  const champion = careerState(1, true);
  assert.equal(first.fighters[0].health, 133);
  assert.deepEqual(first.fighters.map(f => f.roundsWon), [1, 1]);
  const fraction = state => state.fighters[1].health / pit.PIT_FIGHTERS[state.fighters[1].definitionId].maxHealth;
  assert(fraction(first) < fraction(last)); assert.equal(fraction(champion), 1);
  first.frame = last.frame = 44;
  assert.deepEqual(pit.pitCareerCpuInput(first, { attack: "light" }, {tier: 1, champion: false}), {});
  assert.deepEqual(pit.pitCareerCpuInput(last, { attack: "light" }, {tier: 6, champion: false}), {attack: "light"});
  first.fighters[1].health = 0;
  const outcome = pit.stepPitCombat(first);
  assert.equal(outcome.phase, "match-over"); assert.equal(outcome.matchWinnerId, "jungle-hunter");
  assert.equal(outcome.fighters[0].health, 133);
  const following = careerState(1, false, outcome.fighters[0].health);
  assert.equal(following.fighters[0].health, 133);
});
test("a telegraphed hazard pulses on the ground, spares jumps and exits, moves after recharge and can decide a match", () => {
  const tier = 2;
  const state = careerState(tier), warning = pit.pitCareerHazard(0, tier);
  state.fighters.forEach(f => { f.x = warning.center; f.y = 0; });
  assert.equal(warning.phase, "warning");
  assert.equal(pit.applyPitCareerHazard(state, tier), state);
  let pulse = 1;
  while (!pit.pitCareerHazard(pulse, tier).pulse) pulse++;
  state.frame = pulse;
  const both = pit.applyPitCareerHazard(state, tier);
  assert(both.fighters.every((f, n) => f.health < state.fighters[n].health));
  state.fighters[0].y = 60; state.fighters[1].x = warning.right + 1;
  const missed = pit.applyPitCareerHazard(state, tier);
  assert.deepEqual(missed.fighters, state.fighters);
  state.fighters[1].x = warning.center; state.fighters[1].health = 1;
  const finish = pit.stepPitCombat(pit.applyPitCareerHazard(state, tier));
  assert.equal(finish.matchWinnerId, "jungle-hunter");
  state.frame = pulse + 1;
  assert.equal(pit.applyPitCareerHazard(state, tier), state);
  assert.equal(pit.pitCareerHazard(pulse + 42, tier).phase, "recovery");
  const next = pit.pitCareerHazard(390 - 24 * tier, tier);
  assert.equal(next.phase, "warning"); assert.notEqual(next.center, warning.center);
});
test("a campaign records only its next event, saves through reload and awards each champion once", () => {
  const initial = pit.defaultSave(owner), originalHonor = initial.profile.honor;
  assert.equal(read(initial).save.pitCareer, undefined);
  assert.equal(pit.settlePitCareerWin(initial, other, 0), null);
  assert.equal(pit.settlePitCareerWin(initial, owner, 2), null);
  let save = initial;
  for (let i = 0; i < 18; i++) {
    const previous = save;
    save = pit.settlePitCareerWin(previous, owner, i);
    assert.equal(save.profile.honor - previous.profile.honor, i % 3 === 2 ? pit.pitCareerHonor((i + 1) / 3) : 0);
    assert.equal(pit.settlePitCareerWin(save, owner, i), save);
    save = read(save).save;
    assert.equal(save.pitCareer.completedEvents, i + 1);
  }
  assert.equal(save.profile.honor, originalHonor + 210);
  assert.equal(pit.settlePitCareerWin(save, owner, 18), null);
  for (const bad of [{owner: other}, {completedEvents: 19}, {completedEvents: 1.5}])
    assert.equal(read({...save, pitCareer: {...save.pitCareer, ...bad}}).failure, "invalid-save");
  assert.equal(read({...save, pitCareer: {...save.pitCareer, version:2}}).failure, "future-version");
});

function careerDisk() {
  const values = new Map();
  let unreadable = false;
  return {
    fail: "",
    getItem(name) {
      if (name === pit.SAVE_STORAGE_KEY && unreadable) {
        unreadable = false;
        throw new Error("readback");
      }
      return values.get(name) ?? null;
    },
    setItem(name, value) {
      if (name === pit.SAVE_STORAGE_KEY && this.fail === "quota") throw new Error("quota");
      values.set(name, value);
      if (name === pit.SAVE_STORAGE_KEY && this.fail === "readback") unreadable = true;
    },
    removeItem: name => values.delete(name),
  };
}
function readPrimary(disk) {
  // Storage already contains the exact serialized primary. The read() helper
  // above is for in-memory objects and would JSON-encode this string twice.
  const serialized = disk.getItem(pit.SAVE_STORAGE_KEY);
  assert.equal(typeof serialized, "string");
  const parsed = pit.parseSaveImport(serialized);
  assert.equal(parsed.failure, null);
  assert.equal(parsed.save.createdAt, owner);
  return parsed.save;
}
function write(save, disk) {
  const result = pit.writeSaveWithStatus(save, disk);
  assert.equal(result.persisted, true, result.failure ?? "career");
  const persisted = readPrimary(disk);
  assert.deepEqual(persisted.pitCareer, result.save.pitCareer);
  assert.equal(persisted.profile.honor, result.save.profile.honor);
  assert.deepEqual(persisted.honorSourcesV169, result.save.honorSourcesV169);
  return persisted;
}
function throughRelay(disk) {
  const fresh = pit.defaultSave(owner);
  fresh.profile.honor = 1499;
  let save = write(fresh, disk);
  for (const index of [0, 1]) save = write(pit.settlePitCareerWin(save, owner, index), disk);
  return save;
}

test("first title uses five registered encounters, carried health and an optional replay without a writer", () => {
  for (const bad of [1, -1, 0.5, 18]) assert.equal(pit.startPitCareerAttempt(0, bad), null);
  let save = pit.defaultSave(owner), writes = 0;
  const commit = (index, rules) => {
    assert.equal(rules, pit.PIT_CAREER_RULES_VERSION);
    save = pit.settlePitCareerWin(save, owner, index);
    assert(save);
    writes++;
    return true;
  };
  const lost = pit.pitCareerVerdict(pit.startPitCareerAttempt(0, 0), false, 0);
  assert.equal(pit.confirmPitCareerVerdict(lost, commit).phase, "lost");
  assert.equal(writes, 0);
  const seen = new Set();
  for (const event of events.slice(0, 3)) {
    let run = pit.startPitCareerAttempt(save.pitCareer?.completedEvents ?? 0, event.index);
    for (const [leg, rival] of event.rivals.entries()) {
      seen.add(rival.id);
      assert.equal(run.leg, leg);
      const state = pit.preparePitCareerDuel(
        pit.createPitCombatState("jungle-hunter", rival.id, { arenaId: rival.stageId }),
        { tier: 1, champion: event.kind === "champion", remainingHealth: run.hp });
      if (leg) assert.equal(state.fighters[0].health, run.hp);
      state.fighters[0].health -= 10;
      state.fighters[1].health = 0;
      const result = pit.stepPitCombat(state);
      assert.equal(result.phase, "match-over");
      const verdict = pit.pitCareerVerdict(run, result.matchWinnerId === "jungle-hunter", result.fighters[0].health);
      const next = pit.confirmPitCareerVerdict(verdict, commit);
      if (leg + 1 < event.rivals.length) {
        assert.equal(next.phase, "between");
        assert.equal(next.hp, result.fighters[0].health);
        assert.equal(writes, 1);
        run = { ...next, phase: "fight" };
      } else {
        assert.equal(next.phase, "earned");
        assert.equal(pit.confirmPitCareerVerdict(next, commit), next);
      }
    }
  }
  assert.equal(seen.size, 5);
  assert.equal(writes, 3);
  assert.equal(save.profile.honor, 10);
  const replay = pit.pitCareerVerdict(pit.startPitCareerAttempt(3, 2), true, 1);
  assert.equal(pit.confirmPitCareerVerdict(replay, commit).phase, "earned");
  assert.equal(writes, 3);
});

test("champion receipt cannot promote the ritual rank or be stripped, replayed or moved to another owner", () => {
  const disk = careerDisk();
  const prior = throughRelay(disk);
  const candidate = pit.settlePitCareerWin(prior, owner, 2);
  const conflict = next => assert.equal(pit.writeSaveWithStatus(next, disk).failure, "save-conflict");
  conflict({ ...candidate, honorSourcesV169: undefined });
  conflict({ ...candidate, profile: { ...candidate.profile, honor: 5000 } });
  conflict({ ...candidate, pitCareer: { ...candidate.pitCareer, completedEvents: 4 } });
  const won = write(candidate, disk);
  assert.equal(won.profile.honor, 1509);
  assert.equal(won.profile.rankId, "young-blood");
  assert.equal(won.honorSourcesV169.outsideBalance, 10);
  assert.deepEqual(won.honorSourcesV169.entries.filter(e => e.source === "pit-career"),
    [{ id: "pit-career:v1:champion-1", source: "pit-career", delta: 10 }]);
  assert.equal(pit.settlePitCareerWin(won, other, 2), null);
  conflict({ ...won, pitCareer: prior.pitCareer });
  conflict({ ...won, pitCareer: undefined });
  conflict({ ...won, honorSourcesV169: undefined });
  const again = write(pit.settlePitCareerWin(won, owner, 2), disk);
  assert.equal(again.profile.honor, 1509);
  assert.deepEqual(again.honorSourcesV169, won.honorSourcesV169);
});

test("the same held verdict survives quota refusal and uncertain readback with one durable payment", () => {
  const disk = careerDisk();
  const prior = throughRelay(disk);
  const verdict = pit.pitCareerVerdict(pit.startPitCareerAttempt(2, 2), true, 1);
  let result;
  const attempt = index => {
    result = pit.writeSaveWithStatus(pit.settlePitCareerWin(prior, owner, index), disk);
    return result.persisted;
  };
  disk.fail = "quota";
  assert.equal(pit.confirmPitCareerVerdict(verdict, attempt), verdict);
  assert.equal(pit.reconcileSaveWrite(result, owner, disk).status, "retry");
  const afterRefusal = readPrimary(disk);
  assert.equal(afterRefusal.pitCareer.completedEvents, 2);
  assert.equal(afterRefusal.profile.honor, 1499);
  assert.deepEqual(afterRefusal.honorSourcesV169, prior.honorSourcesV169);
  disk.fail = "readback";
  assert.equal(pit.confirmPitCareerVerdict(verdict, attempt), verdict);
  disk.fail = "";
  const confirmed = pit.reconcileSaveWrite(result, owner, disk);
  assert.equal(confirmed.status, "confirmed");
  assert.equal(confirmed.save.profile.honor, 1509);
  const primary = readPrimary(disk);
  assert.equal(primary.pitCareer.completedEvents, 3);
  assert.equal(primary.profile.honor, 1509);
  assert.equal(primary.honorSourcesV169.entries.filter(entry => entry.source === "pit-career").length, 1);
  const accepted = pit.confirmPitCareerVerdict(verdict,
    index => pit.settlePitCareerWin(confirmed.save, owner, index) === confirmed.save);
  assert.equal(accepted.phase, "earned");
  assert.equal(pit.reconcileSaveWrite(result, owner, disk).status, "refused");
});

test("legacy title without a ledger is preserved without backpay, including after a later championship", () => {
  const legacy = pit.defaultSave(owner);
  legacy.pitCareer = { version: 1, owner, completedEvents: 3 };
  legacy.profile.honor = 10;
  const disk = careerDisk();
  let save = write(legacy, disk);
  assert.equal(pit.settlePitCareerWin(save, owner, 2), save);
  for (const i of [3, 4, 5]) save = write(pit.settlePitCareerWin(save, owner, i), disk);
  assert.equal(save.profile.honor, 30);
  assert.equal(save.honorSourcesV169.outsideBalance, 20);
  assert.deepEqual(save.honorSourcesV169.entries.filter(e => e.source === "pit-career").map(e => e.id),
    ["pit-career:v1:champion-2"]);
});

test("registration reads the real primary, rejects a competing entry and releases only its own places", async () => {
  const disk = careerDisk();
  const reserve = () => pit.registerPitCareer(owner, 0, 0, disk);
  assert.match((await reserve()).reason, /inaccessible/);
  disk.setItem(pit.SAVE_STORAGE_KEY, "{");
  assert.match((await reserve()).reason, /inaccessible/);
  disk.setItem(pit.SAVE_STORAGE_KEY, JSON.stringify(pit.defaultSave(other)));
  assert.match((await reserve()).reason, /autre campagne/);
  disk.removeItem(pit.SAVE_STORAGE_KEY);
  write(pit.defaultSave(owner), disk);
  const primary = disk.getItem(pit.SAVE_STORAGE_KEY);
  assert.match((await pit.registerPitCareer(owner, 0, 1, disk)).reason, /correspond/);
  const first = await reserve();
  assert.equal(first.attempt?.phase, "registered", first.reason);
  try {
    assert.match((await reserve()).reason, /déjà inscrit/);
    assert.match(first.ticket.enter({ ...first.attempt }, 0), /correspond/);
    assert.match(first.ticket.enter(first.attempt, 1), /correspond/);
  } finally { first.ticket.release(); }
  const next = await reserve();
  assert(next.ticket, next.reason);
  try {
    first.ticket.release();
    assert.match(first.ticket.enter(first.attempt, 0), /correspond/);
    assert.match((await reserve()).reason, /déjà inscrit/);
    assert.equal(disk.getItem(pit.SAVE_STORAGE_KEY), primary);
  } finally { next.ticket.release(); }
  // Re-entry without a timer must not race the previous Web Lock release.
  for (let turn = 0; turn < 4; turn++) {
    const current = await reserve();
    assert.equal(current.attempt?.phase, "registered", current.reason);
    try {
      assert.match((await reserve()).reason, /déjà inscrit/);
    } finally { current.ticket.release(); }
  }
  assert.equal(disk.getItem(pit.SAVE_STORAGE_KEY), primary);
});

test("a real injury needs stabilization, while a stabilized condition does not bar the hunter", () => {
  const save = pit.defaultSave(owner);
  const injury = pit.recordPlayerSevereInjuryV1(save.prostheticsV1, owner, {
    id: "pit-trauma", sessionId: "before-pit", missionId: "hunt", source: "severe-incapacitation",
    severity: "serious", slot: "torso", at: owner,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert(injury.ok, injury.reason);
  const hurt = { ...save, prostheticsV1: injury.state };
  assert.match(pit.pitCareerAbsence(hurt), /stabiliser/);
  const care = pit.transactPlayerProstheticsV1(injury.state, {
    ownerCreatedAt: owner, clanMarks: 0, isBadBlood: false, now: other,
    presence: { kind: "ship", roomId: "medbay", atTreatmentStation: true },
  }, { id: "pit-care", expectedRevision: injury.state.revision, action: "stabilize", slot: "torso" });
  assert(care.ok, care.reason);
  assert.equal(care.state.limbs.torso.condition, "disabled");
  assert.equal(pit.pitCareerAbsence({ ...save, prostheticsV1: care.state }), null);
  assert.equal(injury.state.limbs.torso.stabilized, false);
});

test("a relay rechecks the hunt, cursor and roster without losing HP or accepting a duplicate verdict", async () => {
  const disk = careerDisk();
  const fresh = write(pit.defaultSave(owner), disk);
  const prior = write(pit.settlePitCareerWin(fresh, owner, 0), disk);
  const primary = disk.getItem(pit.SAVE_STORAGE_KEY);
  const reserve = () => pit.registerPitCareer(owner, 1, 1, disk);
  const hunt = JSON.stringify({ version: 1, runtimeRevision: 1, ownerSaveCreatedAt: owner, missionId: "hunt",
    difficultyId: "normal", encounterRun: 1, runId: "other-run", sequence: 0, startedAt: owner, savedAt: owner,
    configuration: {}, snapshot: {}, retryCheckpoint: null });
  disk.setItem(pit.ACTIVE_HUNT_STORAGE_KEY, hunt);
  assert.match((await reserve()).reason, /chasse attend/);
  disk.removeItem(pit.ACTIVE_HUNT_STORAGE_KEY);
  const { ticket, attempt, reason } = await reserve();
  assert(ticket, reason);
  try {
    const duel = ticket.enter(attempt, 1);
    assert.equal(duel.phase, "fight");
    assert.match(ticket.enter(attempt, 1), /correspond/);
    const paused = ticket.verdict(duel, true, 37);
    assert.equal(paused.phase, "between");
    assert.equal(ticket.verdict(duel, true, 100), null);
    assert.match(ticket.enter({ ...paused, hp: 100 }, 1), /correspond/);
    disk.setItem(pit.ACTIVE_HUNT_STORAGE_KEY, hunt);
    assert.match(ticket.enter(paused, 1), /chasse attend/);
    assert.equal(disk.getItem(pit.ACTIVE_HUNT_STORAGE_KEY), hunt);
    disk.removeItem(pit.ACTIVE_HUNT_STORAGE_KEY);
    disk.setItem(pit.SAVE_STORAGE_KEY, JSON.stringify(pit.settlePitCareerWin(prior, owner, 1)));
    assert.match(ticket.enter(paused, 1), /correspond/);
    disk.setItem(pit.SAVE_STORAGE_KEY, primary);
    const rival = events[1].rivals[1];
    try {
      events[1].rivals[1] = events[1].rivals[0];
      assert.match(ticket.enter(paused, 1), /indisponible/);
    } finally { events[1].rivals[1] = rival; }
    const second = ticket.enter(paused, 1);
    assert.equal(second.leg, 1);
    assert.equal(second.hp, 37);
    const last = ticket.enter(ticket.verdict(second, true, 6), 1);
    assert.equal(last.hp, 6);
    const verdict = ticket.verdict(last, true, 1);
    assert.equal(verdict.phase, "unsaved");
    assert.match((await reserve()).reason, /déjà inscrit/);
    assert.equal(disk.getItem(pit.SAVE_STORAGE_KEY), primary);
    assert.equal(ticket.verdict(last, true, 1), null);
  } finally { ticket.release(); }
});
