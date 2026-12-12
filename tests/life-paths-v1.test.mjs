import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves } from "./helpers/first-interstellar-fixture-v173.mjs";
import { conquestAdmissionR2M037 } from "./helpers/war-conquest-r2-m037.mjs";
import { createCadetMentorQaCampaignV25 } from "./fixtures/cadet-mentors-v25/campaign.mjs";

// The shared qa is the real homeworldSceneSsrV78 TypeScript loader. These tests
// drive reducers and recorded gestures; no gameplay module is replaced.
const life = qa.load("app/game/systems/lifePathsV1.ts");
const justice = qa.load("app/game/systems/justice.ts");
const chronicles = qa.load("app/game/systems/clanChronicle.ts");
const heritage = qa.load("app/game/systems/heritageV152.ts");
const residence = qa.load("app/game/systems/companionResidence.ts");
const training = qa.load("app/game/systems/companionTrainingV23.ts");
const mentorship = qa.load("app/game/systems/apprenticeMentorshipV2.ts");
const clanInterior = qa.load("app/game/systems/clanShipInterior.ts");
const leader = qa.load("app/game/systems/clanLeaderV212.ts");
const descent = qa.load("app/game/systems/queenDescent.ts");
const war = qa.load("app/game/systems/warConquestR2M037.ts");
const OWNER = "2026-12-01T10:00:00.000Z";
const SEALED = "2026-12-02T10:00:00.000Z";
const NOW = "2026-12-03T10:00:00.000Z";
const clone = value => JSON.parse(JSON.stringify(value));
const repeat = (count, value) => Array.from({ length: count }, () => value);

function adult(rankId = "blooded") {
  const save = saves.defaultSave(OWNER);
  // Compatibility fixture: an existing adult campaign, no invented new rite.
  save.profile = { ...save.profile, rankId, acquiredRankIdV166: rankId,
    honor: rankId === "elder" ? 12500 : 1500 };
  save.statistics = { ...save.statistics, missionsCompleted: 3 };
  return save;
}
function order(save, command, now = NOW) {
  return life.actLifePathV1(save, { ...command, expectedRevision: save.lifePathsV1?.revision ?? 0 }, now);
}
function act(save, command, now = NOW) {
  const before = JSON.stringify(save);
  const result = order(save, command, now);
  assert.equal(result.ok, true, `${JSON.stringify(command)}: ${result.message}`);
  assert.equal(JSON.stringify(save), before, "a career action does not mutate its campaign");
  assert.equal(life.inspectLifePathsV1(result.state, save.createdAt).status, "valid");
  const next = { ...save, lifePathsV1: result.state };
  assert.equal(life.lifePathsSuccessorV1(save, next), true, "one real command passes the save successor gate");
  return next;
}

// Independent geometric route planner: hazards are excluded, and objectives
// are visited in their authored order. Only public movement inputs are emitted.
function safeRoute(mission, start, predicate) {
  const queue = [{ ...start, actions: [] }], visited = new Set([`${start.x},${start.y}`]);
  const deltas = [["up", 0, -1], ["down", 0, 1], ["left", -1, 0], ["right", 1, 0]];
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const here = queue[cursor];
    if (predicate(here)) return here;
    for (const [action, dx, dy] of deltas) {
      const x = here.x + dx, y = here.y + dy, key = `${x},${y}`;
      if (visited.has(key) || x < 0 || y < 0 || x >= mission.width || y >= mission.height ||
          [...mission.walls, ...mission.hazards].some(p => p.x === x && p.y === y)) continue;
      visited.add(key); queue.push({ x, y, actions: [...here.actions, action] });
    }
  }
  throw Error(`No safe physical route in ${mission.id}`);
}
function solution(mission) {
  let position = mission.start;
  const actions = [];
  for (const goal of mission.objectives) {
    position = safeRoute(mission, position, p => Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) <= 1);
    actions.push(...position.actions, "interact");
  }
  position = safeRoute(mission, position, p => p.x === mission.exit.x && p.y === mission.exit.y);
  return [...actions, ...position.actions, "extract"];
}
function finish(save, id, settle = true) {
  save = act(save, { type: "start", missionId: id });
  for (const action of solution(life.lifePathMissionV1(id))) save = act(save, { type: "field", action });
  assert.equal(life.getLifePathViewV1(save).active.run.phase, "complete");
  return settle ? act(save, { type: "settle" }) : save;
}
function judicialOrigin(choice, response) {
  let state = justice.applyJusticeAction(justice.defaultJusticeProgress(), { type: "choose-origin", choice }).progress;
  if (!response) return state;
  for (const command of [
    { type: "transmit-evidence", evidenceId: choice === "resale" ? "cargo-recording" : "forged-signature", jurisdictionId: "homeworld" },
    { type: "identify", source: "transponder", jurisdictionId: "homeworld" },
    { type: "request-control", jurisdictionId: "homeworld" },
    { type: "answer-control", response },
  ]) {
    const result = justice.applyJusticeAction(state, command);
    assert.equal(result.ok, true, result.message); state = result.progress;
  }
  return state;
}

