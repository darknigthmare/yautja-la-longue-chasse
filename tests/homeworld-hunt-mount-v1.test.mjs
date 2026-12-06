// Mounted sections of the Homeworld region hunts (V1, 2026-12-06).
// Rules: app/game/systems/homeworldHuntMountV1.ts + app/game/data/homeworldHuntMountV1.json;
// level extension `mounts` in huntCustomLevelV1.ts; zones from `mountTrail` segments in homeworldRegionHuntV1.ts.
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/homeworldHuntMountV1';
export { createHomeworldRegionHuntV1, homeworldRegionHuntRegionIdsV1 } from './app/game/systems/homeworldRegionHuntV1';
export { validateHuntCustomLevelV1, huntCustomLevelFingerprintV1 } from './app/game/systems/huntCustomLevelV1';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const T = m.HOMEWORLD_HUNT_MOUNT_TUNING_V1;

/** A V153 registry fragment: only `mounts` is read by the eligibility rules. */
const registry = (...mounts) => ({ mounts: mounts.map(([id, bond, injury = 0, fatigue = 0]) => ({ id, bond, injury, fatigue })) });
const zone = { id: "trail-mount", x0: 1000, x1: 1800, postX: 1140 };
const rider = (mountId = "kha_rha", bond = 60) => ({ mountId, name: mountId, sprite: T.sprites[mountId], bond });
const input = (over = {}) => ({ deltaSeconds: 1 / 60, interact: false, charge: false, hunterX: zone.postX, facing: 1,
  climbing: false, cloaked: false, hazardKinds: [], ...over });
/** Run frames until the phase changes or the budget is spent. */
function settle(state, r, frames = 120, over = {}) {
  let frame;
  for (let i = 0; i < frames; i += 1) {
    frame = m.stepHomeworldHuntMountV1(state, zone, r, input(over));
    if (frame.state.phase !== state.phase) return frame;
    state = frame.state;
  }
  return frame;
}
function mounted(r = rider()) {
  const start = m.createHomeworldHuntMountStateV1(zone);
  const asked = m.stepHomeworldHuntMountV1(start, zone, r, input({ interact: true }));
  assert.equal(asked.state.phase, "mounting");
  const done = settle(asked.state, r);
  assert.equal(done.state.phase, "mounted");
  return done.state;
}

test("tuning file is valid", () => {
  assert.deepEqual(m.validateHomeworldHuntMountTuningV1(), []);
  assert.ok(m.validateHomeworldHuntMountTuningV1({ ...T, minBond: 140 }).length > 0);
});

test("transition table: only listed signals change the phase", () => {
  // Arrange
  const table = m.HOMEWORLD_HUNT_MOUNT_TRANSITIONS_V1;
  // Assert
  assert.deepEqual(Object.keys(table).sort(), ["charging", "dismounting", "mounted", "mounting", "on-foot"]);
  assert.equal(m.homeworldHuntMountTransitionV1("on-foot", "mount"), "mounting");
  assert.equal(m.homeworldHuntMountTransitionV1("mounting", "timer"), "mounted");
  assert.equal(m.homeworldHuntMountTransitionV1("mounted", "charge"), "charging");
  assert.equal(m.homeworldHuntMountTransitionV1("charging", "timer"), "mounted");
  assert.equal(m.homeworldHuntMountTransitionV1("mounted", "dismount"), "dismounting");
  assert.equal(m.homeworldHuntMountTransitionV1("dismounting", "timer"), "on-foot");
  // Invalid: no charge on foot, no dismount while charging, no remount mid-dismount.
  assert.equal(m.homeworldHuntMountTransitionV1("on-foot", "charge"), null);
  assert.equal(m.homeworldHuntMountTransitionV1("charging", "dismount"), null);
  assert.equal(m.homeworldHuntMountTransitionV1("dismounting", "mount"), null);
  assert.equal(m.homeworldHuntMountTransitionV1("on-foot", "force"), null);
});

