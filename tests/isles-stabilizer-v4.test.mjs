import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import ts from "typescript";

// Use the live equipment step (V284 activations) and the same FPS adapter as IslesModeV1.
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: {
    contents: `
      export { createIslesEquipmentV268, stepIslesEquipmentV268, islesWeaponAssistanceV284 } from './app/game/isles/islesEquipmentV268';
      export { stepIslesFpsPlasmaLockV1 } from './app/game/isles/islesFpsPlasmaTargetingV1';
      export { collectIslesSubjectsV268 } from './app/game/isles/islesSessionSubjectsV268';
      export { islesHumanBladeContactV1 } from './app/game/fps/fpsHandSurfaceV1';
      export { aimIslesFpsV1 } from './app/game/isles/islesFpsControlsV1';
    `,
    resolveDir: root, loader: "ts",
  },
  bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent",
});
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64"));

// The host line itself, not a copy: what the frame really sends to the acquisition.
const source = await readFile(root + "app/game/IslesModeV1.tsx", "utf8");
const ast = ts.createSourceFile("IslesModeV1.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const people = JSON.parse(await readFile(root + "app/game/data/islesLivingWorldV1.json", "utf8")).people;
const locks = [], contacts = [];
(function find(node) {
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
    node.left.getText(ast) === "fpsPlasmaLock" && node.right.getText(ast).includes("stepIslesFpsPlasmaLockV1(")) locks.push(node.right.getText(ast));
  if (ts.isVariableDeclaration(node) && node.name.getText(ast) === "confirmWeaponContact") contacts.push(node.initializer.getText(ast));
  ts.forEachChild(node, find);
})(ast);
assert.equal(locks.length, 1, "one production FPS acquisition");
assert.equal(contacts.length, 1, "one production contact receipt");
const hostContact = ts.transpileModule(`(${contacts[0]})(hit, before, accepted); fpsHumanContactAt`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const hostLock = ts.transpileModule(`(${locks[0]})`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

const arm = "articulated-arm";
const caster = "plasma-caster";
const dt = .05;
function fixture(other = caster, model = "jungle-articulated-arm") {
  const loadout = { armorId: "hunter", weaponIds: [arm, other], gearIds: ["netgun", "snare"] };
  const state = m.createIslesEquipmentV268(loadout, { modelSelections: { [arm]: model } });
  const targets = [{ id: "subject", x: 0, y: 0, z: 6 }];
  const step = extra => m.stepIslesEquipmentV268(state, {
    dt, actor: { x: 0, y: 0, z: 0, facing: 0, grounded: true },
    health: 100, maxHealth: 100, loadout, targets, clear: () => true, ...extra,
  });
  const lock = (previous = null, { target = targets[0].id, bodies = targets, clear = () => true } = {}) => {
    const result = runInNewContext(hostLock, {
      stepIslesFpsPlasmaLockV1: m.stepIslesFpsPlasmaLockV1, islesWeaponAssistanceV284: m.islesWeaponAssistanceV284,
      fpsPlasmaLock: previous, fpsAim: { point: { x: 0, y: 1, z: 6 }, targetId: target }, fpsActive: true, gearInHand: false, gear: undefined,
      selectedWeapon: loadout.weaponIds[state.selected], aiming: true, maskWorn: true, match: null, dueling: false, actionLocked: false,
      fieldBusy: false, maskBusy: false, plasmaBusy: false, eye: { x: 0, y: 1, z: 0 }, fpsTargets: bodies, lockAttack: { rangePx: 600 },
      dt, equipment: state, map: null, freeRules: { perception: { bushCover: 0 } }, lineOfSightFreeV1: clear,
    });
    return result && structuredClone(result);
  };
  return { state, step, lock };
}

function checkPassive(state, result) {
  assert.deepEqual(result.hits, []);
  assert.equal(result.noise, 0);
  assert.deepEqual(state.projectiles, []);
}

test("Isles refuses the support arm without its paired caster or enough energy and spends nothing", () => {
  for (const [other, energy] of [["wristblades", 100], [caster, 2]]) {
    const { state, step } = fixture(other);
    state.energy = energy;
    const result = step({ firePressed: true, fireHeld: true });
    checkPassive(state, result);
    assert.deepEqual(result.activations, []);
    assert.deepEqual(result.events, []);
    assert.equal(state.energy, energy);
    assert.equal(state.cooldowns[arm] ?? 0, 0);
    assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 0);
    assert.equal(state.weaponMechanics.stabilizerModelId, null);
    assert.match(state.message, other === caster ? /insuffisante/ : /canon d’épaule/);
  }
});

test("Isles charges one activation per press, including when held past the cooldown", () => {
  for (const model of ["jungle-articulated-arm", "wolf-articulated-arm", "scar-articulated-arm-avp",
    "celtic-articulated-arm-avp", "chopper-articulated-arm-avp"]) {
    const { state, step, lock } = fixture(caster, model);
    const { energy, stamina, ammo } = structuredClone(state);
    const result = step({ firePressed: true, fireHeld: true });
    checkPassive(state, result);
    assert.deepEqual(result.activations.map(({ kind, modelId, duration }) => ({ kind, modelId, duration })),
      [{ kind: "stabilizer", modelId: model, duration: 8 }]);
    assert.deepEqual(result.events, ["weapon-switch"]);
    assert.equal(state.weaponMechanics.stabilizerModelId, model);
    assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 8);
    assert.ok(state.cooldowns[arm] > 0);
    assert.equal(lock(), null);
    // One extra press during cooldown, then one second held and released.
    for (let i = 0; i < 20; i++) {
      const held = step({ firePressed: i === 0, fireHeld: i < 19 });
      checkPassive(state, held);
      assert.deepEqual(held.activations, []);
    }
    assert.equal(state.cooldowns[arm], 0);
    assert.ok(Math.abs(state.weaponMechanics.stabilizerRemainingSeconds - 7) < 1e-9);
    assert.equal(state.energy, energy - 3);
    assert.equal(state.stamina, stamina);
    assert.deepEqual(state.ammo, ammo);
  }
});

