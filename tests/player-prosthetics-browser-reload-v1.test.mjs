import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { comparePlayerMedicalReloadV1 } from "../scripts/helpers/player-prosthetics-clan-browser-v1.mjs";
import {
  playerTraumaFromFailedHuntV1, recordPlayerSevereInjuryV1,
  transactPlayerProstheticsV1, playerProstheticsSavePatchV1, quotePlayerProsthesisV1,
} from "../app/game/systems/playerProstheticsV1.ts";

const owner = "2026-12-08T10:00:00.000Z";
const at = "2026-12-08T12:00:00.000Z";
const clone = value => JSON.parse(JSON.stringify(value));

// Use the actual injury and transaction functions. Mutations below represent
// corrupt reload results, never fabricated successful medical transactions.
function completedTreatment(place) {
  const presence = place === "clan"
    ? { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true }
    : { kind: "ship", roomId: "medbay", atTreatmentStation: true };
  const trauma = playerTraumaFromFailedHuntV1({ missionId: "jungle-vey", outcome: "failed", secondWindUsed: true,
    completedAt: at }, `reload-${place}`);
  const injured = recordPlayerSevereInjuryV1(undefined, owner, trauma, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(injured.ok, true);
  let save = { createdAt: owner, updatedAt: at,
    profile: { clanMarks: 80, honor: 120, rankId: "elite", acquiredRankIdV166: "elite", playTimeSeconds: 10 },
    prostheticsV1: injured.state };
  const transact = command => {
    const result = transactPlayerProstheticsV1(save.prostheticsV1,
      { ownerCreatedAt: owner, now: at, clanMarks: save.profile.clanMarks, isBadBlood: false, presence },
      { id: `${place}-${command.action}`, expectedRevision: save.prostheticsV1.revision,
        electiveConsentKey: command.acknowledgeElective
          ? quotePlayerProsthesisV1(save.prostheticsV1, command.slot, command.modelId, false).consentKey : undefined,
        ...command });
    assert.equal(result.ok, true, result.message);
    save = { ...save, ...playerProstheticsSavePatchV1(result, save.profile) };
  };
  transact({ action: "restore", slot: "torso" });
  if (place === "clan") transact({ action: "install", slot: "left-arm", modelId: "clan-arm", acknowledgeElective: true });
  assert.equal(save.prostheticsV1.limbs.torso.condition, "sound");
  return save;
}

for (const place of ["ship", "clan"]) {
  test(`${place}: exact clinical reload passes despite legitimate save timestamp and play time changes`, () => {
    const expected = completedTreatment(place), actual = clone(expected);
    actual.updatedAt = "2026-12-08T12:10:00.000Z";
    actual.profile.playTimeSeconds += 30;
    const unchanged = clone(expected);
    const comparison = comparePlayerMedicalReloadV1(expected, actual);
    assert.equal(comparison.passed, true);
    assert.deepEqual(comparison.expected.prostheticsV1, expected.prostheticsV1);
    assert.deepEqual(expected, unchanged, "comparison must not mutate the treatment snapshot");
  });

  test(`${place}: clinical and profile regressions fail with the same marks and receipt count`, () => {
    const expected = completedTreatment(place);
    const corruptions = [
      ["torso becomes disabled again", save => { save.prostheticsV1.limbs.torso.condition = "disabled"; }],
      ["medical revision rolls back", save => { save.prostheticsV1.revision--; }],
      ["receipt content changes", save => { save.prostheticsV1.receipts[0].at = owner; }],
      ["trauma history disappears", save => { save.prostheticsV1.traumas = []; }],
      ["recovery mode changes", save => { save.prostheticsV1.mode = "assisted"; }],
      ["local standing changes", save => { save.prostheticsV1.traditionalistStanding--; }],
      ["medical dossier owner changes", save => { save.prostheticsV1.ownerCreatedAt = at; }],
      ["campaign owner changes", save => { save.createdAt = at; }],
      ["honor is lost", save => { save.profile.honor--; }],
      ["displayed rank is lost", save => { save.profile.rankId = "young-blood"; }],
      ["acquired rank is lost", save => { save.profile.acquiredRankIdV166 = "young-blood"; }],
    ];
    if (place === "clan") corruptions.push(
      ["left-arm prosthesis disappears", save => { save.prostheticsV1.limbs["left-arm"].prosthesis = null; }],
      ["prosthesis model changes", save => { save.prostheticsV1.limbs["left-arm"].prosthesis.modelId = "clan-leg"; }],
      ["prosthesis origin changes", save => { save.prostheticsV1.limbs["left-arm"].prosthesis.reason = "medical"; }],
      ["elective slot history disappears", save => { save.prostheticsV1.electiveSlots = []; }],
    );
    for (const [name, mutate] of corruptions) {
      const actual = clone(expected);
      mutate(actual);
      assert.equal(actual.profile.clanMarks, expected.profile.clanMarks, name);
      assert.equal(actual.prostheticsV1.receipts.length, expected.prostheticsV1.receipts.length, name);
      if (name !== "receipt content changes") assert.deepEqual(actual.prostheticsV1.receipts, expected.prostheticsV1.receipts, name);
      const comparison = comparePlayerMedicalReloadV1(expected, actual);
      assert.equal(comparison.passed, false, name);
      assert.notDeepEqual(comparison.actual, comparison.expected, "report retains the mismatched result");
    }
  });

  test(`${place}: missing medical dossier and a changed balance are rejected`, () => {
    const expected = completedTreatment(place), missing = clone(expected), chargedAgain = clone(expected);
    delete missing.prostheticsV1;
    chargedAgain.profile.clanMarks--;
    assert.equal(comparePlayerMedicalReloadV1(expected, missing).passed, false);
    assert.equal(comparePlayerMedicalReloadV1(expected, chargedAgain).passed, false);
    assert.equal(comparePlayerMedicalReloadV1(expected, null).passed, false);
  });
}

test("both native recipes use the complete comparison and preserve the CI check names", () => {
  const clan = readFileSync(new URL("../scripts/helpers/player-prosthetics-clan-browser-v1.mjs", import.meta.url), "utf8");
  const ship = readFileSync(new URL("../scripts/qa-player-prosthetics-v1.mjs", import.meta.url), "utf8");
  assert.match(clan, /comparePlayerMedicalReloadV1\(transformed, reloaded\)/);
  assert.match(clan, /check\('Clan: treatment and elective receipt survive full reload',\s*reloadComparison\.passed, reloadComparison\)/);
  assert.match(ship, /comparePlayerMedicalReloadV1\(treated, reloaded\)/);
  assert.match(ship, /check\("The medical result survives a complete browser reload",\s*reloadComparison\.passed, reloadComparison\)/);
});

test("absent expected evidence cannot qualify an absent result", () => {
  assert.equal(comparePlayerMedicalReloadV1(undefined, undefined).passed, false);
});