test("mounting at the post, riding faster, then dismounting anywhere returns the mount to its post", () => {
  // Arrange / Act
  const far = m.stepHomeworldHuntMountV1(m.createHomeworldHuntMountStateV1(zone), zone, rider(), input({ interact: true, hunterX: zone.postX + T.postReach + 5 }));
  // Assert: too far from the mount → refused
  assert.equal(far.state.phase, "on-foot");
  assert.deepEqual(far.events, [{ type: "mount-refused", reason: "far" }]);
  const state = mounted();
  const ride = m.stepHomeworldHuntMountV1(state, zone, rider(), input({ hunterX: 1500 }));
  assert.equal(ride.speedMultiplier, T.speedMultiplier);
  assert.ok(ride.speedMultiplier > 1);
  assert.equal(ride.heightBonus, m.homeworldHuntRiderHeightBonusV1("kha_rha"));
  assert.equal(ride.state.mountX, 1500);
  const off = m.stepHomeworldHuntMountV1(ride.state, zone, rider(), input({ hunterX: 1500, interact: true }));
  assert.equal(off.state.phase, "dismounting");
  const foot = settle(off.state, rider(), 120, { hunterX: 1500 });
  assert.equal(foot.state.phase, "on-foot");
  assert.equal(foot.speedMultiplier, 1);
  assert.equal(foot.heightBonus, 0);
  // The riderless mount walks back to the post.
  let back = foot.state;
  for (let i = 0; i < 240; i += 1) back = m.stepHomeworldHuntMountV1(back, zone, rider(), input({ hunterX: 1500 })).state;
  assert.equal(back.mountX, zone.postX);
});

test("charge: damage once per target, capped hits, cooldown refuses a second charge", () => {
  // Arrange
  const state = mounted();
  const go = m.stepHomeworldHuntMountV1(state, zone, rider(), input({ hunterX: 1200, charge: true }));
  assert.equal(go.state.phase, "charging");
  assert.equal(go.chargeDirection, 1);
  assert.equal(go.speedMultiplier, T.charge.speedMultiplier);
  const body = { x: 1164, y: 464, width: 72, height: 160, facing: 1 };
  const targets = [
    { id: "a", x: 1250, y: 520, width: 60, height: 100 }, { id: "b", x: 1270, y: 520, width: 60, height: 100 },
    { id: "c", x: 1280, y: 520, width: 60, height: 100 }, { id: "d", x: 1290, y: 520, width: 60, height: 100 },
    { id: "behind", x: 1000, y: 520, width: 60, height: 100 }, { id: "flying", x: 1250, y: 100, width: 60, height: 60 },
  ];
  // Act
  const first = m.homeworldHuntChargeHitsV1(go.state, body, targets);
  const again = m.homeworldHuntChargeHitsV1(first.state, body, targets);
  // Assert
  assert.deepEqual(first.hits, ["a", "b", "c"]);
  assert.equal(first.damage, T.charge.damage);
  assert.deepEqual(again.hits, []);
  const ended = settle(first.state, rider(), 120, { hunterX: 1200 });
  assert.equal(ended.state.phase, "mounted");
  assert.ok(ended.events.some((e) => e.type === "charge-end"));
  const early = m.stepHomeworldHuntMountV1(ended.state, zone, rider(), input({ hunterX: 1200, charge: true }));
  assert.equal(early.state.phase, "mounted");
  assert.deepEqual(early.events, [{ type: "mount-refused", reason: "cooldown" }]);
  // No hits outside a charge.
  assert.deepEqual(m.homeworldHuntChargeHitsV1(ended.state, body, targets).hits, []);
});

for (const [reason, over] of [["climb", { climbing: true }], ["cloak", { cloaked: true }], ["zone", { hunterX: zone.x1 + 30 }]]) {
  test(`forced dismount on ${reason}`, () => {
    // Arrange
    const state = mounted();
    // Act
    const frame = m.stepHomeworldHuntMountV1(state, zone, rider(), input(over));
    // Assert
    assert.equal(frame.state.phase, "dismounting");
    assert.deepEqual(frame.events, [{ type: "forced-dismount", reason }]);
    assert.equal(frame.state.mountX <= zone.x1 && frame.state.mountX >= zone.x0, true);
  });
}

test("forced dismount during a charge ends the charge", () => {
  const charging = m.stepHomeworldHuntMountV1(mounted(), zone, rider(), input({ charge: true })).state;
  const frame = m.stepHomeworldHuntMountV1(charging, zone, rider(), input({ cloaked: true }));
  assert.equal(frame.state.phase, "dismounting");
  assert.deepEqual(frame.events.map((e) => e.type), ["charge-end", "forced-dismount"]);
});

