import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesBiomaskV1';
  export * from './app/game/isles/islesSaveV1';
  export * from './app/game/isles/islesVisionV268';
  export * from './app/game/systems/biomaskLifecycleV1';
  export {hunterBiomaskIdentityV2} from './app/game/systems/biomaskIdentityV2';
  export {defaultSave} from './app/game/save';
  export {USER_HUNTER_VARIANTS,userHunterVariantParts,selectUserHunterPart} from './app/game/userHunterVariants';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const r = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
function fixture(maskId = "jungle", saved) {
  const save = r.defaultSave("2026-12-10T12:00:00Z"), appearance = { ...save.appearance, presetId: maskId === "feral" ? "feral" : "custom", biomaskId: maskId, bodyMorphId: maskId === "feral" ? "feral" : "classic" };
  const session = r.createIslesBiomaskV1(appearance, "free:verdant", saved);
  const input = { actor: { x: 10, y: 0, z: 10, grounded: true, climbing: false, health: 100, facing: 0 }, groundAt: () => 0, clear: () => true };
  return { save, appearance, session, input,
    command(type) { return r.commandIslesBiomaskV1(session, { type }, input); },
    advance(delta) { return r.stepIslesBiomaskV1(session, delta, input); },
    vision(mode) { return r.islesBiomaskVisionV1(session, mode, appearance); },
  };
}
const mask = f => f.session.item.mask;

test("Isles uses the real disconnect, detach and boot boundaries without overwriting the selected vision", () => {
  const f = fixture();
  assert.equal(f.command("remove").accepted, true);
  assert.equal(f.vision("electro"), "electro");
  const first = f.advance(.5);
  assert.equal(r.biomaskOnlineV1(mask(f)), false); assert.equal(r.biomaskWornV1(mask(f)), true);
  assert.equal(f.vision("electro"), "native-red");
  assert.deepEqual(first.sounds, ["mask-unlatch", "mask-air-release"]);
  assert.deepEqual(f.advance(.1).sounds, [], "a crossed sound marker is not replayed");
  f.advance(2); assert.equal(mask(f).location, "stowed");
  f.command("equip"); f.advance(1.2);
  assert.equal(r.biomaskWornV1(mask(f)), true); assert.equal(f.vision("electro"), "native-red");
  const boot = f.advance(.3);
  assert.ok(boot.sounds.includes("mask-boot")); assert.equal(f.vision("electro"), "electro");
});

test("Feral uses the open profile and has no fabricated air release or 1987 spectrum", () => {
  const f = fixture("feral"); f.command("remove");
  const event = f.advance(.3);
  assert.equal(r.biomaskOnlineV1(mask(f)), false); assert.equal(r.biomaskWornV1(mask(f)), true);
  assert.equal(f.vision("predtech"), "normal");
  assert.ok(!event.sounds.includes("mask-air-release"));
  f.advance(.35); assert.equal(mask(f).location, "stowed");
});

test("paused time and draws cannot advance an Isles mask gesture", () => {
  const f = fixture(); f.command("remove"); f.advance(.2);
  const before = structuredClone(mask(f)); f.input.paused = true;
  assert.deepEqual(f.advance(40).events, []); assert.deepEqual(mask(f), before);
  assert.equal(f.command("drop").reason, "paused");
  r.islesBiomaskCanvasStateV1(f.session, f.input.actor, 1);
  assert.deepEqual(mask(f), before);
  f.input.paused = false; f.advance(.3); assert.equal(r.biomaskOnlineV1(mask(f)), false);
});

