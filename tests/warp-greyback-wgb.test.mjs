import assert from "node:assert/strict";
import test from "node:test";
import {
  WGB_GREYBACK_STAGES, WGB_GREYBACK_STOPS, warpGreybackAccepts, warpGreybackNeedsCover,
  warpGreybackNextStage, warpGreybackReplay, warpGreybackWalk,
} from "../app/game/systems/warpGreybackWGB.ts";

test("la piste suit les cinq repères dans l’ordre et exige le retour à l’ancre", () => {
  let checkpoint;
  for (const stage of WGB_GREYBACK_STAGES) {
    assert.equal(warpGreybackNextStage(checkpoint), stage);
    const action = warpGreybackReplay(stage);
    assert.equal(warpGreybackAccepts(stage, action), true);
    assert.equal(warpGreybackAccepts(stage, { ...action, at: action.at + 1 }), false);
    if (checkpoint) assert.equal(warpGreybackAccepts(stage, warpGreybackReplay(checkpoint)), false);
    checkpoint = stage;
  }
  assert.equal(warpGreybackNextStage(checkpoint), undefined);
  assert.equal(warpGreybackReplay("returned").at, 0);
});

test("le signal à deux éclats exige l’ordre observé et le couvert", () => {
  const action = warpGreybackReplay("matched");
  assert.equal(warpGreybackAccepts("matched", { ...action, signals: ["long", "court"] }), false);
  assert.equal(warpGreybackAccepts("matched", { ...action, signals: ["court", "court"] }), false);
  assert.equal(warpGreybackAccepts("matched", { ...action, signals: "ok" }), false);
  assert.equal(warpGreybackAccepts("matched", { ...action, signals: undefined }), false);
  assert.equal(warpGreybackAccepts("matched", { ...action, crouched: false }), false);
  assert.equal(warpGreybackAccepts("freed", { ...warpGreybackReplay("freed"), crouched: false }), false);
  assert.equal(warpGreybackAccepts("traced", { ...warpGreybackReplay("traced"), crouched: false }), false);
});

test("chaque nouveau repère ouvre le suivant et le retour préserve le passage couvert", () => {
  assert.equal(warpGreybackWalk("observed", 0, -1, false), 0);
  assert.equal(warpGreybackWalk("observed", 4, 1, true), 4);
  assert.equal(warpGreybackWalk("matched", 8, 1, false), 8);
  assert.equal(warpGreybackWalk("matched", 8, 1, true), 9);
  assert.equal(warpGreybackWalk("matched", 9, 1, true), 9);
  let at = WGB_GREYBACK_STOPS.observed.position;
  for (const stage of ["matched", "freed", "traced"]) {
    const target = WGB_GREYBACK_STOPS[stage].position;
    for (let i = at; i < target; i++) at = warpGreybackWalk(stage, at, 1, true);
    assert.equal(at, target);
  }
  for (let remaining = at; remaining > 0; remaining--) {
    at = warpGreybackWalk("returned", at, -1, warpGreybackNeedsCover(at));
  }
  assert.equal(at, WGB_GREYBACK_STOPS.returned.position);
});