test("mounting is refused while cloaked or climbing", () => {
  const start = m.createHomeworldHuntMountStateV1(zone);
  assert.equal(m.stepHomeworldHuntMountV1(start, zone, rider(), input({ interact: true, cloaked: true })).events[0].reason, "cloaked");
  assert.equal(m.stepHomeworldHuntMountV1(start, zone, rider(), input({ interact: true, climbing: true })).events[0].reason, "climbing");
});

test("hazards map to V153 reactions: refusal blocks, panic throws, explosions panic on repetition", () => {
  // kha_rha: "Refuse les environnements toxiques sans équipement" → refusal at any bond.
  const toxic = m.stepHomeworldHuntMountV1(mounted(), zone, rider("kha_rha", 60), input({ hazardKinds: ["spore-cloud"] }));
  assert.equal(toxic.state.phase, "mounted");
  assert.equal(toxic.blockedDirection, 1);
  assert.deepEqual(toxic.events, [{ type: "refusal", condition: "toxic" }]);
  // Fire panic only under the V153 low-bond threshold (25): at 60 the kha_rha carries on.
  const fire = m.stepHomeworldHuntMountV1(mounted(), zone, rider("kha_rha", 60), input({ hazardKinds: ["lava"] }));
  assert.equal(fire.state.phase, "mounted");
  assert.equal(fire.blockedDirection, 0);
  // forest_stalker_mount: "Panique face aux explosions répétées" → second exposure throws the rider.
  const fs = rider("forest_stalker_mount", 60);
  let state = mounted(fs);
  const first = m.stepHomeworldHuntMountV1(state, zone, fs, input({ hazardKinds: ["electrical-surge"] }));
  assert.equal(first.state.phase, "mounted");
  state = m.stepHomeworldHuntMountV1(first.state, zone, fs, input()).state;
  const second = m.stepHomeworldHuntMountV1(state, zone, fs, input({ hazardKinds: ["gravity-pulse"] }));
  assert.equal(second.state.phase, "dismounting");
  assert.deepEqual(second.events, [{ type: "forced-dismount", reason: "panic", condition: "explosions" }]);
  assert.equal(second.hunterDamage, T.panicDamage);
  // Unmapped hazard kinds cause nothing.
  const mud = m.stepHomeworldHuntMountV1(mounted(), zone, rider(), input({ hazardKinds: ["deep-mud"] }));
  assert.deepEqual(mud.events, []);
  // A refusing mount will not be mounted inside the hazard.
  const onFoot = m.stepHomeworldHuntMountV1(m.createHomeworldHuntMountStateV1(zone), zone, rider(), input({ interact: true, hazardKinds: ["spore-cloud"] }));
  assert.deepEqual(onFoot.events, [{ type: "mount-refused", reason: "refusal", condition: "toxic" }]);
});

test("step is pure and frame-rate independent on timers", () => {
  const start = m.createHomeworldHuntMountStateV1(zone);
  const snapshot = JSON.stringify(start);
  m.stepHomeworldHuntMountV1(start, zone, rider(), input({ interact: true }));
  assert.equal(JSON.stringify(start), snapshot);
  const asked = m.stepHomeworldHuntMountV1(start, zone, rider(), input({ interact: true })).state;
  const at30 = settle(asked, rider(), 200, { deltaSeconds: 1 / 30 });
  const at120 = settle(asked, rider(), 400, { deltaSeconds: 1 / 120 });
  assert.equal(at30.state.phase, "mounted");
  assert.equal(at120.state.phase, "mounted");
});