test("the FPS host carries the eight-second boost to the other slot and restores normal acquisition on expiry", () => {
  const basic = fixture();
  basic.step({ switchWeapon: true });
  const normal = basic.lock();
  assert.ok(normal.progress > 0 && normal.progress < 1);

  const { state, step, lock } = fixture();
  step({ firePressed: true });
  step({ paused: true, switchWeapon: true });
  assert.equal(state.selected, 0);
  assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 8);
  step({ switchWeapon: true });
  assert.equal(state.selected, 1);
  assert.equal(state.weaponMechanics.stabilizerModelId, state.modelProfiles[arm].modelId);
  const boosted = lock();
  assert.deepEqual(boosted.point, normal.point);
  assert.ok(Math.abs(boosted.progress / normal.progress - m.islesWeaponAssistanceV284(state).acquisitionMultiplier) < 1e-10);
  assert.ok(Math.abs(boosted.progress / normal.progress - 1.4) < 1e-10);
  assert.equal(lock(boosted, { target: null }), null);
  assert.equal(lock(boosted, { clear: () => false }), null);

  for (let elapsed = dt; elapsed < 7.9; elapsed += dt) step();
  assert.ok(state.weaponMechanics.stabilizerRemainingSeconds > 0);
  assert.deepEqual(lock(), boosted);
  for (let i = 0; i < 4; i++) step();
  assert.equal(state.weaponMechanics.stabilizerRemainingSeconds, 0);
  assert.equal(state.weaponMechanics.stabilizerModelId, null);
  assert.deepEqual(lock(), normal);
  assert.ok(Math.abs(lock(boosted).progress - boosted.progress - normal.progress) < 1e-10);
  assert.equal(state.projectiles.length, 0);
});

test("a child on the sight line is neither aimed at nor acquired, even with the stabilised arm", () => {
  const { step, lock } = fixture();
  step({ firePressed: true });
  step({ switchWeapon: true });
  // The shipped roster, with one more type that is only a minor.
  const types = { ...people.types, mineur: { minor: true } };
  const children = Object.keys(types).filter(id => types[id].child || types[id].minor);
  assert.ok(children.includes("enfant") && children.includes("lyceen"));
  const guard = Object.keys(types).find(id => types[id].armed && !types[id].dog);
  const person = type => ({ id: type, type, x: 0, y: 0, z: 6, yaw: 0, health: 60, armed: type === guard, state: "idle", dead: false });
  const bodies = type => m.collectIslesSubjectsV268({ map: { bases: null }, reverseRules: {}, freeRules: {}, people: { people: [person(type)] },
    peopleRules: { types, code: {} } });
  const look = targets => m.aimIslesFpsV1({ x: 0, y: 0, z: 0 }, { yaw: 0, pitch: -.03, eyeHeight: 1.2 }, targets, () => true);
  for (const type of children) {
    assert.deepEqual(bodies(type), []);
    assert.equal(look(bodies(type)).targetId, null);
    // Not even if its id were named as the body under the sight.
    assert.equal(lock(null, { target: "person:" + type, bodies: bodies(type) }), null);
  }
  const adult = bodies(guard);
  assert.equal(look(adult).targetId, "person:" + guard);
  assert.equal(lock(null, { target: "person:" + guard, bodies: adult }).targetId, "person:" + guard);
});

test("only a direct blow on a known adult marks the hands, never a child, a minor, a dog or a status pulse", () => {
  const types = { ...people.types, mineur: { minor: true } };
  const guard = Object.keys(types).find(id => types[id].armed && !types[id].dog);
  const dog = Object.keys(types).find(id => types[id].dog);
  const blow = (type, { hit = {}, before = 60, health = 20, accepted = true, reducedGore = false, city = false } = {}) => runInNewContext(hostContact, {
    hit: { targetId: "person:" + type, amount: 40, melee: true, contact: "blade", ...hit }, before, accepted, seconds: 12, fpsHumanContactAt: -Infinity,
    nativeTarget: () => ({ id: type, type, health }), hunter: { settings: { reducedGore } }, equipment: {}, hudFeedV1: {}, free: null,
    match: city ? { city: {}, humans: [] } : null, reversePeople: { types }, peopleRules: { types: city ? {} : types },
    islesHumanBladeContactV1: m.islesHumanBladeContactV1, confirmIslesWeaponHitV268() {}, recordIslesOutgoingHitV1() {},
  });
  for (const city of [false, true]) {
    assert.equal(blow(guard, { city }), 12);
    for (const type of Object.keys(types).filter(id => types[id].child || types[id].minor))
      assert.equal(blow(type, { city }), -Infinity, type);
    if (dog) assert.equal(blow(dog, { city }), -Infinity);
  }
  for (const refused of [{ accepted: false }, { health: 60 }, { reducedGore: true }, { hit: { melee: false } }, { hit: { source: "companion" } },
    { hit: { source: "hound" } }, { hit: { status: "bleeding" } }, { hit: { contact: "status" } }]) assert.equal(blow(guard, refused), -Infinity);
  assert.equal(blow("inconnu"), -Infinity);
});