test("the 21 authored operations have physical routes, ordered objectives and a separate return", () => {
  assert.equal(life.LIFE_PATH_MISSIONS_V1.length, 21);
  assert.equal(new Set(life.LIFE_PATH_MISSIONS_V1.map(m => m.id)).size, 21);
  assert.deepEqual(life.LIFE_PATH_IDS_V1, ["bad-blood", "exile", "enforcer", "mentor", "adjutant", "federation"]);
  for (const mission of life.LIFE_PATH_MISSIONS_V1) {
    const tape = solution(mission);
    assert.ok(tape.length < life.LIFE_FIELD_TURN_LIMIT_V1, mission.id);
    const returning = life.replayLifeFieldV1(mission.id, tape.slice(0, -1));
    assert.equal(returning.phase, "field", `${mission.id}: objectives alone are not extraction`);
    assert.deepEqual(returning.done, mission.objectives.map(o => o.id));
    const finished = life.replayLifeFieldV1(mission.id, tape);
    assert.equal(finished.phase, "complete", mission.id);
    assert.equal(finished.health, 4, `${mission.id}: safe route preserves the group`);
    assert.equal(finished.x, mission.exit.x); assert.equal(finished.y, mission.exit.y);
    assert.equal(life.replayLifeFieldV1(mission.id, [...tape, "wait"]), null, "a closed outing accepts no extra gestures");
  }
});

test("walls, boundaries, distant objectives and premature extraction do not spend a turn", () => {
  const mission = life.lifePathMissionV1("BB-01"), initial = life.lifeFieldStartV1(mission);
  for (const invalid of ["left", "down", "interact", "extract", "teleport"])
    assert.equal(life.lifeFieldStepV1(mission, initial, invalid), null);
  const atWall = life.replayLifeFieldV1(mission.id, ["right", "up"]);
  assert.equal(life.lifeFieldStepV1(mission, atWall, "right"), null);
  assert.deepEqual(atWall.history, ["right", "up"]);
  const laterObjective = safeRoute(mission, initial, p => p.x === 1 && p.y === 0);
  const tooSoon = life.replayLifeFieldV1(mission.id, laterObjective.actions);
  assert.equal(life.lifeFieldStepV1(mission, tooSoon, "interact"), null, "standing by the third objective cannot bypass the first two");
  assert.deepEqual(initial, life.lifeFieldStartV1(mission));
});

test("danger follows its rhythm, removes safety margins and never awards a failed outing", () => {
  const mission = life.lifePathMissionV1("BB-01");
  let run = life.replayLifeFieldV1(mission.id, ["up", "up", "up", "right", "right", "right"]);
  assert.equal(run.health, 4); assert.equal(run.turn, 6);
  run = life.lifeFieldStepV1(mission, run, "wait");
  assert.equal(run.health, 3, "turn 7 is the authored danger window");
  while (run.phase === "field") run = life.lifeFieldStepV1(mission, run, "wait");
  assert.equal(run.phase, "failed"); assert.equal(run.health, 0);
  assert.deepEqual(run.done, []); assert.equal(life.lifeFieldStepV1(mission, run, "extract"), null);
});

