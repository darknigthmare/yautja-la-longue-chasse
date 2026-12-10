import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesHunterSupportV268';
  export * from './app/game/isles/islesEquipmentV268';
  export * from './app/game/systems/huntMeleeCombat';
  export {defaultSave} from './app/game/save';
  export {DEFAULT_SHIP_ID} from './app/game/shipCatalogue';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const G = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const dt = 1 / 60;
const actor = () => ({ x: 10, y: 0, z: 10, facing: 0, grounded: true, health: 100 });
const input = overrides => ({ dt, actor: actor(), targets: [], groundAt: () => 0, clear: () => true, ...overrides });
function saveWith({ hound = false, bond = 100, catalogueId = "original-companion-01", companions = false } = {}) {
  const save = G.defaultSave("2026-12-08T00:00:00Z");
  save.loadout = { ...save.loadout, weaponIds: ["wristblades", "combistick"] };
  save.inventory.unlockedWeaponIds = [...new Set([...save.inventory.unlockedWeaponIds, "wristblades", "combistick"])];
  if (hound) save.houndsV147 = { version: 1, activeHoundId: "owned-hound", hounds: [{
    id: "owned-hound", name: "Chien recruté", catalogueId, bond, condition: "ready",
    sessionId: null, sessionGain: 0, woundedAt: null, diedAt: null,
  }] };
  if (companions) save.expeditionRoster = { version: 2, ownerCreatedAt: save.createdAt, settledRunIds: [],
    members: ["karhek", "saketh"].map(id => ({ id, assignedShipId: G.DEFAULT_SHIP_ID, availability: "ready" })) };
  return save;
}
function fixture(options = {}) {
  const save = saveWith(options), snapshot = G.createIslesHunterSupportSnapshotV268(save, { shipId: G.DEFAULT_SHIP_ID });
  const state = G.createIslesHunterSupportV268(snapshot, actor());
  const equipment = G.createIslesEquipmentV268(snapshot.loadout);
  return { save, snapshot, state, equipment };
}
function steps(state, scene, seconds) {
  const output = [];
  for (let frame = 0; frame < Math.ceil(seconds / dt); frame++) output.push(G.stepIslesHunterSupportV268(state, scene));
  return output;
}
const target = (values = {}) => ({ id: "prey", x: 10, y: 0, z: 11.2, health: 100, maxHealth: 100,
  armed: true, damage: 20, ...values });

test("an empty campaign never receives catalogue companions or a free hound", () => {
  const save = saveWith(), before = JSON.stringify(save);
  const snapshot = G.createIslesHunterSupportSnapshotV268(save, { shipId: G.DEFAULT_SHIP_ID });
  assert.equal(snapshot.hound, null); assert.deepEqual(snapshot.companions, []);
  assert.equal(G.createIslesHunterSupportV268(snapshot, actor()).hound, null);
  assert.equal(JSON.stringify(save), before);
});

test("the actual selected, ready hound is admitted; wounds, death and absent resident habitat refuse it", () => {
  for (const condition of ["wounded", "dead"]) {
    const save = saveWith({ hound: true }); save.houndsV147.hounds[0].condition = condition;
    assert.equal(G.createIslesHunterSupportSnapshotV268(save, { shipId: G.DEFAULT_SHIP_ID }).hound, null);
  }
  const dead = saveWith({ hound: true }); dead.houndsV147.hounds[0].diedAt = "2026-11-01T00:00:00Z";
  assert.equal(G.createIslesHunterSupportSnapshotV268(dead).hound, null, "A recorded death overrides a forged ready condition");
  const absent = saveWith({ hound: true }); delete absent.houndsV147.activeHoundId;
  assert.equal(G.createIslesHunterSupportSnapshotV268(absent).hound, null);
  const resident = saveWith({ hound: true, catalogueId: "breche" });
  assert.equal(G.createIslesHunterSupportSnapshotV268(resident).hound, null);
  assert.equal(G.createIslesHunterSupportSnapshotV268(resident, { shipId: G.DEFAULT_SHIP_ID }).hound, null);
  assert.equal(fixture({ hound: true }).state.hound.id, "owned-hound");
});

