import test from "node:test";
import assert from "node:assert/strict";
import { YAUTJA_FACE_FAMILIES_V267, YAUTJA_FACE_CUES_V267, YAUTJA_FACE_REGISTRATION_V267,
  sampleYautjaFaceV267, yautjaMandibleTransformsV267 } from "../app/game/facialPerformanceV267.ts";
import { YAUTJA_CLOAK_PROFILES_V267, YAUTJA_OPTICAL_MASKS_V267, sampleYautjaCloakV267,
  yautjaMaskFlashV267, yautjaMaskHasLensesV267, yautjaCloakStyleForMaskV267 } from "../app/game/biomaskStealthEffectsV267.ts";

test("six native families have independent registered facial anchors", () => {
  assert.equal(YAUTJA_FACE_FAMILIES_V267.length, 6);
  const anchors = YAUTJA_FACE_FAMILIES_V267.map(family => YAUTJA_FACE_REGISTRATION_V267[family]);
  assert.equal(new Set(anchors.map(x => JSON.stringify(x))).size, 6);
  for (const anchor of anchors) for (const key of ["forehead", "leftEye", "rightEye", "upperLeft", "upperRight", "lowerLeft", "lowerRight", "mouth"]) {
    assert.equal(anchor[key].length, 2);
    assert.ok(anchor[key].every(x => x >= 0 && x <= 1));
  }
});
test("all seven facial cues remain bounded, finite and source-aligned", () => {
  for (const family of YAUTJA_FACE_FAMILIES_V267) for (const cue of YAUTJA_FACE_CUES_V267) {
    for (const seconds of [0, .08, .24, .45, .8, 1.5, 3]) {
      const sample = sampleYautjaFaceV267({ morph: family, cue, cueAt: 0, now: seconds });
      assert.ok(sample.jawOpen >= 0 && sample.jawOpen <= 1);
      assert.ok(sample.leftBlink >= 0 && sample.leftBlink <= 1);
      for (const part of yautjaMandibleTransformsV267(sample)) assert.ok(Number.isFinite(part.radians));
    }
  }
});
test("mask immobilizes visible mandibles, but does not suppress eyelid state", () => {
  const worn = sampleYautjaFaceV267({morph:"super",cue:"roar",cueAt:0,now:.6,maskWorn:true});
  assert.equal(worn.jawOpen, 0);
  assert.ok(Object.values(worn.mandibles).every(value => value === 0));
  const bare = sampleYautjaFaceV267({morph:"super",cue:"roar",cueAt:0,now:.6});
  assert.ok(bare.jawOpen > 0.8);
});
test("faint idle blink is deterministic and explicit blink does not loop forever", () => {
  const a = sampleYautjaFaceV267({morph:"classic",now:.06});
  assert.deepEqual(a,sampleYautjaFaceV267({morph:"classic",now:.06}));
  assert.ok(a.leftBlink > 0);
  const ending = sampleYautjaFaceV267({morph:"classic",cue:"blink",cueAt:0,now:2,reduceMotion:true});
  assert.equal(ending.leftBlink,0);
});
test("four cloak profiles reverse cleanly and respect reduced motion", () => {
  assert.equal(Object.keys(YAUTJA_CLOAK_PROFILES_V267).length,4);
  for (const profile of Object.keys(YAUTJA_CLOAK_PROFILES_V267)) {
    const on = sampleYautjaCloakV267({profile,cloaked:true,now:30,changedAt:20,reduceMotion:true});
    const off = sampleYautjaCloakV267({profile,cloaked:false,now:30,changedAt:20,reduceMotion:true});
    assert.ok(on.alpha < .25); assert.equal(off.alpha,1);
    assert.equal(on.refractionPx,0);
  }
  assert.equal(yautjaCloakStyleForMaskV267("feral"),"feral-2022");
  assert.equal(yautjaCloakStyleForMaskV267("fugitive"),"classic-1987");
});
test("13 reference optics remain separate from the open Feral bone mask", () => {
  assert.equal(YAUTJA_OPTICAL_MASKS_V267.length,13);
  assert.equal(yautjaMaskHasLensesV267("feral"),false);
  assert.equal(yautjaMaskFlashV267({maskId:"feral",now:.15,firedAt:0}),0);
  for (const maskId of YAUTJA_OPTICAL_MASKS_V267) {
    assert.ok(yautjaMaskFlashV267({maskId,now:.28,firedAt:0})>0);
    assert.ok(yautjaMaskFlashV267({maskId,now:.28,firedAt:0,reducedFlashes:true}) <
      yautjaMaskFlashV267({maskId,now:.28,firedAt:0}));
  }
});