test("96 turns end an outing; abandon and retry preserve failures without rewards or phantom deaths", () => {
  let save = act(adult("adjutant"), { type: "start", missionId: "EN-01" });
  const profile = clone(save.profile), statistics = clone(save.statistics);
  for (let i = 0; i < 96; i++) save = act(save, { type: "field", action: "wait" });
  assert.equal(life.getLifePathViewV1(save).active.run.phase, "failed");
  assert.equal(order(save, { type: "field", action: "wait" }).ok, false);
  assert.equal(order(save, { type: "settle" }).ok, false);
  save = act(save, { type: "abandon" });
  assert.equal(save.lifePathsV1.failureCounts["EN-01"], 1);
  assert.deepEqual(save.lifePathsV1.completed, []);
  save = finish(save, "EN-01");
  assert.equal(save.lifePathsV1.failureCounts["EN-01"], 1);
  assert.deepEqual(save.profile, profile); assert.deepEqual(save.statistics, statistics);
  assert.equal(save.hardcoreV155?.death, undefined);
});

test("Enforcer appointment, pursuit and return are earned sequentially and cannot be duplicated", () => {
  const base = adult("adjutant");
  assert.equal(order({ ...base, statistics: { ...base.statistics, missionsCompleted: 2 } }, { type: "start", missionId: "EN-01" }).ok, false);
  assert.equal(order(base, { type: "start", missionId: "EN-02" }).ok, false);
  let save = act(base, { type: "start", missionId: "EN-01" });
  assert.equal(order(save, { type: "start", missionId: "EN-01" }).ok, false);
  assert.equal(order(save, { type: "settle" }).ok, false);
  assert.equal(life.actLifePathV1(save, { type: "field", action: "wait", expectedRevision: 0 }).ok, false);
  for (const action of solution(life.lifePathMissionV1("EN-01"))) save = act(save, { type: "field", action });
  assert.doesNotMatch(life.getLifePathViewV1(save).identity.roles.join(" "), /Enforcer/);
  save = act(save, { type: "settle" });
  assert.ok(life.getLifePathViewV1(save).identity.roles.includes("Enforcer mandaté"));
  assert.equal(order(save, { type: "settle" }).ok, false);
  for (const id of ["EN-02", "EN-03"]) save = finish(save, id);
  assert.deepEqual(save.lifePathsV1.completed.map(r => r.missionId), ["EN-01", "EN-02", "EN-03"]);
  assert.equal(order(save, { type: "start", missionId: "EN-01" }).ok, false);
  assert.deepEqual(save.profile, base.profile, "an office does not mint ranks, gear or honor");
  assert.deepEqual(save.justice, base.justice, "career operations do not manufacture a judicial verdict");
});

test("an open Enforcer panel rechecks authority on every move and debrief; safe withdrawal stays possible", () => {
  const base = finish(adult("adjutant"), "EN-01");
  const unfinished = act(base, { type: "start", missionId: "EN-02" });
  const accusation = judicialOrigin("investigator", "surrender");
  const suspended = { ...unfinished, justice: accusation };
  assert.equal(order(suspended, { type: "field", action: "wait" }).ok, false);
  assert.equal(order(suspended, { type: "settle" }).ok, false);
  assert.ok(life.getLifePathViewV1(suspended).identity.roles.includes("Enforcer · mandat suspendu"));
  const withdrawal = act(suspended, { type: "abandon" });
  assert.equal(withdrawal.lifePathsV1.failureCounts["EN-02"], 1);
  assert.deepEqual(withdrawal.justice, accusation);
  const returned = finish(base, "EN-02", false);
  assert.equal(order({ ...returned, justice: accusation }, { type: "settle" }).ok, false,
    "completed geometry alone cannot restore a suspended mandate");
  let cleared = justice.applyJusticeAction(accusation, { type: "inspect-alibi" }).progress;
  cleared = justice.applyJusticeAction(cleared, { type: "resolve-case", incidentId: "falsified-mark-case", method: "exoneration" }).progress;
  const restored = act({ ...returned, justice: cleared }, { type: "settle" });
  assert.ok(life.getLifePathViewV1(restored).identity.roles.includes("Enforcer mandaté"));
});

