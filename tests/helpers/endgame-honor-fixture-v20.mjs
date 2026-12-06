import assert from "node:assert/strict";
import { qa, saves, ops, docking } from "./clan-ship-trophy-hearing-fixture.mjs";
import { longMemoryAdmission } from "./long-memory-r2-m055.mjs";

export { qa, saves };
export const endgame = qa.load("app/game/systems/endgameV213.ts");
export const campaign = qa.load("app/game/systems/endgameCampaignV213.ts");
export const memory = qa.load("app/game/systems/longMemoryR2M055.ts");
export const succession = qa.load("app/game/systems/successorTrialR2M054.ts");
const leaderApi = qa.load("app/game/systems/clanLeaderV212.ts");
const queens = qa.load("app/game/systems/queenDescent.ts");
const counter = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
export function endgameActV20(save, command) {
  const result = endgame.actEndgameV213(save.endgameV213, command, campaign.endgameContextFromSaveV213(save));
  assert.ok(result.ok, result.message);
  return { ...save, endgameV213: result.state };
}
export function memoryActV20(save, order) {
  const option = memory.longMemoryView(save.clanShipOperations.longMemory?.orders ?? []).options.find(item => item.id === order);
  assert.ok(option, "available memory order " + order);
  if (save.clanShipDocking.roomId !== option.room) {
    const moved = docking.actClanShipDocking(save.clanShipDocking, { type: "move-room", roomId: option.room }, {
      ownerCreatedAt: save.createdAt, personalShipId: save.clanShipDocking.personalShipId,
    });
    assert.ok(moved.accepted, moved.message);
    save = { ...save, clanShipDocking: moved.state };
  }
  const result = ops.actClanShipOperations(save.clanShipOperations, {
    type: "long-memory", order, expectedRevision: save.clanShipOperations.revision,
  }, { ownerCreatedAt: save.createdAt, campaign: save, docking: save.clanShipDocking });
  assert.ok(result.accepted, result.message);
  return { ...save, clanShipOperations: result.state };
}

/** The upstream admission declares rank/mission receipts; its workshop,
 * Oseris return and successor trial are played through their real reducers.
 * Honor 25,000, archived reserve survey and one prior captive are fixtures.
 * This helper then plays all five written hives, foundation, nine defenses,
 * both fronts, the Queen Mother descent and the actual memory handover. */
export function endgameHonorFixtureV20() {
  let save = longMemoryAdmission();
  save.profile.honor = 25_000;
  let leader = leaderApi.emptyClanLeaderV212(save.createdAt);
  const leaderContext = { owner: save.createdAt, rank: "elder", honor: 25_000, reserveSurveyArchived: true };
  const leaderAct = command => {
    const result = leaderApi.actClanLeaderV212(leader, command, leaderContext);
    assert.ok(result.ok, result.message); leader = result.state;
  };
  for (const hive of leaderApi.WRITTEN_HIVES_V212) {
    for (let guard = 0; guard < 600 && !leader.hives[hive.id]?.crest; guard++) {
      const entry = leader.hives[hive.id], run = entry?.descent.run;
      const action = !run ? "enter" : run.enemyHealth === 0 ? run.floor >= 5 ? "extract" : "advance"
        : run.lane === queens.queenDescentDanger(run.floor, run.turn).opening ? "strike" : "guard";
      leaderAct({ type: "hive", hiveId: hive.id, action, revision: entry?.descent.revision ?? 0 });
    }
    assert.ok(leader.hives[hive.id]?.crest);
  }
  for (const command of [{ type: "choose-path", path: "fondation" }, { type: "recruit", followerId: "saar" },
    { type: "recruit", followerId: "vek" }, { type: "declare", name: "Les Veilleurs" }, { type: "claim-reserve" }]) leaderAct(command);
  save = { ...save, clanLeaderV212: leader, endgameV213: { ...endgame.emptyEndgameV213(save.createdAt), reserve: ["mercenary"] } };
  const act = command => { save = endgameActV20(save, command); };
  function duel(type, get) {
    for (let guard = 0; guard < 80; guard++) {
      const current = get(save.endgameV213); if (!current) return;
      const { hunt, view } = current;
      act({ type, action: view.phase === "decision" ? "spare" : view.opening ? "strike"
        : counter[hunt.cues[(hunt.vitality - view.targetHealth) % hunt.cues.length].kind] });
    }
    throw Error("encounter did not end");
  }
  for (const territory of endgame.RESERVE_TERRITORIES_V213) for (let i = 0; i < endgame.TERRITORY_HOLD_V213; i++) {
    act({ type: "defend-start", territory: territory.id });
    duel("defend", state => state.intrusion && { hunt: endgame.INTRUDERS_V213[state.intrusion.index], view: state.intrusion.view });
  }
  const stages = { warlord: structuredClone(save) };
  function descent(type, get, floor, extra = {}, beforeExtract) {
    for (let guard = 0; guard < 600; guard++) {
      const current = get(save.endgameV213), run = current?.run;
      if (run?.enemyHealth === 0 && run.floor >= floor && beforeExtract) beforeExtract();
      const action = !run ? "enter" : run.enemyHealth === 0 ? run.floor >= floor ? "extract" : "advance"
        : run.lane === queens.queenDescentDanger(run.floor, run.turn).opening ? "strike" : "guard";
      act({ type, ...extra, action, revision: current?.revision ?? 0 });
      if (action === "extract") return;
    }
    throw Error("descent did not end");
  }
  for (const hive of endgame.ADJUDICATOR_HIVES_V213) {
    if (!stages.hive) {
      act({ type: "hive", hiveId: hive.id, action: "enter", revision: 0 });
      stages.hive = structuredClone(save);
    }
    descent("hive", state => state.hives[hive.id]?.descent, 5, { hiveId: hive.id });
  }
  stages.landing = structuredClone(save);
  act({ type: "qm-landing", allocation: [2, 2, 2] });
  stages.front = structuredClone(save);
  duel("qm-front", state => state.queenMother.phase === "fronts" && {
    hunt: endgame.QUEEN_MOTHER_FRONTS_V213[state.queenMother.front], view: state.queenMother.view,
  });
  stages.descent = structuredClone(save);
  descent("qm-descent", state => state.queenMother.descent, endgame.QUEEN_MOTHER_FLOOR_V213, {},
    () => { stages.beforeExtract = structuredClone(save); });
  assert.equal(save.endgameV213.adjudicator, true);
  stages.adjudicator = structuredClone(save);
  save = memoryActV20(save, "begin"); stages.memoryStarted = structuredClone(save);
  for (const order of ["compare-hunt", "compare-collective", "compare-teaching", "choose-collective", "prepare", "handover"]) save = memoryActV20(save, order);
  stages.memoryReady = structuredClone(save);
  const parsed = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(parsed.save, parsed.failure);
  return stages;
}
