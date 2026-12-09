import test from "node:test";
import assert from "node:assert/strict";
import { homeworldRigMotionV1, homeworldIdleBreathV1 } from "../app/game/homeworldRigMotionV1.ts";
import { solveHunterRig, relativeBoneMatrix } from "../app/game/hunterRig.ts";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const bind = solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
const qa = homeworldSceneSsrV78();
// V253 reads the installed modular-body catalog (JSON and TS imports).
// Use the existing source loader, as the rendered scene below already does.
const { hunterWorldMorphologyV1, scaleHunterGroundPlacementV1, HUNTER_WORLD_STATURE_V1 } =
  qa.load("app/game/hunterWorldMorphologyV1.ts");
const appearance = { presetId: "custom", bodyMorphId: "classic", dreadStyleId: "classic", skinId: "ochre-mottle",
  dreadTintId: "obsidian", biomaskId: null, armorStyleId: "classic", armorTintId: "bronze", trophyAdornmentId: "none" };

test("the six authored bodies retain separate world statures and a shared foot anchor", () => {
  const placement = { left: -40, top: -110, width: 80, height: 118, transform: "scaleX(-1)" };
  for (const bodyMorphId of Object.keys(HUNTER_WORLD_STATURE_V1)) {
    const body = hunterWorldMorphologyV1({ bodyMorphId });
    const placed = scaleHunterGroundPlacementV1(placement, { bodyMorphId });
    assert.equal(-placed.left / placed.width, -placement.left / placement.width);
    assert.ok(Math.abs(-placed.top / placed.height + placement.top / placement.height) < 1e-12);
    assert.equal(placed.transform, placement.transform);
    assert.equal(placed.height, placement.height * body.heightScale);
  }
  assert.ok(hunterWorldMorphologyV1({ bodyMorphId: "super" }).heightScale > 1.15);
  assert.ok(hunterWorldMorphologyV1({ bodyMorphId: "young" }).heightScale < .8);
  assert.deepEqual(placement, { left: -40, top: -110, width: 80, height: 118, transform: "scaleX(-1)" });
});

test("builds alter the complete actor and invalid or incompatible selections stay bounded", () => {
  const lean = hunterWorldMorphologyV1({ bodyMorphId: "super", bodyBuildIdV180: "lean" });
  const strong = hunterWorldMorphologyV1({ bodyMorphId: "super", bodyBuildIdV180: "colossal" });
  assert.ok(strong.widthScale > lean.widthScale);
  assert.equal(hunterWorldMorphologyV1({ bodyMorphId: "young", bodyBuildIdV180: "colossal" }).buildId, "balanced");
  assert.equal(hunterWorldMorphologyV1({ bodyMorphId: "bogus", bodyBuildIdV180: "bogus" }).heightScale, 1);
  const css = { width: "100%", height: "100%" };
  assert.equal(scaleHunterGroundPlacementV1(css, { bodyMorphId: "super" }), css);
});

test("turning a scaled resident keeps its measured support fixed in both directions", () => {
  for (const bodyMorphId of Object.keys(HUNTER_WORLD_STATURE_V1)) for (const facing of [-1, 1]) {
    const placed = scaleHunterGroundPlacementV1({ left: -44, top: -105, width: 82, height: 118,
      transformOrigin: "44px 105px", transform: `scaleX(${facing})` }, { bodyMorphId });
    const [pivotX, pivotY] = placed.transformOrigin.split(" ").map(Number.parseFloat);
    const sourceSupportX = 44 * hunterWorldMorphologyV1({ bodyMorphId }).widthScale;
    assert.ok(Math.abs(placed.left + pivotX + facing * (sourceSupportX - pivotX)) < 1e-10);
    assert.ok(Math.abs(placed.top + pivotY) < 1e-10);
  }
});

test("the augmented profile remains an explicit proxy and cannot relabel a classic body", () => {
  const selected = hunterWorldMorphologyV1({ bodyMorphId: "super", morphologyProfileIdV185: "assassin-upgrade-screen" });
  assert.ok(selected.heightScale > hunterWorldMorphologyV1({ bodyMorphId: "super" }).heightScale);
  assert.equal(selected.artStatus, "anatomical-proxy-awaiting-dedicated-digitigrade-body");
  assert.equal(hunterWorldMorphologyV1({ bodyMorphId: "classic", morphologyProfileIdV185: "assassin-upgrade-screen" }).heightScale, 1);
});