test("pose: the rider's hips sit on the saddle anchor, mirrored with facing, legs clipped below the seat", () => {
  // Arrange
  const at = { baseHeight: 116, hunterWidth: 72, aspect: 0.6, centreX: 1000, groundY: 624 };
  const saddle = T.saddles.ice_fang;
  // Act
  const left = m.homeworldHuntMountPoseV1("ice_fang", { ...at, facing: -1 });
  const right = m.homeworldHuntMountPoseV1("ice_fang", { ...at, facing: 1 });
  const other = m.homeworldHuntMountPoseV1("storm_runner", { ...at, facing: -1 });
  // Assert
  assert.equal(left.bodyWidth, 116 * T.sprite.widthPerHunterHeight);
  assert.equal(left.bodyHeight, left.bodyWidth * 0.6);
  assert.ok(Math.abs(left.seatY - (624 + saddle.footY * left.bodyHeight - saddle.y * left.bodyHeight)) < 1e-9);
  assert.equal(left.flip, false, "left-facing source drawn as is when riding left");
  assert.equal(right.flip, true);
  // Right-facing placeholder sources are mirrored the other way, and stand on their shadow margin.
  const runnerRight = m.homeworldHuntMountPoseV1("storm_runner", { ...at, facing: 1 });
  assert.equal(runnerRight.flip, false);
  assert.ok(runnerRight.spriteBottomY > 624);
  // Every mount has a measured anchor and a collision bonus that puts the rider's head above the standing height.
  for (const id of Object.keys(T.sprites)) {
    assert.ok(T.saddles[id], `${id} has a saddle anchor`);
    const bonus = m.homeworldHuntRiderHeightBonusV1(id);
    assert.ok(bonus >= 20 && bonus <= 200, `${id} bonus ${bonus}`);
  }
  assert.ok(Math.abs((left.seatX - 1000) + (right.seatX - 1000)) < 1e-9, "mirrored about the mount centre");
  assert.ok(left.seatX > 1000, "left-facing source: saddle behind the head, east of centre");
  assert.equal(left.riderX + 36, left.seatX);
  assert.equal(left.riderY + T.sprite.riderHipFraction * 116, left.seatY);
  assert.ok(left.clipY > left.seatY && left.clipY < 624);
  assert.equal(other.bodyWidth, 116 * T.sprite.widthPerHunterHeight * T.saddles.storm_runner.scale, "per-mount scale");
});

test("eligibility: licence and BOND ≥ 50 required, injured or exhausted mounts excluded, never a default animal", () => {
  assert.deepEqual(m.homeworldHuntEligibleMountsV1(null, true), []);
  assert.deepEqual(m.homeworldHuntEligibleMountsV1({ mounts: [] }, true), []);
  assert.deepEqual(m.homeworldHuntEligibleMountsV1(registry(["kha_rha", 80]), false), []);
  assert.deepEqual(m.homeworldHuntEligibleMountsV1(registry(["kha_rha", 49]), true), []);
  assert.deepEqual(m.homeworldHuntEligibleMountsV1(registry(["kha_rha", 50]), true).map((r) => r.mountId), ["kha_rha"]);
  assert.deepEqual(m.homeworldHuntEligibleMountsV1(registry(["kha_rha", 90, 50]), true), []);
  assert.deepEqual(m.homeworldHuntEligibleMountsV1(registry(["kha_rha", 90, 0, 80]), true), []);
  assert.deepEqual(m.homeworldHuntEligibleMountsV1(registry(["unknown_beast", 90]), true), []);
  const [one] = m.homeworldHuntEligibleMountsV1(registry(["ice_fang", 55]), true);
  assert.deepEqual(one, { mountId: "ice_fang", name: "Ice Fang", sprite: T.sprites.ice_fang, bond: 55 });
  assert.equal(m.homeworldHuntRiderForRegionV1(registry(["kha_rha", 20]), true, "cold-crown"), null);
});

test("choice: the best-suited eligible mount for the region", () => {
  const stable = registry(["kha_rha", 60], ["ice_fang", 60], ["sand_mauler", 60], ["swamp_strider_mount", 60], ["ash_horn", 60]);
  assert.equal(m.homeworldHuntRiderForRegionV1(stable, true, "cold-crown").mountId, "ice_fang");
  assert.equal(m.homeworldHuntRiderForRegionV1(stable, true, "glass-desert").mountId, "sand_mauler");
  assert.equal(m.homeworldHuntRiderForRegionV1(stable, true, "luminous-marshes").mountId, "swamp_strider_mount");
  assert.equal(m.homeworldHuntRiderForRegionV1(stable, true, "ash-marches").mountId, "ash_horn");
  // kha_rha is a jungle animal but refuses toxic air; with nothing better it is still chosen.
  assert.equal(m.homeworldHuntRiderForRegionV1(registry(["kha_rha", 60]), true, "pillar-jungle").mountId, "kha_rha");
  // Thermal caves are enclosed: the cliff leaper (refuses enclosed spaces) loses to the stoneback.
  assert.equal(m.homeworldHuntRiderForRegionV1(registry(["cliff_leaper", 60], ["stoneback", 60]), true, "thermal-caves").mountId, "stoneback");
});

