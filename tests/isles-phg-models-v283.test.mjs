import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesEquipmentV268';
  export * from './app/game/isles/islesHunterSupportV268';
  export * from './app/game/systems/weaponModelGameplay';
  export * from './app/game/systems/huntMeleeCombat';
  export * from './app/game/isles/islesMovementV1';
  export * from './app/game/isles/islesMapV1';
  export { WEAPON_BY_ID } from './app/game/data';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false,
platform: "node", format: "esm", logLevel: "silent" });
const G = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const dt = 1 / 60;
const kit = (weapon, second = "wristblades") => ({ armorId: "hunter", weaponIds: [weapon, second], gearIds: ["netgun", "snare"] });
function fixture(weapon, model, second = "wristblades") {
  const loadout = kit(weapon, second), modelIds = model ? { [weapon]: model } : undefined;
  const state = G.createIslesEquipmentV268(loadout, { modelIds });
  const input = { dt, actor: { x: 10, y: 0, z: 10, facing: 0, grounded: true }, loadout,
    targets: [], clear: () => true, health: 100, maxHealth: 200 };
  return { state, input, modelIds };
}
function ticks(f, seconds, extra = {}) {
  const results = [];
  for (let t = 0; t < Math.ceil(seconds / dt); t++) results.push(G.stepIslesEquipmentV268(f.state, { ...f.input, ...extra }));
  return results;
}
function shot(f, extra = {}) {
  const weapon = f.input.loadout.weaponIds[f.state.selected];
  ticks(f, (f.state.cooldowns[weapon] ?? 0) + dt);
  return G.stepIslesEquipmentV268(f.state, { ...f.input, firePressed: true, fireHeld: true, ...extra });
}
const modelState = (f, id) => f.state.weaponMechanics?.models[id];

test("the copied model map supplies actual PHG reserves without granting extra family weapons", () => {
  const city = fixture("wrist-cannon", "city-wrist-launcher-phg");
  const trident = fixture("polearm", "gladiator-trident-phg");
  assert.equal(city.state.ammo["wrist-cannon"], 8);
  assert.equal(trident.state.ammo.polearm, 1);
  city.modelIds["wrist-cannon"] = "different-model";
  assert.equal(G.islesWeaponModelIdV283(city.state, "wrist-cannon"), "city-wrist-launcher-phg");
  assert.equal(fixture("polearm").state.ammo.polearm, undefined);
  const legacy = fixture("spear-gun");
  assert.equal(legacy.state.weaponMechanics, undefined);
  assert.equal(shot(legacy).fired.length, 1);
});

test("Crossbolt has three live magazine shots, a finite reserve and an actual reload", () => {
  const id = "feral-crossbolt-gun-phg", f = fixture("spear-gun", id);
  const initial = f.state.ammo["spear-gun"], profile = G.resolveWeaponModelGameplay("spear-gun", id);
  assert.equal(G.islesWeaponLoadedV283(f.state, "spear-gun"), true);
  for (let i = 0; i < 3; i++) {
    const result = shot(f);
    assert.deepEqual(result.fired, ["spear-gun"]);
    assert.equal(modelState(f, id).magazineRemaining, 2 - i);
  }
  assert.equal(f.state.ammo["spear-gun"], initial - 3);
  const reserve = f.state.ammo["spear-gun"];
  const reload = shot(f);
  assert.equal(reload.fired.length, 0);
  assert.equal(f.state.ammo["spear-gun"], reserve);
  assert.equal(modelState(f, id).reloadRemainingSeconds, profile.reloadSeconds);
  assert.equal(G.islesWeaponLoadedV283(f.state, "spear-gun"), false);
  ticks(f, profile.reloadSeconds + dt);
  assert.equal(modelState(f, id).magazineRemaining, Math.min(3, reserve));
  assert.equal(G.islesWeaponLoadedV283(f.state, "spear-gun"), true);
  assert.equal(shot(f).fired.length, 1);
  assert.equal(f.state.ammo["spear-gun"], reserve - 1);
});