test("locomotion follows real travelled distance and walking is separate from running", () => {
  const input = { seconds: 4, speed: 70, distanceWorld: 17, morphId: "classic" };
  assert.deepEqual(homeworldRigMotionV1(input), homeworldRigMotionV1({ ...input, seconds: 500 }));
  assert.equal(homeworldRigMotionV1(input).pose, "walk");
  assert.equal(homeworldRigMotionV1({ ...input, speed: 220 }).pose, "run");
  const first = solveHunterRig(homeworldRigMotionV1({ ...input, distanceWorld: 0 }));
  const second = solveHunterRig(homeworldRigMotionV1({ ...input, distanceWorld: 21 }));
  assert.notDeepEqual(first.bones.legFrontLower, second.bones.legFrontLower);
  assert.notDeepEqual(relativeBoneMatrix(first, bind, "armBackUpper"), relativeBoneMatrix(second, bind, "armBackUpper"));
});

test("idles have stable independent phases and reduced motion has no secondary motion", () => {
  const resident = { speed: 0, seconds: 2, actorId: "forge-keeper" };
  const idle = homeworldRigMotionV1(resident);
  assert.equal(idle.pose, "idle");
  assert.deepEqual(idle, homeworldRigMotionV1(resident));
  assert.notEqual(idle.phase, homeworldRigMotionV1({ ...resident, actorId: "gate-keeper" }).phase);
  assert.deepEqual(homeworldRigMotionV1({ ...resident, reducedMotion: true }), homeworldRigMotionV1({ ...resident, seconds: 900, speed: 300, reducedMotion: true }));
  assert.equal(homeworldIdleBreathV1(8, "guard", true), 1);
  for (let second = 0; second < 20; second += .2) assert.ok(Math.abs(homeworldIdleBreathV1(second, "guard") - 1) <= .003001);
});

test("actual Homeworld body renderer articulates bare residents without adding armour or weapons", () => {
  const props = { appearance, morphId: "classic", dreadStyleId: "classic", animated: true, speed: 60,
    motionPhase: 1, distanceWorld: 20, style: { left: -40, top: -110, width: 80, height: 118 } };
  const walking = qa.render("app/game/HomeworldModularHunter.tsx", props);
  assert.match(walking, /data-modular-status="native-animated-body"/);
  assert.match(walking, /data-pose="walk"/);
  assert.match(walking, /data-rig-pose-source="external-locomotion"/);
  assert.match(walking, /data-rig-slot="body-shin-front"/);
  assert.doesNotMatch(walking, /data-rig-slot="(?:armor-|gauntlet-|weapon-|gear-)/);
  assert.notEqual(walking, qa.render("app/game/HomeworldModularHunter.tsx", { ...props, distanceWorld: 42 }));
  assert.equal(walking, qa.render("app/game/HomeworldModularHunter.tsx", { ...props, motionPhase: 99 }));
});

test("actual equipped body preserves kit and applies stature to the same measured group", () => {
  const html = qa.render("app/game/HomeworldModularHunter.tsx", {
    appearance: { ...appearance, bodyMorphId: "super" }, morphId: "super", dreadStyleId: "classic", animated: true,
    worldMorphology: true, showArmor: true, weaponIds: ["wristblades", "combistick"], gearIds: ["netgun"],
    style: { left: -40, top: -110, width: 80, height: 118 },
  });
  assert.match(html, /data-rig-slot="body-shin-front"/);
  assert.match(html, /data-rig-slot="weapon-combistick"/);
  assert.match(html, /data-rig-slot="gear-netgun"/);
  assert.ok(html.includes('width:94.39999999999999px') || html.includes('width:94.4px'));
  assert.match(html, /data-homeworld-rig-motion="idle"/);
});

test("young player's native walk preserves direction, real-distance frames and a frozen reduced-motion clip", () => {
  const props = { seconds: 2, moving: true, lastDirection: "nw", distanceWorld: 25, height: 82 };
  const walk = qa.render("app/game/HomeworldYouthMotionV74.tsx", props);
  assert.match(walk, /data-native-direction="nw"/); assert.match(walk, /data-native-frame="1"/);
  assert.notEqual(walk, qa.render("app/game/HomeworldYouthMotionV74.tsx", { ...props, distanceWorld: 50 }));
  const stop = qa.render("app/game/HomeworldYouthMotionV74.tsx", { ...props, moving: false });
  assert.match(stop, /data-native-direction="nw"/); assert.match(stop, /data-idle-motion-v246="single-drawing-breath"/);
  assert.equal(qa.render("app/game/HomeworldYouthMotionV74.tsx", { ...props, reducedMotion: true }),
    qa.render("app/game/HomeworldYouthMotionV74.tsx", { ...props, seconds: 80, distanceWorld: 72, reducedMotion: true }));
});

test("the anatomical chooser retains its static lightweight composition", () => {
  const html = qa.render("app/game/HomeworldModularHunter.tsx", { appearance, morphId: "classic", dreadStyleId: "classic" });
  assert.match(html, /data-modular-status="static-bitmap-composition"/);
  assert.doesNotMatch(html, /data-hunter-rig=/);
});