test("only recruited partners ready on the proven hull enter, with at most two explicit identities", () => {
  const save = saveWith({ companions: true });
  assert.deepEqual(G.createIslesHunterSupportSnapshotV268(save).companions, []);
  const snapshot = G.createIslesHunterSupportSnapshotV268(save, { shipId: G.DEFAULT_SHIP_ID });
  assert.deepEqual(snapshot.companions.map(member => member.id), ["karhek", "saketh"]);
  assert.deepEqual(G.createIslesHunterSupportV268(snapshot, actor(), { companionIds: ["saketh", "saketh", "cold-trace"] }).companions.map(member => member.id), ["saketh"]);
  save.expeditionRoster.members[0].availability = "recovering";
  assert.deepEqual(G.createIslesHunterSupportSnapshotV268(save, { shipId: G.DEFAULT_SHIP_ID }).companions.map(member => member.id), ["saketh"]);
  save.expeditionRoster.ownerCreatedAt = "foreign-owner";
  assert.deepEqual(G.createIslesHunterSupportSnapshotV268(save, { shipId: G.DEFAULT_SHIP_ID }).companions, []);
});

test("field crew cannot bypass their clan agreement and installed cabin with a roster row alone", () => {
  const save = saveWith({ companions: true });
  save.expeditionRoster.members.push({ id: "cold-trace", assignedShipId: G.DEFAULT_SHIP_ID, availability: "ready" });
  const snapshot = G.createIslesHunterSupportSnapshotV268(save, { shipId: G.DEFAULT_SHIP_ID });
  assert.ok(!snapshot.companions.some(member => member.id === "cold-trace"));
});

test("snapshots and live orders never mutate campaign possessions, bond or rewards", () => {
  const f = fixture({ hound: true, companions: true }), before = JSON.stringify(f.save);
  G.commandIslesHoundV268(f.state, "recall", input());
  G.commandIslesCompanionV268(f.state, "karhek", "hold", input());
  steps(f.state, input(), 1);
  f.snapshot.loadout.weaponIds[0] = "rifle";
  f.state.companions[0].appearance.skinId = "ashen-mottle";
  assert.equal(JSON.stringify(f.save), before);
  assert.equal(f.state.hound.bond, 100);
});

test("hound bond gates the established orders and real tracking marks expire on simulation time", () => {
  const locked = fixture({ hound: true, bond: 0 });
  assert.equal(G.commandIslesHoundV268(locked.state, "track", input()).reason, "locked");
  const f = fixture({ hound: true, bond: 25, catalogueId: "original-companion-05" });
  const scene = input({ targets: [target({ z: 14 })] });
  assert.equal(G.commandIslesHoundV268(f.state, "track", scene).accepted, true);
  const first = G.stepIslesHunterSupportV268(f.state, scene);
  assert.deepEqual(first.marks, [{ targetId: "prey", seconds: 6 }]);
  assert.ok(f.state.marks.prey > f.state.elapsed);
  assert.equal(steps(f.state, scene, 1).flatMap(step => step.marks).length, 0, "A completed track is not repeatedly credited");
  steps(f.state, scene, 6);
  assert.equal(f.state.marks.prey, undefined);
});

test("a guard signature produces one native 20-point bite; ordinary attack retains its cadence", () => {
  const f = fixture({ hound: true });
  const scene = input({ targets: [target({ z: 10.7 })] });
  assert.equal(G.commandIslesHoundV268(f.state, "signature", scene).accepted, true);
  const hits = steps(f.state, scene, 2).flatMap(step => step.hits);
  assert.equal(hits.length, 1); assert.equal(hits[0].amount, 20); assert.equal(hits[0].source, "hound");
  assert.equal(f.state.hound.field.ordersCompleted, 1);
  assert.equal(G.commandIslesHoundV268(f.state, "attack", scene).accepted, true);
  const attacks = steps(f.state, scene, 2).flatMap(step => step.hits);
  assert.ok(attacks.length >= 2 && attacks.length <= 3);
  assert.ok(attacks.every(hit => hit.amount === 12));
});

test("hound attack refuses bosses, aerial prey, cover and out-of-range designations", () => {
  for (const scene of [input({ targets: [target({ boss: true })] }), input({ targets: [target({ y: 3 })] }),
    input({ targets: [target()], clear: () => false }), input({ targets: [target({ z: 40 })] })]) {
    const f = fixture({ hound: true });
    assert.equal(G.commandIslesHoundV268(f.state, "attack", scene).reason, "no-target");
    assert.equal(steps(f.state, scene, 1).flatMap(step => step.hits).length, 0);
  }
});