test("the dropped mask keeps one metre-based terrain point and is recovered without an inventory grant", () => {
  const f = fixture(), inventory = JSON.stringify(f.save.inventory);
  f.command("drop"); f.advance(2);
  const point = r.islesGroundBiomaskV1(f.session);
  assert.deepEqual(point, { x: 10, y: 0, z: 10.3 });
  f.input.actor.facing = Math.PI; f.advance(.2);
  assert.deepEqual(r.islesGroundBiomaskV1(f.session), point, "turning never mirrors a ground item");
  assert.equal(f.command("equip").reason, "not-carried");
  assert.equal(f.command("recover").accepted, true); f.advance(1);
  assert.equal(mask(f).location, "stowed"); assert.equal(r.islesGroundBiomaskV1(f.session), null);
  assert.equal(f.command("recover").accepted, false);
  assert.equal(f.session.ledger.items.length, 1); assert.equal(JSON.stringify(f.save.inventory), inventory);
});

test("recovery checks distance, elevation and actual scene occlusion again at the pickup marker", () => {
  const f = fixture(); f.command("drop"); f.advance(2);
  f.input.actor.x += 3; assert.equal(f.command("recover").reason, "too-far");
  f.input.actor.x -= 3; f.input.actor.y = 2; assert.equal(f.command("recover").reason, "obstructed");
  f.input.actor.y = 0; f.input.clear = () => false; assert.equal(f.command("recover").reason, "obstructed");
  f.input.clear = () => true; assert.equal(f.command("recover").accepted, true);
  f.advance(.2); f.input.clear = () => false;
  assert.equal(f.advance(.4).reason, "obstructed");
  assert.equal(mask(f).location, "ground"); assert.equal(mask(f).operation, null);
});

test("interruptions settle the reached ownership instead of reconnecting or duplicating a mask", () => {
  const f = fixture(); f.command("remove"); f.advance(.6); f.input.interrupt = true; f.advance(.01);
  assert.equal(mask(f).location, "stowed"); assert.equal(r.biomaskOnlineV1(mask(f)), false);
  f.input.interrupt = false; f.command("equip"); f.advance(1);
  f.input.interrupt = true; f.advance(.01);
  assert.equal(mask(f).location, "stowed"); assert.equal(mask(f).operation, null);
  assert.equal(f.session.ledger.items.length, 1);
});

test("explicit head impacts break the physically worn object; unlocalised body damage does not", () => {
  const f = fixture();
  for(const amount of [Infinity,NaN,-1])assert.equal(r.damageIslesBiomaskV1(f.session,{amount,hit:"head"},f.input).reason,"invalid-damage");
  assert.equal(mask(f).condition,100);
  assert.equal(r.damageIslesBiomaskV1(f.session, { amount: 20, hit: "body" }, f.input).reason, "not-head-hit");
  assert.equal(mask(f).condition, 100);
  f.command("remove"); f.advance(.6);
  r.damageIslesBiomaskV1(f.session, { amount: 8, hit: "head" }, f.input);
  assert.equal(mask(f).condition, 80, "a disconnected shell still on the face takes the real head impact");
  r.damageIslesBiomaskV1(f.session, { amount: 24, hit: "head" }, f.input);
  const critical = r.damageIslesBiomaskV1(f.session, { amount: 8, hit: "head" }, f.input);
  assert.ok(critical.sounds.includes("mask-failure")); assert.equal(mask(f).condition, 0);
  f.advance(2); assert.equal(mask(f).location, "ground");
  f.command("recover"); f.advance(1);
  assert.equal(f.command("equip").reason, "broken"); assert.equal(mask(f).condition, 0);
});

test("an interrupted forced removal resolves its new terrain elevation instead of retaining an old height",()=>{
  const f=fixture();
  r.damageIslesBiomaskV1(f.session,{amount:24,hit:"head"},f.input);
  r.damageIslesBiomaskV1(f.session,{amount:24,hit:"head"},f.input);
  f.input.actor.x=14;f.input.actor.y=2;f.input.groundAt=x=>x>12?2:0;f.input.interrupt=true;
  f.advance(.01);
  assert.deepEqual(r.islesGroundBiomaskV1(f.session),{x:14,y:2,z:10.3});
});