test("switching and suspension cancel a magazine swap without refilling it", () => {
  const id = "feral-crossbolt-gun-phg", f = fixture("spear-gun", id);
  for (let i = 0; i < 3; i++) shot(f);
  shot(f); ticks(f, .2);
  const reserve = f.state.ammo["spear-gun"];
  const before = JSON.stringify(f.state);
  ticks(f, 2, { paused: true, switchWeapon: true, firePressed: true });
  assert.equal(JSON.stringify(f.state), before, "paused simulation cannot advance a reload or fire");
  G.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true });
  assert.equal(modelState(f, id).reloadRemainingSeconds, 0);
  assert.equal(modelState(f, id).magazineRemaining, 0);
  G.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true });
  assert.equal(shot(f).fired.length, 0, "returning to an empty weapon starts its full reload");
  ticks(f, .2); G.suspendIslesEquipmentV268(f.state);
  assert.equal(modelState(f, id).reloadRemainingSeconds, 0);
  assert.equal(modelState(f, id).magazineRemaining, 0);
  assert.equal(f.state.ammo["spear-gun"], reserve);
  assert.equal(G.islesWeaponLoadedV283(f.state, "spear-gun"), false);
});

test("Crossbolt turns in three dimensions only toward an observable point and keeps its launch identity", () => {
  const id = "feral-crossbolt-gun-phg", f = fixture("spear-gun", id);
  shot(f);
  const p = f.state.projectiles[0], speed = Math.hypot(p.vx, p.vy, p.vz);
  const aimPoint = { x: 30, y: 10, z: 30 };
  G.stepIslesEquipmentV268(f.state, { ...f.input, aimPoint, guidanceEnabled: true });
  assert.equal(p.weaponModelId, id);
  assert.ok(p.vx > 0 && p.vy > 0 && p.vz > 0);
  assert.ok(Math.abs(Math.hypot(p.vx, p.vy, p.vz) - speed) < 1e-7);
  const angle = Math.acos(p.vz / speed);
  assert.ok(angle <= G.resolveWeaponModelGameplay("spear-gun", id).projectileGuidanceTurnRate * dt + 1e-7);
  const velocity = [p.vx, p.vy, p.vz];
  G.stepIslesEquipmentV268(f.state, { ...f.input, aimPoint, guidanceEnabled: true,
    clear: (_a, b) => b !== aimPoint });
  assert.deepEqual([p.vx, p.vy, p.vz], velocity, "a newly hidden target cannot update guidance");
  const other = fixture("spear-gun", "feral-spear-gun-neca"); shot(other);
  const straight = other.state.projectiles[0];
  G.stepIslesEquipmentV268(other.state, { ...other.input, aimPoint, guidanceEnabled: true });
  assert.equal(straight.vx, 0); assert.equal(straight.vy, 0);
});

test("Crossbolt guidance stops after a weapon switch, lost mask permission or obstruction beyond the projectile", () => {
  for (const reason of ["switch", "mask", "not-aiming", "projectile-cover", "dead", "locked", "duel"]) {
    const f = fixture("spear-gun", "feral-crossbolt-gun-phg"); shot(f);
    const p=f.state.projectiles[0], velocity=[p.vx,p.vy,p.vz], aimPoint={x:30,y:8,z:30};
    const extra = reason === "switch" ? {switchWeapon:true,guidanceEnabled:true}
      : reason === "mask" ? {guidanceEnabled:false}
      : reason === "not-aiming" ? {}
      : reason === "dead" ? {health:0,guidanceEnabled:true}
      : reason === "locked" ? {locked:true,guidanceEnabled:true}
      : reason === "duel" ? {rangedLocked:true,guidanceEnabled:true}
      : {guidanceEnabled:true,clear:(a,b)=>a!==p||b!==aimPoint};
    G.stepIslesEquipmentV268(f.state,{...f.input,aimPoint,...extra});
    assert.deepEqual([p.vx,p.vy,p.vz],velocity,reason);
    assert.equal(p.weaponModelId,"feral-crossbolt-gun-phg",reason+" keeps its launch identity");
  }
});