test("real ground/obstruction adapters block support motion without snapping it to the player", () => {
  for (const world of [{ clear: () => false }, { groundAt: () => 4 }, { groundAt: () => null }]) {
    const f = fixture({ hound: true, companions: true });
    const scene = input({ actor: { ...actor(), x: 30 }, ...world });
    steps(f.state, scene, 2);
    assert.equal(f.state.hound.x, 10); assert.equal(f.state.hound.z, 10);
    assert.ok(f.state.hound.blockedSeconds > 1);
    assert.ok(f.state.companions.every(member => member.x === 10 && member.z === 10));
  }
});

test("rabattage emits a real displacement toward the hunter and refuses an obstructed destination", () => {
  const f = fixture({ hound: true, bond: 50 });
  Object.assign(f.state.hound, { x: 20.25, z: 10 });
  Object.assign(f.state.hound.field, { x: 20.25 * 40, y: 10 * 40 });
  const scene = input({ targets: [target({ x: 18, z: 10 })] });
  assert.equal(G.commandIslesHoundV268(f.state, "drive", scene).accepted, true);
  const out = G.stepIslesHunterSupportV268(f.state, scene);
  assert.equal(out.pushes.length, 1); assert.ok(out.pushes[0].dx < 0); assert.equal(out.pushes[0].dz, 0);
  const blocked = G.stepIslesHunterSupportV268(f.state, { ...scene, groundAt: x => x < 18 ? null : 0 });
  assert.equal(blocked.pushes.length, 0);
});

test("retaliation uses the post-hit prey state; wounded hounds recall and a dead hound stays inert", () => {
  const f = fixture({ hound: true }), hound = f.state.hound;
  const hit = { source: "hound", sourceId: hound.id, targetId: "prey", amount: 12 };
  G.resolveIslesSupportHitV268(f.state, hit, { dead: true, damage: 20 });
  assert.equal(hound.field.health, hound.field.maxHealth);
  G.resolveIslesSupportHitV268(f.state, hit, { dead: false, damage: 20 });
  assert.equal(hound.field.health, hound.field.maxHealth - 7);
  G.damageIslesHunterSupportV268(f.state, hound.id, hound.field.maxHealth * .7);
  assert.equal(hound.field.wounded, true); assert.equal(hound.field.order, "recall");
  assert.equal(G.commandIslesHoundV268(f.state, "attack", input({ targets: [target()] })).reason, "wounded");
  G.damageIslesHunterSupportV268(f.state, hound.id, 1000);
  assert.equal(hound.field.dead, true);
  const before = JSON.stringify(hound);
  assert.equal(G.commandIslesHoundV268(f.state, "recall", input()).reason, "dead");
  assert.equal(steps(f.state, input({ targets: [target()] }), 2).flatMap(step => step.hits).length, 0);
  assert.equal(JSON.stringify(hound), before);
});

test("partners follow and hold physically, preserving stealth until an observed threat exists", () => {
  const f = fixture({ companions: true });
  const scene = input({ actor: { ...actor(), x: 14 }, targets: [target()] });
  assert.equal(steps(f.state, scene, 1).flatMap(step => step.hits).length, 0);
  const member = f.state.companions[0]; assert.ok(member.x > 10);
  assert.equal(G.commandIslesCompanionV268(f.state, member.id, "hold", scene).accepted, true);
  const before = { x: member.x, z: member.z };
  steps(f.state, input({ actor: { ...actor(), x: 30 } }), 1);
  assert.deepEqual({ x: member.x, z: member.z }, before);
  const threat = target({ x: member.x, z: member.z + 1, threatening: true });
  const hits = steps(f.state, input({ targets: [threat] }), 1).flatMap(step => step.hits);
  assert.ok(hits.some(hit => hit.sourceId === member.id && hit.amount === 9));
  assert.equal(steps(f.state, input({ targets: [{ ...threat, boss: true }] }), 3).flatMap(step => step.hits).length, 0);
});

