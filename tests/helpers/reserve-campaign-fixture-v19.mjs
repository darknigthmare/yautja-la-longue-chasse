import assert from "node:assert/strict";

/** Admitted Elder prerequisites and an already populated reserve are fixtures.
 * The written hives, foundation, claim and nine defenses use real reducers.
 * This does not claim that the regional campaign was traversed. */
export function reserveCampaignFixtureV19(api, { masked = true, civilians = 1 } = {}) {
  const owner = "2026-12-01T10:00:00.000Z";
  let save = api.defaultSave(owner);
  save.profile.honor = 13_000;
  assert.ok(save.appearance.biomaskId, "the production default supplies a known mask");
  if (!masked) save.appearance.biomaskId = null;
  const leaderContext = { owner, rank: "elder", honor: 13_000, reserveSurveyArchived: true };
  let leader = api.emptyClanLeaderV212(owner);
  const leaderAct = command => {
    const result = api.actClanLeaderV212(leader, command, leaderContext);
    assert.ok(result.ok, result.message); leader = result.state;
  };
  for (const hive of api.WRITTEN_HIVES_V212) {
    for (let step = 0; step < 600 && !leader.hives[hive.id]?.crest; step++) {
      const current = leader.hives[hive.id], run = current?.descent.run;
      const action = !run ? "enter" : run.enemyHealth === 0 ? run.floor >= 5 ? "extract" : "advance"
        : run.lane === api.queenDescentDanger(run.floor, run.turn).opening ? "strike" : "guard";
      leaderAct({ type: "hive", hiveId: hive.id, action, revision: current?.descent.revision ?? 0 });
    }
    assert.ok(leader.hives[hive.id]?.crest);
  }
  for (const command of [{ type: "choose-path", path: "fondation" }, { type: "recruit", followerId: "saar" },
    { type: "recruit", followerId: "vek" }, { type: "declare", name: "Les Veilleurs" }, { type: "claim-reserve" }]) leaderAct(command);
  save = api.normalizeSave({ ...save, clanLeaderV212: leader });
  assert.ok(save.clanLeaderV212?.leads && save.clanLeaderV212?.reserveCeded);
  const context = api.endgameContextFromSaveV213(save);
  let endgame = { ...api.emptyEndgameV213(owner), reserve: Array(civilians).fill("civilian") };
  const act = command => {
    const result = api.actEndgameV213(endgame, command, context);
    assert.ok(result.ok, result.message); endgame = result.state;
  };
  const counter = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
  for (const territory of api.RESERVE_TERRITORIES_V213) for (let defense = 0; defense < api.TERRITORY_HOLD_V213; defense++) {
    act({ type: "defend-start", territory: territory.id });
    for (let step = 0; step < 80 && endgame.intrusion; step++) {
      const { view, index } = endgame.intrusion, hunt = api.INTRUDERS_V213[index];
      const cue = hunt.cues[(hunt.vitality - view.targetHealth) % hunt.cues.length];
      act({ type: "defend", action: view.phase === "decision" ? "spare" : view.opening ? "strike" : counter[cue.kind] });
    }
    assert.equal(endgame.intrusion, null);
  }
  assert.ok(endgame.warlord);
  return api.normalizeSave({ ...save, endgameV213: endgame });
}