test("Crossbolt pierces the allowed number of targets and is stopped by real cover", () => {
  const f = fixture("spear-gun", "feral-crossbolt-gun-phg");
  f.input.targets = [12, 14, 16, 18].map((z, i) => ({ id: "prey-" + i, x: 10, y: 0, z }));
  const all = [shot(f), ...ticks(f, 1)];
  assert.deepEqual(all.flatMap(r => r.hits).map(h => h.targetId), ["prey-0", "prey-1", "prey-2"]);
  const wall = fixture("spear-gun", "feral-crossbolt-gun-phg");
  wall.input.targets = [{ id: "hidden", x: 10, y: 0, z: 14 }];
  wall.input.clear = (_a, b) => b.z < 12;
  assert.equal([shot(wall), ...ticks(wall, 1)].flatMap(r => r.hits).length, 0);
});

test("the thrown Trident has one copy, wristblade fallback and unobstructed single recovery", () => {
  const f = fixture("polearm", "gladiator-trident-phg");
  assert.equal(shot(f).fired.length, 1);
  assert.equal(f.state.ammo.polearm, 0);
  G.stepIslesEquipmentV268(f.state, { ...f.input, melee: true });
  assert.equal(f.state.melee.profile.weaponId, "wristblades");
  ticks(f, 1); assert.equal(shot(f).fired.length, 0);
  ticks(f, 2);
  const dropped = f.state.projectiles.find(p => p.dropped); assert.ok(dropped);
  const atPickup = { ...f.input.actor, x: dropped.x, z: dropped.z };
  G.stepIslesEquipmentV268(f.state, { ...f.input, actor: atPickup, clear: () => false });
  assert.equal(f.state.ammo.polearm, 0, "being close through a wall is not recovery");
  G.stepIslesEquipmentV268(f.state, { ...f.input, actor: atPickup });
  assert.equal(f.state.ammo.polearm, 1);
  G.stepIslesEquipmentV268(f.state, { ...f.input, actor: atPickup });
  assert.equal(f.state.ammo.polearm, 1);
  G.stepIslesEquipmentV268(f.state, { ...f.input, actor: atPickup, melee: true });
  assert.equal(f.state.melee.profile.weaponId, "polearm");
});

test("Oni fires a real tether, pulls only the contacted target, and respects cover", () => {
  const f = fixture("whip", "oni-chain-whip-phg");
  f.input.targets = [{ id: "prey", x: 10, y: 0, z: 16 }];
  const all = [shot(f), ...ticks(f, .5)], hits = all.flatMap(r => r.hits);
  assert.equal(hits.length, 1); assert.equal(hits[0].targetId, "prey");
  assert.equal(hits[0].pull, 760 / 40); assert.equal(hits[0].restrain, .7);
  const wall = fixture("whip", "oni-chain-whip-phg"); wall.input.targets = f.input.targets;
  wall.input.clear = (_a, b) => b.z < 13;
  assert.equal([shot(wall), ...ticks(wall, .5)].flatMap(r => r.hits).length, 0);
  assert.equal(shot(fixture("whip", "wolf-chain-whip-avpr")).fired.length, 0);
});

test("Oni and Crossbolt resolve contacts in travel order even when target storage is reversed", () => {
  for(const [weapon,model,limit] of [["whip","oni-chain-whip-phg",1],["spear-gun","feral-crossbolt-gun-phg",3]]){
    const f=fixture(weapon,model);f.input.dt=.05;
    f.input.targets=[.4,.65,.9,1.15].map((z,i)=>({id:"prey-"+i,x:10,y:.35,z:10+z,radius:.05})).reverse();
    const result=shot(f);
    assert.deepEqual(result.hits.map(hit=>hit.targetId),["prey-0","prey-1","prey-2"].slice(0,limit),model);
  }
});

test("refused attacks, death and expired recoveries cannot spend or manufacture ammunition", () => {
  const f=fixture("spear-gun","feral-crossbolt-gun-phg"),before=f.state.ammo["spear-gun"];
  assert.equal(shot(f,{locked:true}).fired.length,0);
  assert.equal(shot(f,{health:0}).fired.length,0);
  assert.equal(f.state.ammo["spear-gun"],before);
  const trident=fixture("polearm","gladiator-trident-phg"); shot(trident);
  ticks(trident,3);
  const p=trident.state.projectiles.find(p=>p.dropped);assert.ok(p);
  const at={...trident.input.actor,x:p.x,z:p.z};
  G.stepIslesEquipmentV268(trident.state,{...trident.input,actor:at,health:0});
  assert.equal(trident.state.ammo.polearm,0,"death cannot pick up a nearby weapon");
  p.remaining=dt/2;
  G.stepIslesEquipmentV268(trident.state,{...trident.input,actor:at});
  assert.equal(trident.state.ammo.polearm,0,"an already expired pickup is gone before recovery");
  assert.equal(trident.state.projectiles.length,0);
});