test("companion damage keeps native invulnerability and aid spends one real medicomp near the player", () => {
  const f = fixture({ companions: true }), member = f.state.companions[0];
  assert.equal(G.damageIslesHunterSupportV268(f.state, member.id, 1000), true);
  assert.equal(member.status, "downed"); assert.equal(member.health, 0);
  assert.equal(G.damageIslesHunterSupportV268(f.state, member.id, 50), false);
  const before = f.equipment.medicomps;
  assert.equal(G.commandIslesCompanionV268(f.state, member.id, "aid", input({ clear: () => false }), f.equipment).accepted, false);
  assert.equal(f.equipment.medicomps, before);
  assert.equal(G.commandIslesCompanionV268(f.state, member.id, "aid", input(), f.equipment).accepted, true);
  assert.equal(f.equipment.medicomps, before - 1); assert.ok(Math.abs(member.health - 55) < 1e-8); assert.equal(member.status, "active");
  assert.equal(G.damageIslesHunterSupportV268(f.state, member.id, 50), false, "Native recovery invulnerability still applies");
});

test("pause and action locks freeze support clocks and refuse new orders", () => {
  const f = fixture({ companions: true, hound: true });
  for (const gate of [{ paused: true }, { locked: true }]) {
    const scene = input({ ...gate, targets: [target({ threatening: true })] }), before = JSON.stringify(f.state);
    assert.equal(G.commandIslesHoundV268(f.state, "attack", scene).accepted, false);
    assert.equal(G.commandIslesCompanionV268(f.state, "karhek", "hold", scene).accepted, false);
    steps(f.state, scene, 3);
    assert.equal(JSON.stringify(f.state), before);
  }
});

for (const kind of ["heavy", "aerial", "guard-break", "throw", "execution"]) test(`existing ${kind} technique runs through the actual shared equipment controller`, () => {
  const f = fixture();
  const prey = target({ health: kind === "execution" ? 20 : 100, telegraphing: kind === "guard-break" });
  const scene = input({ actor: { ...actor(), grounded: kind !== "aerial" }, targets: [prey] });
  const request = { ...scene, snapshot: f.snapshot, loadout: f.snapshot.loadout };
  const stamina = f.equipment.stamina;
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, request, kind).accepted, true);
  assert.ok(f.equipment.stamina < stamina); assert.equal(f.equipment.melee.actionKind, kind);
  const charged = f.equipment.stamina;
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, request, kind).accepted, false);
  assert.equal(f.equipment.stamina, charged, "The same intent cannot spend twice during startup");
  const hits = [];
  for (let tick = 0; tick < 90; tick++) hits.push(...G.stepIslesEquipmentV268(f.equipment,
    { ...scene, loadout: f.snapshot.loadout, health: 100, maxHealth: 100 }).hits);
  assert.equal(hits.length, 1); assert.equal(hits[0].targetId, "prey"); assert.equal(hits[0].weapon, "wristblades");
  assert.ok(hits[0].amount > 0);
});

test("advanced techniques reject unavailable possessions, endurance, wrong footing and protected/obscured targets", () => {
  const f = fixture(), scene = input({ targets: [target()] });
  const request = { ...scene, snapshot: f.snapshot, loadout: f.snapshot.loadout };
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, request, "aerial").accepted, false);
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, request, "execution").accepted, false);
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, { ...request, targets: [target({ health: 10, boss: true })] }, "execution").accepted, false);
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, { ...request, clear: () => false }, "throw").accepted, false);
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, { ...request, paused: true }, "heavy").accepted, false);
  f.equipment.stamina = 0;
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, request, "heavy").reason, "stamina");
  f.equipment.stamina = 100; f.snapshot.unlockedWeaponIds = [];
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, request, "heavy").reason, "not-owned");
});

test("the real equipment impact rechecks cover after an accepted technique startup", () => {
  const f = fixture(), scene = input({ targets: [target()] });
  assert.equal(G.requestIslesHunterTechniqueV268(f.equipment, { ...scene, snapshot: f.snapshot, loadout: f.snapshot.loadout }, "throw").accepted, true);
  const hits = [];
  for (let tick = 0; tick < 90; tick++) hits.push(...G.stepIslesEquipmentV268(f.equipment,
    { ...scene, clear: () => false, loadout: f.snapshot.loadout, health: 100, maxHealth: 100 }).hits);
  assert.equal(hits.length, 0);
});

