import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `
export * from './app/game/systems/shipBoardingProtectionV17';
export * from './app/game/systems/shipBoardingCaptivesV10';
export { sweptProjectileImpactTime } from './app/game/systems/huntSystems';
export { overlapsSolidPlatform } from './app/game/systems/platformCollision';
`, resolveDir: root }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const r = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));

const captive = (extra = {}) => ({
  id: "barge-ecorcheuse-captive-01", name: "Captif de la soute", species: "offworld-noncombatant",
  origin: "project-original", x: 326, y: 530, width: 48, height: 94,
  health: 60, maxHealth: 60, velocityX: 0, velocityY: 0, grounded: true, status: "freed", ...extra,
});
const cover = (extra = {}) => ({ id: "cargo-shield", x: 400, y: 470, width: 34, height: 154,
  protection: 1, destructible: true, routeId: "ground", approach: "either", ...extra });
const world = (extra = {}) => ({ width: 1400, floorY: 624, minY: 0,
  platforms: [], climbables: [], covers: [cover()], hazards: [], ...extra });
const player = (extra = {}) => ({ x: 520, y: 504, width: 64, height: 120, ...extra });
const projectile = (extra = {}) => ({ id: 1, x: 100, y: 570, velocityX: 500, velocityY: 0,
  radius: 4, hostile: true, damage: 17, life: 3, coverGraceSeconds: 0, ...extra });
const enemy = (extra = {}) => ({ id: "guard", x: 90, y: 504, width: 48, height: 120,
  active: true, alive: true, health: 50, ...extra });
const context = (extra = {}) => ({ enemies: [], projectiles: [projectile()], brokenCoverIds: new Set(), ...extra });
const plan = (body, level, input = context(), hunter = player()) =>
  r.planBoardingCaptiveProtectionV17(body, level, hunter, 1, input);
const platform = (extra = {}) => ({ id: "catwalk", x: 300, y: 624, width: 400, height: 20,
  material: "metal", routeId: "ground", noiseMultiplier: 1, trackPersistence: 0, collision: "one-way", ...extra });
const hazard = (extra = {}) => ({ id: "steam", x: 450, y: 500, width: 100, height: 124,
  damagePerSecond: 20, movementMultiplier: 1, noisePerSecond: 0, trackMultiplier: 1,
  revealsCloak: false, telegraphSeconds: 0, kind: "steam", routeId: "ground", cycle: null, ...extra });

test("V17 incoming hostile fire selects reachable cover and the same body walks there", () => {
  const body = captive(), level = world(), hunter = player(), input = context();
  const before = JSON.stringify({ level, input: { ...input, brokenCoverIds: [] }, hunter });
  const keys = Object.keys(body).sort();
  assert.deepEqual(plan(body, level, input), {
    kind: "seek-cover", centerX: 466, feetY: 624, coverId: "cargo-shield", threatId: "1", threatKind: "projectile",
  });
  for (let frame = 0; frame < 100; frame++) {
    const x = body.x;
    r.stepBoardingCaptivesV10([body], level, hunter, frame / 60, 1 / 60, input);
    assert.ok(body.x - x >= 0 && body.x - x <= 115 / 60 + 1e-6, "physical speed cap applies");
    assert.equal(body.y + body.height, 624);
    assert.equal(r.overlapsSolidPlatform(body, level.platforms), false);
    assert.deepEqual(Object.keys(body).sort(), keys, "no new save keys or hidden path state");
  }
  const sheltered = plan(body, level, input);
  assert.equal(sheltered.kind, "shelter");
  assert.equal(sheltered.coverId, "cargo-shield");
  assert.ok(body.x >= 434, "entire collider is behind the actual cover");
  assert.equal(body.health, 60);
  assert.equal(JSON.stringify({ level, input: { ...input, brokenCoverIds: [] }, hunter }), before,
    "planning and escort movement leave world/threat inputs unchanged");
});

test("V17 shelter is geometric and never grants immunity or a smaller collider", () => {
  const body = captive({ x: 442 }), level = world();
  assert.equal(plan(body, level).kind, "shelter");
  const shot = projectile(), end = { x: 700, y: shot.y };
  const coverTime = r.sweptProjectileImpactTime(shot, end, shot.radius, level.covers[0]);
  const bodyTime = r.sweptProjectileImpactTime(shot, end, shot.radius, body);
  assert.ok(coverTime < bodyTime, "the native projectile sweep reaches the physical cover first");
  assert.equal(body.width, 48);
  assert.equal(body.height, 94);
  assert.equal(r.hurtBoardingCaptiveV12(body, 17), true, "other genuine damage still applies in shelter");
  assert.equal(body.health, 43);
  const exposed = captive();
  assert.ok(r.sweptProjectileImpactTime(shot, end, shot.radius, exposed) < coverTime,
    "a shot reaches the exposed actor before cover while it is still approaching");
});

