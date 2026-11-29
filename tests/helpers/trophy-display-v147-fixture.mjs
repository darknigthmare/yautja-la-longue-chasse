import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./homeworld-scene-ssr-v78.mjs";

export const qa = homeworldSceneSsrV78();
export const saves = qa.load("app/game/save.ts");
export const usage = qa.load("app/game/systems/trophyUsagesV147.ts");
const workshop = qa.load("app/game/systems/trophyWorkshop.ts");
const commit = qa.load("app/game/systems/trophyWorkshopCommitV94.ts");
const { MISSION_BY_ID } = qa.load("app/game/data.ts");
const mission = MISSION_BY_ID["jungle-vey"];
export const owner = "2026-11-29T00:00:00.000Z";
export const time = "2026-11-29T00:10:00.000Z";
export const original = "presentation-v147:vey";
export const hall = { atPersonalTrophyHall: true, personalShipDisplayVisible: true };
export const styled = { patina: "#977d54", support: "#477766", lighting: "#6ba9ef", mount: "pedestal" };

export function preparedTrophy(save, id = original, completedAt = time) {
  let campaign = saves.applyMissionResult(save, {
    missionId: mission.id, difficultyId: save.settings.difficultyId, outcome: "success", score: 75,
    elapsedSeconds: 180, completedObjectiveIds: mission.objectives.map(value => value.id), honorEvents: [],
    trophyQuality: "blooded", trophyClaims: [{
      id, definitionId: mission.trophy.id, targetName: mission.targetName, targetKind: mission.targetKind,
      partId: "skull", condition: "intact", quality: "blooded",
    }],
    kills: 1, scans: 1, secondWindUsed: false, completedAt,
  });
  for (const action of ["clean", "prepare"]) {
    let state = workshop.startTrophyWorkshopGame(workshop.createTrophyWorkshopGame(action, id));
    state = workshop.stepTrophyWorkshopGame(state, workshop.TROPHY_WORKSHOP_TIMING.readyDurationSeconds).state;
    for (const input of state.sequence) {
      const result = workshop.stepTrophyWorkshopGame(state, workshop.TROPHY_WORKSHOP_TIMING.perfectHitSeconds, input);
      assert.ok(result.accepted);
      state = result.state;
    }
    const verified = commit.createTrophyWorkshopCommitV94(campaign, { action, trophyId: id, trophyName: mission.targetName },
      workshop.trophyWorkshopResult(state), undefined, completedAt);
    assert.ok(verified);
    campaign = verified.candidate();
  }
  return campaign;
}

export function installTrophy(save, id = original, installedAt = time, site = "ship") {
  const installed = usage.applyTrophyUsageV147(save, { kind: "display", trophyId: id, site }, installedAt, hall);
  assert.ok(installed);
  return installed;
}
