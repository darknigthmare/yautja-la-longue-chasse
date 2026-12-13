import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { R, flatMap, freeShotFixture } from "./helpers/isles-shot-runtime-v3.mjs";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesBiomaskCombatV3';
  export * from './app/game/systems/huntMeleeCombat';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const C = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const kit = { armorId: "hunter", weaponIds: ["wristblades", "plasmacaster"], gearIds: [] };

function fixture({ shield = false } = {}) {
  const session = R.createIslesBiomaskV1({ biomaskId: "jungle" }, "free:qa");
  const actor = { x: 30, y: 0, z: 30, facing: 0, health: 100, grounded: true, climbing: false, swimming: false };
  const input = { actor, groundAt: () => 0, clear: () => true };
  const loadout = shield ? { ...kit, weaponIds: ["wrist-shield", "wristblades"] } : kit;
  const equipment = R.createIslesEquipmentV268(loadout, shield ? { modelIds: { "wrist-shield": "feral-wrist-shield" } } : {});
  if (shield) {
    const energy = equipment.energy;
    const activated = R.stepIslesEquipmentV268(equipment, { dt: 1 / 60, actor, loadout,
      targets: [], clear: () => true, groundHeight: () => 0, health: actor.health, maxHealth: 100,
      maskWorn: true, jammed: false, firePressed: true });
    assert.equal(activated.activations[0]?.kind, "shield");
    assert.equal(equipment.energy, energy - 4, "activate the real guard once before the incoming hit");
  }
  actor.cloakEnergy = equipment.energy;
  const target = () => R.islesShotTargetV3(actor);
  function ray(zone = "head", behind = false) {
    const body = target(), volume = body.volumes.find(v => v.zone === zone);
    const direction = behind ? -1 : 1;
    const origin = { x: actor.x + Math.sin(actor.facing) * 8 * direction, y: volume.center.y,
      z: actor.z + Math.cos(actor.facing) * 8 * direction };
    const result = R.resolveIslesShotV3({ map: flatMap(), sourceId: "human-1", origin, aimPoint: volume.center, target: body, range: 20 });
    assert.equal(result.hit, true); assert.equal(result.contact.zone, zone);
    return result.contact;
  }
  return { session, input, equipment, ray,
    hit(contact, amount = 14, id = "human-1", context) {
      return C.mitigateIslesBiomaskHitV3(equipment, session, amount, id, contact, input, context);
    },
  };
}

test("a ray into the front shell wears the worn item and preserves the existing HP damage", () => {
  const f = fixture(), result = f.hit(f.ray());
  assert.equal(result.healthDamage, 14); assert.equal(f.session.item.mask.condition, 65);
  assert.deepEqual(result.biomask.events.map(event => event.type), ["impact"]);
  assert.match(f.session.message, /65 %/);
});

for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
  test(`front/rear distinction uses the contact orientation at yaw ${yaw}`, () => {
    const f = fixture(); f.input.actor.facing = yaw;
    const rear = f.ray("head", true), front = f.ray();
    f.input.actor.facing += Math.PI; // A subsequent turn cannot rewrite a contact.
    assert.equal(f.hit(rear).healthDamage, 14); assert.equal(f.session.item.mask.condition, 100);
    assert.equal(f.hit(front).healthDamage, 14); assert.equal(f.session.item.mask.condition, 65);
  });
}

for (const zone of ["torso", "legs"]) {
  test(`${zone} ray changes health without inventing mask wear`, () => {
    const f = fixture(), result = f.hit(f.ray(zone));
    assert.equal(result.healthDamage, 14); assert.equal(result.biomask, null);
    assert.equal(f.session.item.mask.condition, 100);
  });
}

test("unlocalised damage, companion targets, source mismatches and stale feet cannot hit the local mask", () => {
  const f = fixture(), contact = f.ray();
  for (const candidate of [undefined, { ...contact, targetId: "companion" }, { ...contact, sourceId: "another" },
    { ...contact, targetProfile: "unresolved-body-v3" }, { ...contact, targetFeet: { ...contact.targetFeet, x: 31 } }]) {
    assert.equal(f.hit(candidate).healthDamage, 14);
    assert.equal(f.session.item.mask.condition, 100);
  }
});