test("V17 actual authored crate shields chest fire while the unchanged exposed head remains vulnerable", () => {
  const body = captive({ x: 1726 }), level = world({ width: 8000, covers: [cover({
    id: "sh5-s2-crate-0", x: 1610, y: 540, width: 92, height: 84,
    protection: .82, destructible: false,
  })] });
  const hunter = player({ x: 1800 });
  const shot = projectile({ x: 1470, y: 577, velocityX: 450 });
  assert.equal(plan(body, level, context({ projectiles: [shot] }), hunter).kind, "shelter");
  const high = projectile({ x: 1470, y: 532, velocityX: 450, radius: 1 });
  const exposed = plan(body, level, context({ projectiles: [high] }), hunter);
  assert.equal(exposed.kind, "brace", "head-height fire is never stopped by the lower crate");
  assert.notEqual(r.sweptProjectileImpactTime(high, { x: 1900, y: 532 }, 1, body), null);
  assert.equal(r.sweptProjectileImpactTime(high, { x: 1900, y: 532 }, 1, level.covers[0]), null);
  assert.equal(plan(body, level, context({ projectiles: [shot],
    brokenCoverIds: new Set(["sh5-s2-crate-0"]) }), hunter).kind, "brace");
});

test("V17 destroyed, low, unreachable and wrong-deck cover cannot claim protection", () => {
  const cases = [
    { label: "broken", level: world(), input: context({ brokenCoverIds: new Set(["cargo-shield"]) }) },
    { label: "below incoming fire", level: world({ covers: [cover({ y: 590, height: 34 })] }) },
    { label: "solid wall lies on the route", level: world({ platforms: [platform({
      id: "wall", x: 385, y: 500, width: 12, height: 124, collision: "solid",
    })] }) },
    { label: "cover only on upper deck", level: world({ covers: [cover({ y: 260, height: 154 })] }) },
    { label: "cover too far", level: world({ covers: [cover({ x: 650 })] }) },
    { label: "active danger at destination", level: world({ hazards: [hazard()] }) },
    { label: "active danger on the route", level: world({ hazards: [hazard({ x: 382, width: 10 })] }) },
    { label: "real sabotage area at destination", level: world(), input: context({ unsafeAreas: [hazard()] }) },
  ];
  for (const { label, level, input } of cases) assert.equal(plan(captive(), level, input).kind, "brace", label);
});

test("V17 cover must remain on the same supported deck across the entire route", () => {
  const level = world({ floorY: 1000, platforms: [
    platform({ id: "left", x: 250, width: 150 }),
    platform({ id: "right", x: 500, width: 170 }),
  ], covers: [cover({ x: 525 })] });
  const result = plan(captive(), level, context({ projectiles: [projectile({ velocityX: 800 })] }));
  assert.equal(result.kind, "brace", "a gap is not made into a same-deck route by the cover target");
  const supported = world({ floorY: 1000, platforms: [platform()], covers: [cover()] });
  assert.equal(plan(captive(), supported).kind, "seek-cover");
});

test("V17 visible live hostile threats qualify, occluded or inactive enemies do not", () => {
  const noShots = context({ projectiles: [], enemies: [enemy()] });
  assert.equal(plan(captive(), world(), noShots).threatKind, "hostile");
  for (const extra of [{ alive: false }, { active: false }, { health: 0 }, { x: 1250 }, { y: 50 }]) {
    assert.equal(plan(captive(), world(), context({ projectiles: [], enemies: [enemy(extra)] })), null);
  }
  const level = world({ platforms: [platform({ id: "occluding-wall", x: 210, y: 200,
    width: 35, height: 424, collision: "solid" })] });
  assert.equal(plan(captive(), level, noShots), null, "both captive and hunter lack sight through the wall");
});

test("V17 friendly, spent, receding and unrelated shots do not trigger a protective intent", () => {
  for (const extra of [{ hostile: false }, { damage: 0 }, { life: 0 }, { velocityX: -500 },
    { velocityX: 0 }, { y: 200 }, { x: -600 }, { velocityX: Number.NaN }]) {
    assert.equal(plan(captive(), world(), context({ projectiles: [projectile(extra)] })), null);
  }
  const level = world({ platforms: [platform({ id: "distant-wall", x: 130, y: 300,
    width: 8, height: 324, collision: "solid" })] });
  assert.equal(plan(captive(), level), null, "a shot blocked in another compartment is not a local threat");
});