test("a blocked return drops its original weapon on native terrain and never refunds through a wall", () => {
  const f=fixture("smart-disc","city-smart-disc"); shot(f);
  ticks(f,.2);
  const p=f.state.projectiles[0],reserve=f.state.ammo["smart-disc"];
  G.stepIslesEquipmentV268(f.state,{...f.input,firePressed:true,clear:()=>false,groundHeight:()=>3});
  assert.equal(p.dropped,true);assert.equal(p.returning,false);assert.equal(p.y,3.1);
  assert.equal(f.state.ammo["smart-disc"],reserve);
  const at={...f.input.actor,x:p.x,y:3,z:p.z};
  G.stepIslesEquipmentV268(f.state,{...f.input,actor:at,clear:()=>false});
  assert.equal(f.state.ammo["smart-disc"],reserve);
  G.stepIslesEquipmentV268(f.state,{...f.input,actor:at});
  assert.equal(f.state.ammo["smart-disc"],reserve+1);
  G.stepIslesEquipmentV268(f.state,{...f.input,actor:at});
  assert.equal(f.state.ammo["smart-disc"],reserve+1);
});

for (const [id, capacity] of [["handheld-plasma-caster-phg", 6], ["anubis-eye-of-ra-phg", 3]]) {
  test(`${id} shoots immediately, arcs downward and rearms a finite energy magazine`, () => {
    const f = fixture("energy-rifle", id); f.state.energy = 10000;
    for (let i = 0; i < capacity; i++) assert.equal(shot(f).fired.length, 1);
    assert.equal(f.state.chargeSeconds, 0);
    assert.equal(modelState(f, id).magazineRemaining, 0);
    assert.ok(f.state.energy < 10000);
    assert.ok(f.state.projectiles.at(-1).vy < 0, "Isles gravity points down the world Y axis");
    assert.equal(f.state.overheated, false, "these models do not use the historical global plasma heat");
    const energy = f.state.energy;
    assert.equal(shot(f).fired.length, 0);
    assert.equal(f.state.energy, energy, "starting a reload cannot consume a shot's energy");
    ticks(f, G.resolveWeaponModelGameplay("energy-rifle", id).reloadSeconds + dt);
    assert.equal(modelState(f, id).magazineRemaining, capacity);
    assert.equal(shot(f).fired.length, 1);
  });
}

test("City wrist launcher consumes exactly its eight projectiles with no held charge or global heat", () => {
  const f = fixture("wrist-cannon", "city-wrist-launcher-phg"); f.state.energy = 0;
  for (let i = 0; i < 8; i++) assert.equal(shot(f).fired.length, 1);
  assert.equal(f.state.ammo["wrist-cannon"], 0);
  assert.equal(shot(f).fired.length, 0);
  assert.equal(f.state.overheated, false);
  assert.equal(f.state.energy, 0);
});

test("named melee combos and support techniques use the same frozen profile", () => {
  const id = "exalted-dual-swords-phg", f = fixture("sword", id);
  G.stepIslesEquipmentV268(f.state, { ...f.input, melee: true });
  assert.equal(f.state.melee.profile.modelId, id);
  assert.equal(G.huntMeleeComboLengthV275(f.state.melee.profile), 2);
  const attack = G.resolveWeaponModelAttack("sword", f.state.weapons.sword, 0, id);
  assert.equal(f.state.melee.profile.damage, attack.damage * f.state.armor.meleeDamageMultiplier);
  const other = fixture("sword", id);
  const technique = G.requestIslesHunterTechniqueV268(other.state, {
    actor: { ...other.input.actor, health: 100 }, targets: [], clear: () => true, loadout: other.input.loadout,
    snapshot: { version: 1, ownerCreatedAt: "v283", shipId: null, hound: null, companions: [],
      loadout: other.input.loadout, unlockedWeaponIds: ["sword", "wristblades"] },
  }, "heavy");
  assert.equal(technique.accepted, true);
  assert.equal(other.state.melee.profile.modelId, id);
  assert.equal(other.state.melee.profile.damage, f.state.melee.profile.damage);
});