test("the real dodge and parry windows intercept the shell before the parry is consumed", () => {
  const dodge = fixture(); dodge.equipment.melee = C.requestHuntMeleeDodge(dodge.equipment.melee, 1).state;
  assert.equal(dodge.hit(dodge.ray()).healthDamage, 0); assert.equal(dodge.session.item.mask.condition, 100);
  const parry = fixture(); parry.equipment.melee = C.requestHuntMeleeParry(parry.equipment.melee).state;
  assert.equal(parry.hit(parry.ray()).healthDamage, 14 * .15);
  assert.equal(parry.session.item.mask.condition, 100);
  assert.equal(C.canHuntMeleeParry(parry.equipment.melee), false);
  assert.equal(parry.hit(parry.ray()).healthDamage, 14);
  assert.equal(parry.session.item.mask.condition, 65, "the consumed parry cannot protect a subsequent shot");
});

test("a real frontal shield absorbs 90 percent once and only the residual head impact wears the mask", () => {
  const f = fixture({ shield: true }), contact = f.ray(), beforeContact = structuredClone(contact);
  const energy = f.equipment.energy, sequence = f.equipment.sequence;
  const result = f.hit(contact, 14, "human-1", { actor: f.input.actor, attacker: contact.origin });
  assert.equal(result.healthDamage, 1.4);
  assert.ok(Math.abs((energy - f.equipment.energy) - 5.04) < 1e-9, "pay the absorbed 12.6 damage once");
  assert.equal(f.equipment.sequence, sequence + 1);
  assert.deepEqual(f.equipment.activationsV284.shieldImpact, { sequence: sequence + 1,
    origin: { x: 30, y: 0, z: 30 }, absorbed: 12.6, overloaded: false });
  assert.equal(f.session.item.mask.condition, 96.5);
  assert.equal(f.session.item.mask.maskId, "jungle");
  assert.deepEqual(result.biomask.events.map(event => event.type), ["impact"]);
  assert.deepEqual(contact, beforeContact, "shield feedback must preserve the measured head contact");
});

test("rear shots and missing attacker direction cannot spend shield energy or invent frontal protection", () => {
  const rear = fixture({ shield: true }), rearContact = rear.ray("head", true), rearEnergy = rear.equipment.energy;
  const result = rear.hit(rearContact, 14, "human-1", { actor: rear.input.actor, attacker: rearContact.origin });
  assert.equal(result.healthDamage, 14); assert.equal(result.biomask, null);
  assert.equal(rear.equipment.energy, rearEnergy); assert.equal(rear.equipment.activationsV284?.shieldImpact, undefined);
  assert.equal(rear.session.item.mask.condition, 100, "the rear of the skull is not the front shell");
  const unlocated = fixture({ shield: true }), energy = unlocated.equipment.energy;
  assert.equal(unlocated.hit(unlocated.ray()).healthDamage, 14);
  assert.equal(unlocated.equipment.energy, energy); assert.equal(unlocated.equipment.activationsV284?.shieldImpact, undefined);
  assert.equal(unlocated.session.item.mask.condition, 65, "a real front contact still reaches the mask without a shield direction");
});

test("an overloaded shield spends only its last energy and passes the exact remainder to mask condition", () => {
  const f = fixture({ shield: true }), contact = f.ray(), sequence = f.equipment.sequence;
  f.equipment.energy = 1;
  const result = f.hit(contact, 14, "human-1", { actor: f.input.actor, attacker: contact.origin });
  assert.equal(result.healthDamage, 11.5); assert.equal(f.equipment.energy, 0);
  assert.equal(f.equipment.weaponMechanics.shieldModelId, null);
  assert.equal(f.equipment.weaponMechanics.shieldRemainingSeconds, 0);
  assert.deepEqual(f.equipment.activationsV284.shieldImpact, { sequence: sequence + 1,
    origin: { x: 30, y: 0, z: 30 }, absorbed: 2.5, overloaded: true });
  assert.equal(f.session.item.mask.condition, 71.25);
  assert.deepEqual(result.biomask.events.map(event => event.type), ["impact"]);
});