test("voluntary exile and established Bad Blood open distinct outings without inventing crimes", () => {
  const base = adult("adjutant");
  assert.equal(order(base, { type: "start", missionId: "BB-01" }).ok, false);
  assert.equal(order(base, { type: "start", missionId: "EX-01" }).ok, false);
  let exile = { ...base, justice: judicialOrigin("rupture") };
  for (const id of ["EX-01", "EX-02", "EX-03"]) exile = finish(exile, id);
  assert.equal(exile.justice.declaration, "exiled");
  assert.deepEqual(exile.justice.warrants, []);
  assert.equal(order(exile, { type: "start", missionId: "BB-01" }).ok, false);
  assert.equal(order(exile, { type: "start", missionId: "EN-01" }).ok, false);
  let bad = judicialOrigin("resale", "cooperate");
  const defiance = justice.applyJusticeAction(bad, { type: "defy-warrant" });
  assert.equal(defiance.ok, true, defiance.message); bad = defiance.progress;
  let outlaw = { ...base, justice: bad };
  for (const id of ["BB-01", "BB-02", "BB-03"]) outlaw = finish(outlaw, id);
  assert.equal(outlaw.justice.declaration, "bad-blood");
  assert.deepEqual(outlaw.justice, bad, "underworld contacts cannot erase the authentic judicial record");
  assert.equal(order(outlaw, { type: "start", missionId: "EN-01" }).ok, false);
});

test("career archives reject malformed history, foreign owners, future versions and invented completions", () => {
  const save = finish(adult("adjutant"), "EN-01"), state = save.lifePathsV1;
  assert.equal(life.inspectLifePathsV1(undefined, OWNER).status, "absent");
  assert.equal(life.inspectLifePathsV1({ version: 2 }, OWNER).status, "future-version");
  const variants = [
    { ...state, ownerCreatedAt: SEALED }, { ...state, arbitraryTitle: "Enforcer" },
    { ...state, completed: [...state.completed, state.completed[0]] },
    { ...state, completed: [{ missionId: "EN-01", history: ["extract"] }] },
    { ...state, completed: [{ missionId: "EN-02", history: solution(life.lifePathMissionV1("EN-02")) }] },
    { ...state, failureCounts: { "EN-01": -1 } }, { ...state, revision: 1.5 },
    { ...state, lastCommand: { type: "settle", expectedRevision: 0 } },
    { ...state, active: { missionId: "EN-02", history: repeat(97, "wait") } },
  ];
  for (const raw of variants) {
    assert.equal(life.inspectLifePathsV1(raw, OWNER).status, "invalid-save");
    assert.equal(order({ ...save, lifePathsV1: raw }, { type: "start", missionId: "EN-02" }).ok, false);
  }
  const foreign = { ...save, createdAt: SEALED };
  assert.equal(order(foreign, { type: "start", missionId: "EN-02" }).ok, false);
  assert.equal(life.lifePathsSuccessorV1(save, { ...save, lifePathsV1: undefined }), false);
  assert.equal(life.lifePathsSuccessorV1(adult("adjutant"), save), false, "many earned steps cannot be smuggled into one transaction");
  const round = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(round.save, round.failure); assert.deepEqual(round.save.lifePathsV1, state);
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...save, lifePathsV1: { version: 2 } })).failure, "future-version");
});

function trainCadet(save, id) {
  const point = clanInterior.CLAN_SHIP_INTERIOR_ROOMS.entrainement.servicePoint;
  const perform = command => {
    const result = residence.actCompanionResidence({ ...command, ownerCreatedAt: save.createdAt,
      expectedRevision: save.companionResidence.revision }, {
      save, selectedShipId: "classic-predator-spaceship", ownedShipIds: ["classic-predator-spaceship", "wolf-ship"],
      active: true, site: "clan", observation: { site: "clan", roomId: "entrainement", x: point.x, y: point.y },
    });
    assert.equal(result.accepted, true, result.message);
    save = { ...save, companionResidence: result.state, profile: { ...save.profile, clanMarks: result.clanMarks },
      ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) };
  };
  perform({ type: "begin-cadet-drill", id });
  for (const step of training.cadetDrillProgramV23(id).stages)
    perform({ type: "cadet-drill-choice", id, stepId: step.id, choiceId: step.choices.find(c => c.accepted).id });
  assert.equal(residence.inspectCompanionResidence(save.companionResidence, save.createdAt).status, "valid");
  assert.equal(residence.evaluateCompanionResidenceCampaign(save.companionResidence, save).allowed, true);
  return save;
}