test("the support Trident technique uses wristblades after its only copy is thrown", () => {
  const f = fixture("polearm", "gladiator-trident-phg"); shot(f);
  const result = G.requestIslesHunterTechniqueV268(f.state, {
    actor: { ...f.input.actor, health: 100 }, targets: [], clear: () => true, loadout: f.input.loadout,
    snapshot: { version: 1, ownerCreatedAt: "v283", shipId: null, hound: null, companions: [],
      loadout: f.input.loadout, unlockedWeaponIds: ["polearm", "wristblades"] },
  }, "heavy");
  assert.equal(result.accepted, true);
  assert.equal(f.state.melee.profile.weaponId, "wristblades");
});

test("Exalted's heavy lunge uses real world collision and never grants dodge immunity", async () => {
  const tuning=JSON.parse(await readFile("app/game/data/islesTuningV1.json","utf8"));
  function run(wall,model){
    const rows=Array.from({length:24},(_,z)=>Array.from({length:24},(_,x)=>wall&&z===11&&x>4&&x<18?"#":".").join(""));
    const map=G.parseIslesMapV1({id:"v283-lunge",name:"Lunge",seed:283,legend:{".":{kind:"sand",height:0},"#":{kind:"wall",height:10}},rows,markers:{}},2);
    const f=fixture("sword",model);let actor=G.createIslesActorV1(map,20,21.1,tuning.cloak),sawLunge=false;
    const request=G.requestIslesHunterTechniqueV268(f.state,{
      actor:{...actor,health:100},targets:[],clear:()=>true,loadout:f.input.loadout,
      snapshot:{version:1,ownerCreatedAt:"v283",shipId:null,hound:null,companions:[],loadout:f.input.loadout,unlockedWeaponIds:["sword","wristblades"]},
    },"heavy");
    assert.equal(request.accepted,true);
    for(let i=0;i<60;i++){
      const step=G.stepIslesEquipmentV268(f.state,{...f.input,actor});
      if(step.lungeSpeed>0){sawLunge=true;assert.equal(G.mitigateIslesHitV268(f.state,100),100);}
      actor=G.stepIslesActorV1(actor,{...G.NO_MOVE_INPUT_V1,dodgeSpeed:step.dodgeSpeed||step.lungeSpeed},map,tuning.movement,tuning.cloak,dt).actor;
    }
    return {actor,sawLunge};
  }
  const free=run(false,"exalted-dual-swords-phg"),blocked=run(true,"exalted-dual-swords-phg"),ordinary=run(false,undefined);
  assert.equal(free.sawLunge,true);assert.ok(free.actor.z>21.6);
  assert.ok(blocked.actor.z<22);assert.ok(blocked.actor.z<free.actor.z);
  assert.equal(ordinary.sawLunge,false);assert.equal(ordinary.actor.z,21.1);
});

test("thermal feedback reads the selected model while legacy plasma retains its original gauge",()=>{
  const f=fixture("plasma-caster","jungle-plasma-caster"),legacy=fixture("plasma-caster");
  G.stepIslesEquipmentV268(f.state,{...f.input,firePressed:true,fireHeld:true});
  G.stepIslesEquipmentV268(f.state,f.input);
  assert.ok(G.islesWeaponHeatV283(f.state,"plasma-caster").heat>0);
  assert.equal(f.state.heat,0,"named shots do not run a second global heat meter");
  legacy.state.heat=77;legacy.state.overheated=true;
  assert.deepEqual(G.islesWeaponHeatV283(legacy.state,"plasma-caster"),{heat:77,overheated:true});
  assert.deepEqual(G.islesWeaponHeatV283(fixture("energy-rifle","handheld-plasma-caster-phg").state,"energy-rifle"),{heat:0,overheated:false});
});