test("dodge and parry intercept before an active shield without charging energy or wearing the mask", () => {
  for (const defence of ["dodge", "parry"]) {
    const f = fixture({ shield: true }), contact = f.ray(), energy = f.equipment.energy, sequence = f.equipment.sequence;
    f.equipment.melee = defence === "dodge" ? C.requestHuntMeleeDodge(f.equipment.melee, 1).state
      : C.requestHuntMeleeParry(f.equipment.melee).state;
    const result = f.hit(contact, 14, "human-1", { actor: f.input.actor, attacker: contact.origin });
    assert.equal(result.healthDamage, defence === "dodge" ? 0 : 14 * .15);
    assert.equal(result.biomask, null); assert.equal(f.session.item.mask.condition, 100);
    assert.equal(f.equipment.energy, energy); assert.equal(f.equipment.sequence, sequence);
    assert.equal(f.equipment.activationsV284?.shieldImpact, undefined);
    if (defence === "parry") assert.equal(C.canHuntMeleeParry(f.equipment.melee), false);
  }
});

test("later contacts in a fatal frame cannot damage a dead hunter or his mask",()=>{
  const f=fixture(),contact=f.ray();f.input.actor.health=0;
  const before=structuredClone(f.session.item.mask);
  assert.deepEqual(f.hit(contact),{healthDamage:0,biomask:null});assert.deepEqual(f.session.item.mask,before);
});