test("each consenting cadet needs its own real training receipt; one apprentice cannot lend proof to the other", () => {
  const missing = adult("elder");
  assert.equal(order(missing, { type: "start", missionId: "MS-01" }).ok, false);
  assert.equal(order({ ...missing, companionResidence: { members: [{ id: "cadet-sable", relation: "active" }] } },
    { type: "start", missionId: "MS-01" }).ok, false);
  let save = createCadetMentorQaCampaignV25();
  assert.match(order(save, { type: "start", missionId: "MS-01" }).message, /rang Elder/, "the Bible opens mentorship at Elder");
  save.profile = { ...save.profile, rankId: "elder", acquiredRankIdV166: "elder", honor: Math.max(12500, save.profile.honor) };
  assert.equal(order(save, { type: "start", missionId: "MS-01" }).ok, false, "recruitment alone is insufficient");
  save = trainCadet(save, "cadet-sable");
  assert.equal(order(save, { type: "start", missionId: "MC-01" }).ok, false);
  const originalRank = clone(save.profile), originalTraining = clone(save.companionResidence.trainingV23);
  save = finish(save, "MS-01");
  assert.equal(order(save, { type: "start", missionId: "MS-02" }).ok, false, "second chapter needs a second hunt-backed training");
  assert.deepEqual(save.profile, originalRank);
  assert.deepEqual(save.companionResidence.trainingV23, originalTraining, "career outings cannot manufacture cadet training or Blooded rites");
  save = trainCadet(save, "cadet-cendre");
  save = finish(save, "MC-01");
  assert.equal(order(save, { type: "start", missionId: "MC-02" }).ok, false);
  assert.equal(life.getLifePathViewV1(save).apprentices.length, 2);
  assert.deepEqual(life.getLifePathViewV1(save).apprentices.map(a => a.stage), ["Lecture de piste", "Lecture de piste"]);

  // The new personal circle is a separate course. Accepting it must not hide
  // the old MS/MC outings just played, or turn those outings into V2 lessons.
  save.profile = { ...save.profile, rankId: "elder", acquiredRankIdV166: "elder", honor: Math.max(12500, save.profile.honor) };
  const beforeAccord = clone(save);
  const enrolled = mentorship.actApprenticeMentorshipV2(save, { type: "enroll", id: "cadet-sable", style: "demonstrate", expectedRevision: 0 });
  assert.equal(enrolled.ok, true, enrolled.message);
  assert.deepEqual(save, beforeAccord, "accepting a new course cannot mutate the existing cadet record");
  save = { ...save, apprenticeMentorshipV2: enrolled.state };
  assert.equal(mentorship.apprenticeMentorshipSuccessorV2(beforeAccord, save), true);
  assert.deepEqual(save.lifePathsV1, beforeAccord.lifePathsV1);
  assert.deepEqual(save.companionResidence, beforeAccord.companionResidence);
  assert.deepEqual(save.apprenticeMentorshipV2.records[0].lessons, [], "no unplayed V2 lesson is invented by migration");
  assert.equal(save.apprenticeMentorshipV2.active, null);
  const sable = life.getLifePathViewV1(save).apprentices.find(pupil => pupil.id === "cadet-sable");
  assert.equal(sable.stage, "Accord personnel");
  assert.equal(sable.trust, 50, "this method differs from the cadet's personal preference");
  assert.deepEqual(sable.priorCourse, { stage: "Lecture de piste", trust: 60 }, "the earned older course remains visible alongside the new accord");
  const beforeRead = JSON.stringify(save);
  const living = qa.render("app/game/LifePathsPanelV1.tsx", { save, onAction() { throw Error("read-only SSR"); }, onNavigate() {}, onClose() {} });
  assert.match(living, /Accord personnel · confiance au dernier relevé : 50\/100/);
  assert.match(living, /Cadet de bord : Lecture de piste · confiance conservée : 60\/100/);
  const memory = qa.render("app/game/LifeMemoryV2.tsx", { save });
  assert.match(memory, /Accord personnel · confiance au dernier relevé : 50\/100/);
  assert.match(memory, /Parcours du cadet de bord conservé : Lecture de piste · confiance : 60\/100/);
  assert.doesNotMatch(memory, /<button\b|<select\b/);
  assert.equal(JSON.stringify(save), beforeRead, "both projections preserve the two original journals");
});

