import assert from "node:assert/strict";
import test from "node:test";
import { getVisionResponse, visionSignal } from "../app/game/visionMaterials.ts";
import { createVisionCanvasContext, withVisionSignature } from "../app/game/visionCanvas.ts";
import { hunterPartVisionV269, registeredHunterVisionPartV269, userHunterSlotVisionV269,
  withHunterVisionSignalsV269, withHunterVisionPartV269 } from "../app/game/hunterVisionV269.ts";

test("one hunter distinguishes living tissue, cold plates and active devices in every spectrum", () => {
  const skin = hunterPartVisionV269("skin"), armor = hunterPartVisionV269("armor"), device = hunterPartVisionV269("biomask");
  for (const luma of [0, .2, .5, .8, 1]) {
    const warm = getVisionResponse("thermal", skin, luma), cold = getVisionResponse("thermal", armor, luma);
    assert.ok(warm[0] > warm[2] * 3); assert.ok(cold[2] > cold[0] * 2);
  }
  assert.ok(getVisionResponse("electro", device)[1] > getVisionResponse("electro", skin)[1] * 3);
  assert.ok(getVisionResponse("predtech", device)[1] > getVisionResponse("predtech", skin)[1] * 3);
  assert.equal(visionSignal(skin).predtech, 0);
});

test("mud conceals exposed biological warmth without erasing a powered mask", () => {
  assert.ok(visionSignal(hunterPartVisionV269("skin", { mud: 1 })).heat < .2);
  assert.deepEqual(hunterPartVisionV269("biomask", { mud: 1 }), hunterPartVisionV269("biomask", { mud: 0 }));
  assert.ok(visionSignal(hunterPartVisionV269("skin", { alive: false, deadFor: 120 })).heat < .15);
});

test("only the selected energy weapon heats with actual charge and lock cuts charging", () => {
  const idle = visionSignal(hunterPartVisionV269("caster"));
  const charging = visionSignal(hunterPartVisionV269("caster", { activeWeaponId: "plasma-caster", charge: .8 }));
  assert.ok(charging.heat > idle.heat && charging.electrical > idle.electrical);
  assert.deepEqual(hunterPartVisionV269("caster", { activeWeaponId: "wristblades", charge: 1 }), hunterPartVisionV269("caster"));
  const locked = visionSignal(hunterPartVisionV269("caster", { activeWeaponId: "plasma-caster", charge: 1, energyLocked: true }));
  assert.equal(locked.heat, idle.heat); assert.ok(locked.electrical < idle.electrical);
  const residual = visionSignal(hunterPartVisionV269("energy-weapon", { activeWeaponId: "wrist-cannon", weaponHeat: 1, energyLocked: true }));
  assert.ok(residual.heat > idle.heat);
  assert.ok(visionSignal(hunterPartVisionV269("caster", { activeWeaponId: "wristblades", plasmaHeat: .9 })).heat > idle.heat);
  assert.deepEqual(hunterPartVisionV269("caster-support", { charge: 1 }), hunterPartVisionV269("caster-support"));
});

test("authored native slots override ambiguous filenames and equipped accessories retain material", () => {
  assert.equal(registeredHunterVisionPartV269({ channel: "skin", path: "/hunter/caster/painted.png" }), "skin");
  assert.equal(registeredHunterVisionPartV269({ channel: "armor", piece: "chest" }), "armor");
  assert.equal(registeredHunterVisionPartV269({ piece: "caster", bone: "casterMuzzle" }), "caster");
  assert.equal(registeredHunterVisionPartV269({ piece: "caster", bone: "casterUpperArm" }), "caster-support");
  assert.equal(registeredHunterVisionPartV269({ piece: "trophies" }), "trophy");
  assert.equal(registeredHunterVisionPartV269({ piece: "weapons", path: "/smart-disc.png" }), "device");
  assert.equal(userHunterSlotVisionV269("mask"), "biomask");
  assert.equal(userHunterSlotVisionV269("thigh-armor-front"), "armor");
  assert.equal(userHunterSlotVisionV269("thigh-front"), "skin");
  assert.equal(userHunterSlotVisionV269("gauntlet-front"), "gauntlet");
  assert.equal(userHunterSlotVisionV269("held-trophy"), "trophy");
});

test("bad runtime values cannot create nonfinite spectral colours", () => {
  for (const value of [NaN, Infinity, -Infinity, -10, 10]) for (const part of ["skin", "caster", "energy-weapon"]) {
    const signature = hunterPartVisionV269(part, { mud: value, charge: value, weaponHeat: value, activeWeaponId: "plasma-caster" });
    for (const mode of ["thermal", "electro", "predtech"]) assert.ok(getVisionResponse(mode, signature).every(x => Number.isInteger(x) && x >= 0 && x <= 255));
  }
});

test("per-actor overrides restore even on failure and do not leak mud into the next actor", () => {
  const target = { fillStyle: "", painted: "", fillRect() { this.painted = this.fillStyle; } };
  const context = createVisionCanvasContext(target, "thermal");
  const paintSkin = () => withHunterVisionPartV269(context, "skin", () => { context.fillStyle = "#ffffff"; context.fillRect(0, 0, 1, 1); return target.painted; });
  const ordinary = paintSkin();
  const muddy = withHunterVisionSignalsV269(context, { mud: 1 }, paintSkin);
  assert.notEqual(muddy, ordinary);
  assert.equal(paintSkin(), ordinary);
  assert.throws(() => withHunterVisionSignalsV269(context, { mud: 1 }, () => { paintSkin(); throw Error("interrupted paint"); }));
  assert.equal(paintSkin(), ordinary);
  const outer = withVisionSignature(context, { material: "vegetation" }, () => {
    paintSkin(); context.fillStyle = "#ffffff"; context.fillRect(0, 0, 1, 1); return target.painted;
  });
  assert.notEqual(outer, ordinary);
  const unchanged = { fillStyle: "" }, normal = createVisionCanvasContext(unchanged, "normal");
  withHunterVisionPartV269(normal, "skin", () => { normal.fillStyle = "#a834e2"; });
  assert.equal(unchanged.fillStyle, "#a834e2");
});