test("the native throw impulse moves a real metric target, lifts it and returns exactly to its ground", () => {
  const book = G.createIslesHunterReactionsV268(), prey = target();
  assert.equal(G.applyIslesHunterReactionV268(book, actor(), prey,
    { knockbackSpeed: 720 / 40, verticalKnockbackSpeed: 250 / 40, hitStunSeconds: .58, breaksGuard: true }), true);
  const originZ = prey.z;
  let peak = 0, last;
  for (let frame = 0; frame < 360 && book.size; frame++) {
    [last] = G.stepIslesHunterReactionsV268(book, { dt: 1 / 120, targets: [prey], clear: () => true, groundAt: () => 0 });
    assert.ok(last); assert.ok(last.offsetY >= 0);
    prey.x = last.x; prey.z = last.z;
    peak = Math.max(peak, last.offsetY);
  }
  assert.ok(prey.z - originZ > 2 && prey.z - originZ < 2.3);
  assert.ok(peak > .5 && peak < .7);
  assert.equal(last.offsetY, 0); assert.equal(last.y, 0); assert.equal(last.active, false); assert.equal(book.size, 0);
});

test("the projection collision adapter prevents crossing a wall, an invalid surface or a ceiling", () => {
  for (const kind of ["wall", "surface", "ceiling"]) {
    const book = G.createIslesHunterReactionsV268(), prey = target();
    G.applyIslesHunterReactionV268(book, actor(), prey,
      { knockbackSpeed: 18, verticalKnockbackSpeed: 6.25, hitStunSeconds: .58 });
    const world = { groundAt: zOrX => 0, clear: () => true };
    if (kind === "wall") world.clear = (_a, b) => b.z < 11.6;
    if (kind === "surface") world.groundAt = (_x, z) => z < 11.6 ? 0 : null;
    if (kind === "ceiling") world.clear = (_a, b) => b.y < 1.25;
    let maximumY = 0;
    for (let frame = 0; frame < 180 && book.size; frame++) {
      const [next] = G.stepIslesHunterReactionsV268(book, { dt, targets: [prey], ...world });
      prey.x = next.x; prey.z = next.z;
      maximumY = Math.max(maximumY, next.y);
      if (kind !== "ceiling") assert.ok(prey.z < 11.6);
    }
    if (kind === "ceiling") assert.ok(maximumY < .25);
    assert.equal(book.size, 0);
  }
});

test("reaction pause freezes impulses, boss reactions keep their native scale and dead targets disappear", () => {
  const book = G.createIslesHunterReactionsV268(), prey = target({ boss: true });
  G.applyIslesHunterReactionV268(book, actor(), prey,
    { knockbackSpeed: 18, verticalKnockbackSpeed: 6.25, hitStunSeconds: .58 });
  const initial = book.get(prey.id);
  assert.ok(Math.abs(initial.vz - 18 * .48) < 1e-8);
  assert.ok(Math.abs(initial.vy - 6.25 * .48) < 1e-8);
  assert.ok(Math.abs(initial.hitStunSeconds - .58 * .48) < 1e-8);
  const before = JSON.stringify([...book]);
  assert.deepEqual(G.stepIslesHunterReactionsV268(book,
    { dt, targets: [prey], groundAt: () => 0, clear: () => true, paused: true }), []);
  assert.equal(JSON.stringify([...book]), before);
  prey.dead = true;
  assert.deepEqual(G.stepIslesHunterReactionsV268(book, { dt, targets: [prey], groundAt: () => 0, clear: () => true }), []);
  assert.equal(book.size, 0);
});

test("reaction callbacks reject non-finite impulses and invalid time without moving an actor", () => {
  const book = G.createIslesHunterReactionsV268(), prey = target();
  assert.equal(G.applyIslesHunterReactionV268(book, actor(), prey,
    { knockbackSpeed: Infinity, verticalKnockbackSpeed: 6.25, hitStunSeconds: .58 }), false);
  assert.equal(book.size, 0);
  G.applyIslesHunterReactionV268(book, actor(), prey,
    { knockbackSpeed: 18, verticalKnockbackSpeed: 6.25, hitStunSeconds: .58 });
  const before = JSON.stringify([...book]);
  G.stepIslesHunterReactionsV268(book, { dt: NaN, targets: [prey], groundAt: () => 0, clear: () => true });
  assert.equal(JSON.stringify([...book]), before);
});