test("Adjutant requires the sourced appointment, not a profile label, honor total or invented function", () => {
  const spoof = adult("adjutant");
  assert.equal(order(spoof, { type: "start", missionId: "AD-01" }).ok, false);
  assert.equal(order({ ...spoof, prologue: { chronicle: { functions: ["adjutant"], rankId: "adjutant" } } },
    { type: "start", missionId: "AD-01" }).ok, false);
  // Trusted chapter integration fixture: build every sourced prerequisite and
  // apply the public rite reducer. This is not a claim to have played M029 here.
  let chronicle = chronicles.createClanChronicle();
  const addEvidence = id => {
    const source = chronicles.CHRONICLE_EVIDENCE.find(e => e.id === id);
    const result = chronicles.recordChronicleEvidence(chronicle, { id, sourceId: source.sourceId });
    assert.equal(result.accepted, true); chronicle = result.state;
  };
  addEvidence("intro-begun");
  for (const id of ["nursery-recognition", "quatza-rij-mask-ceremony", "blooding-mark"]) {
    const rite = chronicles.CHRONICLE_RITES.find(r => r.id === id);
    for (const evidence of rite.requiredEvidenceIds) addEvidence(evidence);
    const result = chronicles.performChronicleRite(chronicle, { id, sourceId: rite.sourceId });
    assert.equal(result.accepted, true); chronicle = result.state;
  }
  let save = { ...adult(), prologue: { chronicle } };
  assert.equal(order(save, { type: "start", missionId: "AD-01" }).ok, false);
  const appointment = chronicles.CHRONICLE_RITES.find(r => r.id === "adjutant-appointment");
  for (const evidence of appointment.requiredEvidenceIds) addEvidence(evidence);
  const appointed = chronicles.performChronicleRite(chronicle, { id: appointment.id, sourceId: appointment.sourceId });
  assert.equal(appointed.accepted, true);
  save = { ...save, prologue: { chronicle: appointed.state } };
  const original = clone(save.prologue);
  for (const id of ["AD-01", "AD-02", "AD-03"]) save = finish(save, id);
  assert.deepEqual(save.prologue, original, "pack guidance neither manufactures a title nor promotes its pupils");
});

let federationCampaign;
function federationAdmission() {
  if (federationCampaign) return clone(federationCampaign);
  let save = conquestAdmissionR2M037().traveled;
  for (const action of ["reserve-guard", "resolve-cession", "plan-convoy", "reserve-convoy", "deliver-convoy", "enter",
    "level", ...repeat(7, "right"), "sign", ...repeat(4, "left"), "level", ...repeat(13, "right"), "sign",
    ...repeat(16, "left"), "exit-canyon", "debrief"]) {
    const result = war.advanceConquestR2M037(save, { action, expectedRevision: save.warConquestR2M037?.revision ?? 0 });
    assert.equal(result.ok, true, result.message); save = { ...save, warConquestR2M037: result.state };
  }
  assert.ok(war.conquestReceiptR2M037(save));
  const context = { owner: save.createdAt, rank: "elder", honor: 12500 };
  let state = leader.emptyClanLeaderV212(save.createdAt);
  const command = cmd => {
    const result = leader.actClanLeaderV212(state, cmd, context);
    assert.equal(result.ok, true, result.message); state = result.state;
  };
  for (const hive of leader.WRITTEN_HIVES_V212) {
    const hiveStep = action => command({ type: "hive", hiveId: hive.id, action, revision: state.hives[hive.id]?.descent.revision ?? 0 });
    hiveStep("enter");
    for (let guard = 0; guard < 400 && !state.hives[hive.id]?.crest; guard++) {
      const run = state.hives[hive.id].descent.run;
      if (!run) hiveStep("enter");
      else if (run.enemyHealth === 0) hiveStep(run.floor >= 5 ? "extract" : "advance");
      else hiveStep(run.lane === descent.queenDescentDanger(run.floor, run.turn).opening ? "strike" : "guard");
    }
    assert.equal(state.hives[hive.id]?.crest, true);
  }
  command({ type: "choose-path", path: "fondation" });
  for (const followerId of ["saar", "vek"]) command({ type: "recruit", followerId });
  command({ type: "declare", name: "Clan des Cendres" });
  assert.deepEqual(leader.normalizeClanLeaderV212(state, save.createdAt), state);
  federationCampaign = { ...save, clanLeaderV212: state,
    profile: { ...save.profile, rankId: "elder", acquiredRankIdV166: "elder", honor: 12500 } };
  return clone(federationCampaign);
}