test("V17 nearby hunter sight keeps shelter stable without hidden remembered state", () => {
  const body = captive({ x: 442 }), level = world({ covers: [cover({ y: 540, height: 84 })] });
  // The hunter watches from the threat side of the authored-height crate.
  // Its eye line reaches the captive above the crate, while the captive's
  // own line to the lower enemy centre is blocked. No report crosses a wall.
  const hunter = player({ x: 250 });
  const input = context({ projectiles: [], enemies: [enemy()] });
  for (let frame = 0; frame < 80; frame++) {
    assert.equal(plan(body, level, input, hunter).kind, "shelter");
    r.stepBoardingCaptivesV10([body], level, hunter, frame / 60, 1 / 60, input);
    assert.equal(body.x, 442);
  }
  assert.equal(plan(body, level, input, player({ x: 1100 })), null,
    "an absent or distant observer does not reveal a hidden enemy indefinitely");
});

test("V17 a hunter beyond a solid opaque wall cannot reveal its hidden enemy to the captive", () => {
  const body = captive({ x: 500 });
  const wall = platform({ id: "sealed-wall", x: 400, y: 300, width: 30, height: 324, collision: "solid" });
  const level = world({ covers: [], platforms: [wall] });
  const hunter = player({ x: 300 });
  const input = context({ projectiles: [], enemies: [enemy({ id: "enemy-behind-wall", x: 200 })] });
  const eyes = actor => ({ x: actor.x + actor.width / 2, y: actor.y + 12 });
  const enemyCentre = { x: 224, y: 564 };
  assert.equal(r.sweptProjectileImpactTime(eyes(hunter), enemyCentre, 0, wall), null,
    "the nearby hunter really can see the live enemy in its own compartment");
  assert.notEqual(r.sweptProjectileImpactTime(eyes(body), enemyCentre, 0, wall), null,
    "the captive cannot see that enemy");
  assert.notEqual(r.sweptProjectileImpactTime(eyes(hunter), eyes(body), 0, wall), null,
    "the same solid wall also blocks the hunter-to-captive sight line");
  assert.equal(plan(body, level, input, hunter), null,
    "a hidden threat must not pin the captive in place using an impossible shared report");
});

test("V17 brace retains ordinary escort movement and clearing threats resumes following", () => {
  const body = captive(), control = captive(), level = world({ covers: [] }), hunter = player();
  assert.equal(plan(body, level).kind, "brace");
  r.stepBoardingCaptivesV10([body], level, hunter, 0, .1, context());
  r.stepBoardingCaptivesV10([control], level, hunter, 0, .1);
  assert.deepEqual(body, control, "brace does not freeze a person in the line of fire");
  const safe = captive({ x: 442 }), destination = player({ x: 800 }), shelteredWorld = world();
  const before = safe.x;
  r.stepBoardingCaptivesV10([safe], shelteredWorld, destination, 0, .1,
    context({ projectiles: [], enemies: [] }));
  assert.ok(safe.x > before, "ordinary escort resumes as soon as the observed danger clears");
});

test("V17 reload continues a cover approach from unchanged actor fields", () => {
  const body = captive(), level = world(), hunter = player(), input = context();
  for (let frame = 0; frame < 20; frame++) r.stepBoardingCaptivesV10([body], level, hunter, frame / 60, 1 / 60, input);
  const reloaded = JSON.parse(JSON.stringify(body));
  for (let frame = 20; frame < 140; frame++) {
    r.stepBoardingCaptivesV10([body], level, hunter, frame / 60, 1 / 60, input);
    r.stepBoardingCaptivesV10([reloaded], level, hunter, frame / 60, 1 / 60, input);
    assert.deepEqual(reloaded, body);
  }
  assert.equal(r.validBoardingCaptivesV10([body], [captive()], level.width, level.floorY), true);
});

test("V17 restrained, downed, dead and airborne captives never gain a cover movement order", () => {
  for (const extra of [{ status: "restrained" }, { status: "downed", health: 0 },
    { status: "dead", health: 0 }, { grounded: false, velocityY: -210 }, { health: 0 }]) {
    assert.equal(plan(captive(extra), world()), null);
  }
});

test("V17 changing cover geometry, active hazards and array order changes only real decisions", () => {
  const level = world({ covers: [cover({ id: "b" }), cover({ id: "a" })] });
  const input = context({ projectiles: [projectile({ id: 9 }), projectile({ id: 2 })] });
  const first = plan(captive(), level, input);
  assert.equal(first.coverId, "a");
  assert.deepEqual(plan(captive(), { ...level, covers: [...level.covers].reverse() },
    { ...input, projectiles: [...input.projectiles].reverse() }), first);
  level.covers[0].height = level.covers[1].height = 30;
  level.covers[0].y = level.covers[1].y = 594;
  assert.equal(plan(captive(), level, input).kind, "brace");
  const periodic = world({ hazards: [hazard({ cycle: { periodSeconds: 10, activeSeconds: 2, phaseSeconds: 0 } })] });
  assert.equal(r.planBoardingCaptiveProtectionV17(captive(), periodic, player(), 1, context()).kind, "brace");
  assert.equal(r.planBoardingCaptiveProtectionV17(captive(), periodic, player(), 4, context()).kind, "seek-cover");
});