// ---------------------------------------------------------------------------
// Level extension and generation
// ---------------------------------------------------------------------------

const REGIONS = m.homeworldRegionHuntRegionIdsV1();
const SEEDS = [0, 7, 42, 20261206];

test("region hunts carry no mounts without a rider (no default animal)", () => {
  for (const regionId of REGIONS) {
    const hunt = m.createHomeworldRegionHuntV1({ regionId, seed: 7 });
    assert.equal(hunt.level.mounts, undefined, regionId);
  }
});

test("with a rider, every region's mountTrail becomes a valid zone with a post", () => {
  for (const regionId of REGIONS) for (const seed of SEEDS) {
    const r = m.homeworldHuntRiderForRegionV1(registry(["kha_rha", 60], ["ice_fang", 70], ["storm_runner", 55]), true, regionId);
    const hunt = m.createHomeworldRegionHuntV1({ regionId, seed, rider: r });
    const plain = m.createHomeworldRegionHuntV1({ regionId, seed });
    assert.deepEqual(hunt.errors, [], `${regionId}/${seed}`);
    const trails = hunt.briefing.terrain.filter((s) => s.mountTrail);
    assert.ok(trails.length >= 1, `${regionId} has a mount trail`);
    assert.deepEqual(hunt.level.mounts.rider, r);
    assert.equal(hunt.level.mounts.zones.length, trails.length);
    for (const [i, z] of hunt.level.mounts.zones.entries()) {
      assert.equal(z.x0, trails[i].startX);
      assert.equal(z.x1, trails[i].startX + trails[i].width);
      assert.ok(z.postX > z.x0 && z.postX < z.x1);
    }
    // Same terrain as the hunt without a rider; riding does not change the fingerprint.
    assert.deepEqual(hunt.level.world, plain.level.world);
    assert.equal(m.huntCustomLevelFingerprintV1(hunt.level), m.huntCustomLevelFingerprintV1(plain.level));
    assert.notEqual(hunt, plain);
    assert.equal(m.createHomeworldRegionHuntV1({ regionId, seed, rider: r }), hunt, "cached per rider");
  }
});

test("validator rejects malformed mounts and zones over pits, roofs or the arena", () => {
  const hunt = m.createHomeworldRegionHuntV1({ regionId: "cold-crown", seed: 7, rider: rider("ice_fang", 60) });
  const base = hunt.level;
  const host = hunt.host;
  const withMounts = (mounts) => m.validateHuntCustomLevelV1({ ...base, mounts }, host);
  assert.deepEqual(withMounts(base.mounts), []);
  const good = base.mounts.zones[0];
  for (const bad of [
    { ...base.mounts, rider: { ...base.mounts.rider, bond: 101 } },
    { ...base.mounts, rider: { ...base.mounts.rider, sprite: "/game/other/x.png" } },
    { ...base.mounts, rider: { ...base.mounts.rider, name: "" } },
    { ...base.mounts, zones: [] },
    { ...base.mounts, zones: [{ ...good, x1: good.x0 + 100 }] },
    { ...base.mounts, zones: [{ ...good, postX: good.x1 + 10 }] },
    { ...base.mounts, extra: 1 },
    "kha_rha",
  ]) assert.ok(withMounts(bad).length > 0, JSON.stringify(bad).slice(0, 80));
  const pit = base.world.pits[0];
  assert.match(withMounts({ ...base.mounts, zones: [{ id: "over-pit", x0: pit.x - 200, x1: pit.x + 300, postX: pit.x - 100 }] }).join(), /overlaps a pit/);
  const roof = base.world.platforms.find((p) => p.collision === "solid");
  assert.match(withMounts({ ...base.mounts, zones: [{ id: "under-roof", x0: roof.x - 100, x1: roof.x + 400, postX: roof.x }] }).join(), /solid roof/);
  const arena = base.world.bossArena;
  assert.match(withMounts({ ...base.mounts, zones: [{ id: "arena", x0: arena.x, x1: arena.x + 500, postX: arena.x + 50 }] }).join(), /boss arena/);
  assert.match(withMounts({ ...base.mounts, zones: [good, { ...good, id: "twin" }] }).join(), /overlaps another zone/);
});