test("federation needs an actual clan title, completed conquest and three distinct played agreements", () => {
  let save = federationAdmission();
  assert.equal(order({ ...save, clanLeaderV212: undefined }, { type: "start", missionId: "FE-01" }).ok, false);
  assert.equal(order({ ...save, clanLeaderV212: { owner: save.createdAt, leads: true } },
    { type: "start", missionId: "FE-01" }).ok, false, "a bare boolean cannot grant a clan title");
  assert.equal(order({ ...save, warConquestR2M037: undefined }, { type: "start", missionId: "FE-01" }).ok, false);
  assert.equal(order({ ...save, warConquestR2M037: { conquestIntroductionResolved: true } },
    { type: "start", missionId: "FE-01" }).ok, false, "free exercises and a flag are not the campaign conquest");
  assert.equal(order(save, { type: "start", missionId: "FE-03" }).ok, false);
  for (const id of ["FE-01", "FE-02", "FE-03"]) {
    assert.equal(order(save, { type: "federate", name: "Les Trois Accords" }).ok, false);
    save = finish(save, id);
  }
  const before = clone(save.clanLeaderV212);
  save = act(save, { type: "federate", name: "Les Trois Accords" });
  const view = life.getLifePathViewV1(save);
  assert.equal(view.federation.mandate, true);
  assert.equal(new Set(view.federation.members).size, 3);
  assert.deepEqual(save.clanLeaderV212, before, "federating never rewrites the clan or awards another reserve");
  assert.equal(order(save, { type: "federate", name: "Duplicate" }).ok, false);
  for (const update of [{ clanLeaderV212: undefined },
    { clanLeaderV212: { ...save.clanLeaderV212, owner: OWNER } }, { warConquestR2M037: undefined },
    { justice: judicialOrigin("investigator", "surrender") }]) {
    const suspended = life.getLifePathViewV1({ ...save, ...update });
    assert.equal(suspended.federation.mandate, false, "current authority must remain valid");
    assert.equal(suspended.federation.members.length, 3, "suspension preserves the earned agreements");
  }
});

test("repeated failed negotiations remain recoverable after three later agreements", () => {
  let save = federationAdmission();
  for (let attempt = 0; attempt < 13; attempt++) {
    save = act(save, { type: "start", missionId: "FE-01" });
    save = act(save, { type: "abandon" });
  }
  for (const id of ["FE-01", "FE-02", "FE-03"]) save = finish(save, id);
  assert.equal(save.lifePathsV1.failureCounts["FE-01"], 13);
  save = act(save, { type: "federate", name: "Accords Retrouvés" });
  assert.equal(life.getLifePathViewV1(save).federation.mandate, true);
  assert.ok(life.getLifePathViewV1(save).federation.cohesion < 100, "withdrawals keep a bounded social cost");
});