test("the real Isles profile round trip preserves damage and the terrain of a lost mask", () => {
  const f = fixture(); r.damageIslesBiomaskV1(f.session, { amount: 8, hit: "head" }, f.input);
  f.command("drop"); f.advance(2);
  const profile = r.defaultIslesProfileV1(); profile.biomasksV1 = r.exportIslesBiomasksV1(f.session, f.input);
  const data = new Map(), storage = { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
  assert.equal(r.saveIslesProfileV1(storage, profile), true);
  const loaded = r.loadIslesProfileV1(storage).profile;
  const reopened = fixture("jungle", loaded.biomasksV1);
  assert.equal(mask(reopened).condition, 80); assert.equal(mask(reopened).location, "ground");
  assert.deepEqual(r.islesGroundBiomaskV1(reopened.session), r.islesGroundBiomaskV1(f.session));
  const elsewhere = r.createIslesBiomaskV1(f.appearance, "world:archipelago", loaded.biomasksV1);
  assert.equal(r.islesGroundBiomaskV1(elsewhere), null);
  assert.equal(r.commandIslesBiomaskV1(elsewhere, { type: "toggle" }, f.input).reason, "other-world");
  assert.equal(elsewhere.ledger.items.length, 1, "changing terrain never grants a replacement");
});

test("saving mid-gesture settles only the copy and cannot replay a remote pickup after respawn", () => {
  const f = fixture(); f.command("drop"); f.advance(2); f.command("recover"); f.advance(.2);
  const live = structuredClone(mask(f)), saved = r.exportIslesBiomasksV1(f.session, f.input);
  assert.deepEqual(mask(f), live); assert.equal(saved.items[0].mask.operation, null);
  const reopened = fixture("jungle", saved); reopened.input.actor.x += 20;
  reopened.advance(5); assert.equal(mask(reopened).location, "ground");
  assert.equal(reopened.command("recover").reason, "too-far");
});

test("changing the selected design retains the condition of each existing Isles identity", () => {
  const f = fixture(); r.damageIslesBiomaskV1(f.session, { amount: 8, hit: "head" }, f.input);
  const stored = r.exportIslesBiomasksV1(f.session, f.input);
  const feral = fixture("feral", stored), returned = fixture("jungle", feral.session.ledger);
  assert.equal(mask(returned).condition, 80); assert.equal(returned.session.ledger.items.length, 2);
});

const damagedEntry = { mask: { ...r.createBiomaskLifecycleV1("jungle"), condition: 37 }, world: null, elevation: null };
for (const [label, raw] of [
  ["future version", { version: 2, items: [damagedEntry], future: { owner: "kept" } }],
  ["malformed top-level structure", { version: 1, items: {} }],
  ["explicit null", null],
  ["duplicate identities", { version: 1, items: [damagedEntry, { ...damagedEntry, mask: { ...damagedEntry.mask, condition: 80 } }] }],
  ["malformed known item", { version: 1, items: [{ ...damagedEntry, mask: { ...damagedEntry.mask, condition: "unreadable" } }] }],
]) test(`an Isles ${label} stays opaque and unavailable without repairing or damaging saved items`, () => {
  const before = structuredClone(raw), f = fixture("jungle", raw);
  assert.equal(r.normalizeIslesBiomasksV1(raw), null);
  assert.equal(f.session.ledger, null); assert.equal(f.session.item, null);
  assert.ok(f.session.unavailable); assert.match(f.session.message, /conservées/);
  for (const command of ["toggle", "remove", "equip", "drop", "recover"])
    assert.equal(f.command(command).reason, "ledger-unavailable");
  assert.equal(r.damageIslesBiomaskV1(f.session, { amount: 24, hit: "head" }, f.input).reason, "ledger-unavailable");
  assert.equal(f.advance(100).changed, false); assert.equal(r.islesGroundBiomaskV1(f.session), null);
  assert.deepEqual(r.exportIslesBiomasksV1(f.session, f.input), before);
  const profile = r.migrateIslesProfileV1({ ...r.defaultIslesProfileV1(), honor: 120, biomasksV1: raw });
  profile.honor += 30;
  const data = new Map(), storage = { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
  assert.equal(r.saveIslesProfileV1(storage, profile), true, "other Isles progress can still be saved");
  const loaded = r.loadIslesProfileV1(storage);
  assert.equal(loaded.profile.honor, 150); assert.match(loaded.warning, /conservées/);
  assert.deepEqual(loaded.profile.biomasksV1, before, "opaque sub-document round-trips intact");
  assert.equal(fixture("jungle", loaded.profile.biomasksV1).session.item, null);
  assert.deepEqual(raw, before, "no path mutates the corrupt source into a guessed condition");
});

test("only an absent legacy Isles ledger creates the initially equipped physical item", () => {
  const profile = r.migrateIslesProfileV1({ ...r.defaultIslesProfileV1(), honor: 50 });
  assert.equal(Object.hasOwn(profile, "biomasksV1"), false);
  const f = fixture("jungle", profile.biomasksV1);
  assert.equal(mask(f).condition, 100); assert.equal(f.session.unavailable, null);
});

test("modular masks keep their actual part identity and an explicitly absent part stays absent", () => {
  const f = fixture();
  const variant = r.USER_HUNTER_VARIANTS.find(v => r.userHunterVariantParts({userVariant:{variantId:v.id,partOverrides:{}}}).some(p=>p.slot==="mask"));
  const appearance = {...f.appearance,biomaskId:null,userVariant:{variantId:variant.id,partOverrides:{}}};
  const present = r.createIslesBiomaskV1(appearance,"view:test");
  assert.equal(present.item.mask.maskId,r.userHunterVariantParts(appearance).find(p=>p.slot==="mask").id);
  const absent = r.selectUserHunterPart({...appearance,biomaskId:"jungle"},"mask",null);
  assert.equal(r.createIslesBiomaskV1(absent,"view:test",present.ledger).item,null);
  for (const candidate of r.USER_HUNTER_VARIANTS) {
    const mixed = { ...f.appearance, userVariant: { variantId: candidate.id, partOverrides: {} } };
    assert.equal(r.islesBiomaskIdV1(mixed),r.hunterBiomaskIdentityV2(mixed),"all modular defaults use the shared identity contract");
  }
});

test("ground presentation maps the same asset into its own billboard without mutating terrain coordinates", () => {
  const f = fixture(); f.command("drop"); f.advance(2);
  const original = structuredClone(mask(f));
  const local = r.islesBiomaskCanvasStateV1(f.session,f.input.actor,Math.PI/2);
  const object = r.islesBiomaskCanvasStateV1(f.session,f.input.actor,Math.PI/2,true);
  assert.ok(Math.abs(local.ground.x-144)<1e-8); assert.equal(local.ground.y,436);
  assert.deepEqual(object.ground,{x:192,y:436}); assert.deepEqual(mask(f),original);
});

test("native WebGL palettes are heat-based and keep the original electronic palette contract", () => {
  assert.equal(r.ISLES_VISION_INDEX_V268["native-red"],4);
  assert.equal(r.islesVisionPaletteV268({material:"human"}).length,6);
  const hot = r.islesVisionPaletteV268({material:"human",heat:.9},true)[6];
  const cold = r.islesVisionPaletteV268({material:"water",heat:.02},true)[6];
  const muddy = r.islesVisionPaletteV268({material:"human",heat:.9,mud:1},true)[6];
  assert.ok(hot[0]>cold[0]&&hot[1]>cold[1]); assert.ok(hot[0]>hot[1]&&hot[1]>hot[2]);
  assert.ok(muddy[0]<hot[0]); assert.equal(r.islesTerrainVisionColorsV268("lava",true).length,4);
});