function nativeReceiver(f, targets = []) {
  const source=ts.createSourceFile("IslesModeV1.tsx",readFileSync(new URL("../app/game/IslesModeV1.tsx",import.meta.url),"utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  let receiver;
  function walk(node){if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.name.text==="receiveHunterHitV3")receiver=node.initializer.getText(source);ts.forEachChild(node,walk);}
  walk(source);assert.ok(receiver);
  const shieldContacts = [];
  const environment={...C,actor:f.input.actor,health:()=>f.input.actor.health,match:null,free:null,equipment:f.equipment,
    biomask:f.session,biomaskInput:()=>f.input,biomaskResult:()=>true,
    subjects:()=>targets,shieldContacts,seconds:12};
  const body=ts.transpileModule(`let biomaskFailureInStepV3=false;const receive=${receiver};return{receive,failedNow:()=>biomaskFailureInStepV3};`,
    {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
  return { ...new Function(...Object.keys(environment),body)(...Object.values(environment)), shieldContacts };
}

test("the actual host distinguishes the breaking hit from a later body hit within the same tick",()=>{
  const f=fixture();f.session.item.mask.condition=20;
  const host=nativeReceiver(f);
  assert.equal(host.receive(14,"human-1",f.ray()),14);assert.equal(host.failedNow(),true);
  assert.equal(f.session.item.mask.operation.forced,true);
  assert.equal(host.receive(14,"human-1",f.ray("torso")),14);assert.equal(host.failedNow(),false);
  f.input.actor.health=0;assert.equal(host.receive(14,"human-1",f.ray()),0);
});

test("the actual host forwards one physical attacker and records the single shield payment beside mask wear", () => {
  const f = fixture({ shield: true }), contact = f.ray(), energy = f.input.actor.cloakEnergy;
  const host = nativeReceiver(f, [{ id: "human-1", ...contact.origin }]);
  f.equipment.energy = 0; // The actual actor owns the current energy at the host boundary.
  assert.equal(host.receive(14, "human-1", contact), 1.4);
  assert.ok(Math.abs(f.input.actor.cloakEnergy - (energy - 5.04)) < 1e-9);
  assert.equal(f.input.actor.cloakEnergy, f.equipment.energy);
  assert.equal(host.shieldContacts.length, 1);
  const receipt = host.shieldContacts[0];
  assert.deepEqual({ ...receipt, energySpent: Math.round(receipt.energySpent * 100) / 100 },
    { attackerId: "human-1", before: 14, after: 1.4, at: 12, energySpent: 5.04 });
  assert.equal(f.session.item.mask.condition, 96.5); assert.equal(host.failedNow(), false);
});

test("a disconnected shell still on the face takes wear; carried and ground objects do not", () => {
  const f = fixture();
  R.commandIslesBiomaskV1(f.session, { type: "remove" }, f.input);
  R.stepIslesBiomaskV1(f.session, .6, f.input);
  assert.equal(R.biomaskOnlineV1(f.session.item.mask), false);
  assert.equal(R.biomaskWornV1(f.session.item.mask), true);
  f.hit(f.ray()); assert.equal(f.session.item.mask.condition, 65);
  R.stepIslesBiomaskV1(f.session, 2, f.input);
  assert.equal(f.session.item.mask.location, "stowed");
  f.hit(f.ray()); assert.equal(f.session.item.mask.condition, 65);
  R.commandIslesBiomaskV1(f.session, { type: "drop" }, f.input);
  R.stepIslesBiomaskV1(f.session, 2, f.input);
  assert.equal(f.session.item.mask.location, "ground");
  f.hit(f.ray()); assert.equal(f.session.item.mask.condition, 65);
});

test("actual Free NPC shots drive condition, failure, physical recovery and confirmed profile round-trip", () => {
  const f = fixture(), fight = freeShotFixture(29);
  f.input.actor = { ...fight.state.player.actor, health: fight.state.player.health };
  const receipts = [];
  fight.state.mitigateDamageV268 = (amount, id, contact) => {
    f.input.actor = { ...fight.state.player.actor, health: fight.state.player.health };
    const result = C.mitigateIslesBiomaskHitV3(f.equipment, f.session, amount, id, contact, f.input);
    receipts.push({ amount, id, contact, result }); return result.healthDamage;
  };
  for (let shot = 0; shot < 3; shot++) {
    fight.state.rng = 29; fight.shooter.fireTimer = 0; fight.step();
  }
  assert.equal(receipts.length, 3); assert.ok(receipts.every(r => r.contact.zone === "head"));
  assert.equal(f.session.item.mask.condition, 0); assert.equal(R.biomaskOnlineV1(f.session.item.mask), false);
  assert.equal(f.session.item.mask.operation.kind, "remove"); assert.equal(f.session.item.mask.operation.forced, true);
  R.stepIslesBiomaskV1(f.session, 2, f.input);
  const dropped = R.islesGroundBiomaskV1(f.session); assert.ok(dropped);
  assert.equal(R.commandIslesBiomaskV1(f.session, { type: "recover" }, f.input).accepted, true);
  R.stepIslesBiomaskV1(f.session, 1, f.input);
  assert.equal(f.session.item.mask.location, "stowed");
  assert.equal(R.commandIslesBiomaskV1(f.session, { type: "equip" }, f.input).reason, "broken");
  const profile = R.defaultIslesProfileV1(), memory = new Map();
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  profile.biomasksV1 = R.exportIslesBiomasksV1(f.session, f.input);
  assert.equal(R.saveIslesProfileV1(storage, profile), true);
  const reopened = R.createIslesBiomaskV1({ biomaskId: "jungle" }, "free:qa", R.loadIslesProfileV1(storage).profile.biomasksV1);
  assert.equal(reopened.item.mask.condition, 0); assert.equal(reopened.item.mask.location, "stowed");
  assert.equal(reopened.ledger.items.length, 1); assert.equal(reopened.item.mask.maskId, "jungle");
});

test("actual centre-mass Free gunfire retains health damage and leaves the mask intact", () => {
  const f = fixture(), fight = freeShotFixture(1); let contact;
  fight.state.mitigateDamageV268 = (amount, id, hit) => {
    contact = hit; f.input.actor = { ...fight.state.player.actor, health: fight.state.player.health };
    return C.mitigateIslesBiomaskHitV3(f.equipment, f.session, amount, id, hit, f.input).healthDamage;
  };
  const hp = fight.state.player.health; fight.step();
  assert.equal(contact.zone, "torso"); assert.ok(fight.state.player.health < hp);
  assert.equal(f.session.item.mask.condition, 100);
});