function sealedElder() {
  const save = adult("elder");
  const result = heritage.sealHeritageTestamentV152(save, { trigger: "elder-retirement", weaponId: "combistick" }, SEALED);
  assert.equal(result.ok, true, result.reason);
  return { ...save, heritageV152: result.state };
}
test("retirement requires an Elder, a sealed legacy and a settled campaign at a coherent date", () => {
  const command = { type: "retire", acknowledge: true };
  assert.equal(order(adult(), command).ok, false);
  assert.equal(order(adult("elder"), command).ok, false);
  const save = sealedElder();
  assert.equal(order(save, command, "2026-12-01T11:00:00.000Z").ok, false, "retirement cannot precede the sealed testament");
  assert.equal(order({ ...save, justice: judicialOrigin("investigator", "surrender") }, command).ok, false,
    "detention cannot be escaped by closing the chronicle");
  assert.equal(order(act(save, { type: "start", missionId: "EN-01" }), command).ok, false);
  assert.equal(life.actLifePathV1(save, { ...command, acknowledge: false, expectedRevision: 0 }, NOW).ok, false);
  const retired = act(save, command);
  assert.equal(retired.lifePathsV1.retirement.testamentId, save.heritageV152.testament.id);
  assert.deepEqual(retired.heritageV152, save.heritageV152);
  assert.equal(life.lifePathRetiredV1(retired), true);
  assert.equal(order(retired, { type: "start", missionId: "EN-01" }).ok, false);
  assert.equal(order(retired, command).ok, false);
  assert.equal(life.retiredLifeWriteAllowedV1(retired, { ...retired, settings: { ...retired.settings, masterVolume: 0 }, updatedAt: NOW }), true);
  assert.equal(life.retiredLifeWriteAllowedV1(retired, { ...retired, profile: { ...retired.profile, honor: retired.profile.honor + 1 } }), false);
  const round = saves.parseSaveImport(saves.exportSave(retired));
  assert.ok(round.save, round.failure); assert.deepEqual(round.save.lifePathsV1, retired.lifePathsV1);
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...retired, heritageV152: undefined })).failure, "invalid-save");
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...retired, lifePathsV1: { ...retired.lifePathsV1,
    retirement: { ...retired.lifePathsV1.retirement, testamentId: "another-testament" } } })).failure, "invalid-save");
});

test("a fabricated retirement cannot be attached to a different last command or an empty testament", () => {
  const save = act(sealedElder(), { type: "retire", acknowledge: true });
  assert.equal(life.inspectLifePathsV1({ ...save.lifePathsV1,
    retirement: { ...save.lifePathsV1.retirement, testamentId: "" } }, OWNER).status, "invalid-save");
  assert.equal(life.inspectLifePathsV1({ ...save.lifePathsV1,
    lastCommand: { type: "settle", expectedRevision: 0 } }, OWNER).status, "invalid-save");
});

test("the real save writer keeps career revisions atomic and a retired slot read-only except settings", () => {
  const values = new Map(), storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const start = saves.replaceSaveWithStatus(sealedElder(), storage);
  assert.equal(start.persisted, true, start.failure);
  const next = act(start.save, { type: "start", missionId: "EN-01" });
  const written = saves.writeSaveWithStatus(next, storage);
  assert.equal(written.persisted, true, written.failure);
  assert.equal(saves.writeSaveWithStatus(start.save, storage).persisted, false, "stale state cannot erase the outing");
  const withdrawn = saves.writeSaveWithStatus(act(written.save, { type: "abandon" }), storage);
  assert.equal(withdrawn.persisted, true, withdrawn.failure);
  const retired = saves.writeSaveWithStatus(act(withdrawn.save, { type: "retire", acknowledge: true }), storage);
  assert.equal(retired.persisted, true, retired.failure);
  const moved = saves.writeSaveWithStatus({ ...retired.save, profile: { ...retired.save.profile, honor: 13000 } }, storage);
  assert.equal(moved.persisted, false);
  const adjusted = saves.writeSaveWithStatus({ ...retired.save, settings: { ...retired.save.settings, masterVolume: 0.1 } }, storage);
  assert.equal(adjusted.persisted, true, adjusted.failure);
});

test("the Bible's rank table gates Enforcer mandates at Adjutant and mentorship at Elder, without removing an office already served", () => {
  const blooded = adult();
  assert.match(order(blooded, { type: "start", missionId: "EN-01" }).message, /rang Adjutant/);
  assert.equal(order(adult("adjutant"), { type: "start", missionId: "EN-01" }).ok, true);
  const served = finish(adult("adjutant"), "EN-01");
  const demoted = { ...served, profile: { ...served.profile, rankId: "blooded", acquiredRankIdV166: "blooded" } };
  const next = order(demoted, { type: "start", missionId: "EN-02" });
  assert.doesNotMatch(next.message ?? "", /rang Adjutant/, "a served mandate keeps the office open");
  assert.match(order(adult("elite"), { type: "start", missionId: "MS-01" }).message, /rang Elder/);
});
