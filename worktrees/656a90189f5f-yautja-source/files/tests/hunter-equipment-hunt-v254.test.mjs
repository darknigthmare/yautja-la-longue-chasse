import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
// Bundle the actual production module and its imports. No pose, equipment,
// readiness, parry or anatomy helper is replaced with a test implementation.
const bundle = await build({ stdin: { resolveDir: root + "app/game", loader: "tsx", contents:
  source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export { makeGameState, solvePlayerRigFrame, drawHunterLayered, drawUserHunterInHunt,
    huntEquipmentUseV254, hunterEquipmentAssetFailuresV254, producedArsenalRuntimeVisuals,
    queueProducedArsenalRuntime, queueUserHunterVariantRuntime, hunterAppearanceForLoadedVariant, playerMeleeParry };
  export * from './hunterEquipmentV254';
  export * from './hunterFeralShieldV254';
  export * from './hunterLasershotClawV254';
  export * from './hunterLasershotClawContactV254';
  export * from './hunterWristComputerV254';
  export * from './hunterRig';
  export * from './systems/huntMeleeCombat';
  export * from './systems/canopyTraversalV112';
  export { USER_HUNTER_VARIANTS, selectUserHunterVariant, userHunterVariantParts, retargetUserHunterRigFrame } from './userHunterVariants';
  export { defaultSave } from './save';
  export { MISSION_BY_ID } from './data';
  export { HUNTER_BODY_PART_IDS } from './hunterVisuals';
` }, bundle: true, write: false, format: "cjs", platform: "node", target: "es2022", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });

const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const product = (a, b) => ({ a: a.a*b.a+a.c*b.b, b: a.b*b.a+a.d*b.b, c: a.a*b.c+a.c*b.d,
  d: a.b*b.c+a.d*b.d, e: a.a*b.e+a.c*b.f+a.e, f: a.b*b.e+a.d*b.f+a.f });
// This Canvas recorder checks actual source selection, draw order, matrices and
// owner alpha. Pixel quality is covered by the separate real-browser recipes.
class RecordingCanvas {
  constructor(width = 256, height = 384) { this.width = width; this.height = height; this.context = recorder(this); }
  getContext() { return this.context; }
}
function recorder(canvas = null) {
  let matrix = identity(); const stack = [], draws = [];
  return {
    canvas, draws, globalAlpha: 1, filter: "none", globalCompositeOperation: "source-over",
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha, filter: this.filter }); },
    restore() { const old = stack.pop(); assert.ok(old); matrix = old.matrix; this.globalAlpha = old.alpha; this.filter = old.filter; },
    transform(a,b,c,d,e,f) { matrix = product(matrix, {a,b,c,d,e,f}); },
    setTransform(a,b,c,d,e,f) { matrix = {a,b,c,d,e,f}; },
    getTransform() { return { ...matrix }; },
    translate(x,y) { this.transform(1,0,0,1,x,y); }, scale(x,y) { this.transform(x,0,0,y,0,0); },
    rotate(a) { this.transform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0); },
    drawImage(image, ...args) { draws.push({ image, args, matrix: { ...matrix }, alpha: this.globalAlpha }); },
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, rect() {}, clip() {}, clearRect() {},
    arc() {}, ellipse() {}, fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, setLineDash() {},
    quadraticCurveTo() {}, bezierCurveTo() {}, fillText() {}, strokeText() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    createPattern() { return null; }, measureText() { return { width: 10 }; },
  };
}
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require, OffscreenCanvas: RecordingCanvas });
const m = loaded.exports, original = m.defaultSave("2026-12-09T00:00:00.000Z");
const plain = value => JSON.parse(JSON.stringify(value));
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const fakeImage = (id, width=1024, height=1536, src=`/fixture/${id}.png`) => ({ id, src, naturalWidth: width, naturalHeight: height });
function selectAll(appearance) {
  return [m.WRIST_COMPUTER_PROFILES_V254[0].referenceId, m.FERAL_SHIELD_V254.referenceIds.deployed,
    m.LASERSHOT_CLAW_V254.referenceId].reduce((a,id) => m.selectHunterEquipmentV254(a,id), appearance);
}
function fixture(body="native", facing=1, withAll=true) {
  let appearance = { ...original.appearance, bodyMorphId: "classic", userVariant: undefined,
    trophyAdornmentId: "none", biomaskId: null, chromaticsV113: undefined, piecesV146: {}, skinPatternIdV146: null };
  if (body !== "native") appearance = m.selectUserHunterVariant(appearance, body);
  appearance = withAll ? selectAll(appearance) : m.selectLasershotClawV254(appearance, m.LASERSHOT_CLAW_V254.referenceId);
  const loadout = { ...original.loadout, armorId: "scout", weaponIds: ["wristblades", "combistick"], gearIds: [] };
  const state = m.makeGameState(m.MISSION_BY_ID["jungle-vey"], loadout, original.inventory,
    "hunter", appearance, false, false, 0, original.exploration);
  Object.assign(state.player, { x: 300, y: 180, width: 72, height: 116, grounded: true,
    climbing: false, velocityX: 0, velocityY: 0, facing, aiming: true, aimAngle: facing === 1 ? .3 : Math.PI-.3,
    activeWeaponSlot: 0, maskOn: false, weaponCooldown: 0, gauntletOpen: 0, bladeExtension: 1 });
  state.elapsed = .37;
  const bank = { hunterProducedArsenal: {}, hunterUserVariants: {},
    hunterBodyParts: Object.fromEntries(m.HUNTER_BODY_PART_IDS.map(id => [id, fakeImage("native-"+id)])), hunterNetParts: {},
    hunterBodyFull: fakeImage("full-body"), hunterCoveredHead: null, hunterDreads: null, hunterMask: null,
    hunterArmor: { bracer: fakeImage("old-bracer") },
    hunterGauntlet: { base: fakeImage("old-gauntlet-base"), lid: fakeImage("old-gauntlet-lid") },
    hunterWristblades: { blades: fakeImage("native-blades"), housing: fakeImage("old-blade-housing") },
    hunterPlasma: {}, hunterWeapons: {}, hunterGear: {}, hunterTrophies: {},
  };
  m.queueProducedArsenalRuntime(appearance, loadout, bank, (path, assign) => {
    const asset = m.producedArsenalRuntimeVisuals(appearance, loadout).find(item => item.src === path);
    assign(fakeImage(asset.id, asset.width, asset.height, path));
  });
  m.queueUserHunterVariantRuntime(appearance, bank, (path, assign) => {
    const part = m.userHunterVariantParts(appearance).find(item => item.src === path);
    assign(fakeImage(part.id, 1024, 1536, path));
  });
  delete bank.hunterBodyParts["hand-back"];
  return { appearance, loadout, state, bank };
}
const imageIds = context => context.draws.flatMap(draw => draw.image instanceof RecordingCanvas
  ? imageIds(draw.image.context) : [draw.image.id]);

test("Hunt preloads both usable states and excludes every hidden modular hand, glove and wrist housing", () => {
  const f = fixture("observations-hornhead");
  const requests = []; m.queueUserHunterVariantRuntime(f.appearance, f.bank, src => requests.push(src));
  const hidden = m.userHunterVariantParts(f.appearance).filter(part => m.hunterEquipmentReplacesSlotV254(f.appearance, part.slot));
  assert.ok(hidden.length >= 3);
  for (const part of hidden) { assert.ok(!requests.includes(part.src)); assert.ok(!f.bank.hunterUserVariants[part.id]); }
  assert.strictEqual(m.hunterAppearanceForLoadedVariant(f.appearance, f.bank), f.appearance);
  assert.deepEqual(plain(m.hunterEquipmentAssetFailuresV254(f.appearance, f.bank)), []);
  const assets = m.hunterEquipmentAssetsV254(f.appearance);
  assert.equal(assets.length, 5); assert.equal(new Set(assets.map(a=>a.id)).size, 5);
  for (const asset of assets) assert.ok(f.bank.hunterProducedArsenal[asset.id]);
});

test("missing V254 images and visible native anatomy fail explicitly while a replaced organic hand is never required", () => {
  for (const body of ["native", "observations-hornhead"]) {
    const f = fixture(body), asset = m.hunterEquipmentAssetsV254(f.appearance)[0];
    assert.deepEqual(plain(m.hunterEquipmentAssetFailuresV254(f.appearance, f.bank)), []);
    f.bank.hunterProducedArsenal[asset.id] = fakeImage(asset.id, 1, 1);
    assert.deepEqual(plain(m.hunterEquipmentAssetFailuresV254(f.appearance, f.bank)), [asset.id]);
    f.bank.hunterProducedArsenal[asset.id] = fakeImage(asset.id, asset.width, asset.height);
    if (body === "native") {
      delete f.bank.hunterBodyParts.torso;
      assert.deepEqual(plain(m.hunterEquipmentAssetFailuresV254(f.appearance, f.bank)), ["native-anatomy:torso"]);
      const context = recorder(); m.drawHunterLayered(context, f.state, f.loadout, f.appearance, f.bank, .4);
      assert.deepEqual(imageIds(context), [], "full-body fallback must not add its baked-in hand underneath the claw");
    }
  }
});

test("actual parry command spends its existing stamina and owns guard pose instead of either aim chain", () => {
  for (const body of ["native", "observations-hornhead", "series02-rhino-rider"]) for (const facing of [-1,1]) {
    const f = fixture(body, facing), before = f.state.player.stamina;
    assert.equal(m.hunterEquipmentShieldStateV254(f.appearance, m.huntEquipmentUseV254(f.state)), "folded");
    m.playerMeleeParry(f.state);
    assert.equal(f.state.player.stamina, before-8);
    assert.equal(m.hunterEquipmentShieldStateV254(f.appearance, m.huntEquipmentUseV254(f.state)), "deployed");
    const unAimed = m.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
    const aimed = m.solvePlayerRigFrame(f.state, f.state.player, -.7, .45, f.appearance);
    for (const bone of ["armBackUpper","armBackLower","handBack","armFrontUpper","armFrontLower"])
      assert.deepEqual(plain(aimed.bones[bone]), plain(unAimed.bones[bone]), `${body}/${facing}/${bone}`);
    f.state.player.melee = m.consumeHuntMeleeParry(f.state.player.melee, "confirmed-attacker");
    assert.equal(m.hunterEquipmentShieldStateV254(f.appearance, m.huntEquipmentUseV254(f.state)), "folded");
    const after = f.state.player.stamina; m.playerMeleeParry(f.state);
    assert.equal(f.state.player.stamina, after, "the existing cooldown refuses a second stamina debit");
  }
});

test("actual Hunt fitting preserves measured weapon, climbing and extraction contacts after retargeting", t => {
  let cases=0, maximumError=0;
  for (const body of ["native","series02-rhino-rider","series02-biomech-rider"]) for (const facing of [-1,1])
    for (const action of ["weapon","climb","extract"]) {
      const f=fixture(body,facing,false), p=f.state.player;
      p.climbing=action==="climb"; f.state.trophyExtracting=action==="extract"; f.state.trophyExtraction=.4;
      const handAim=action==="weapon" ? p.aimAngle : undefined;
      const plainAppearance=m.clearLasershotClawV254(f.appearance);
      const previous=m.solvePlayerRigFrame(f.state,p,handAim,undefined,plainAppearance);
      const target=m.lasershotPriorHandContactV254(plainAppearance,previous); assert.ok(target);
      const actual=m.solvePlayerRigFrame(f.state,p,handAim,undefined,f.appearance);
      const layer=m.lasershotClawV254(f.appearance,actual,{leftHandOccupied:true});
      const error=distance(layer.contact,target.world); maximumError=Math.max(maximumError,error);
      assert.ok(error<1e-8, `${body}/${facing}/${action}: ${error}`);
      for (const bone of ["armBackLower","handBack"])
        assert.equal(Math.hypot(actual.localMatrices[bone].e,actual.localMatrices[bone].f),Math.hypot(previous.localMatrices[bone].e,previous.localMatrices[bone].f));
      assert.strictEqual(m.retargetUserHunterRigFrame(f.appearance,actual),actual,"drawing cannot retarget the fitted arm again");
      cases++;
    }
  t.diagnostic(`${cases} actual Hunt contact cases, maximum error ${maximumError} px`);
});

test("actual suspended branch owns the grip even when the previous modular hand has no measured contact", t => {
  let cases=0, maximumError=0;
  for (const variant of m.USER_HUNTER_VARIANTS) for (const facing of [-1,1]) {
    const f=fixture(variant.id,facing,false),p=f.state.player;
    const support={id:"v254-fixture-vine",kind:"vine",routeId:"main",x:p.x+p.width/2-5,y:p.y-200,width:10,height:400,
      climbSpeedMultiplier:1,staminaPerSecond:1,dismounts:[]};
    p.climbing=true; p.canopySwing=m.attachCanopySwingV112(p,support,[]); assert.ok(p.canopySwing);
    f.state.world.climbables=[support]; f.state.world.platforms=[];
    const target=m.canopySwingPointV112(p.canopySwing,support);
    const frame=m.solvePlayerRigFrame(f.state,p,undefined,undefined,f.appearance);
    const layer=m.lasershotClawV254(f.appearance,frame,{leftHandOccupied:true});
    const error=distance(layer.contact,target); maximumError=Math.max(maximumError,error);
    assert.ok(error<1e-8, `${variant.id}/${facing}: ${error}`); cases++;
  }
  t.diagnostic(`${cases} actual suspended-branch contacts, maximum error ${maximumError} px`);
});

test("scan and extraction keep the actual wrist opening; climbing closes it and folds the shield", () => {
  const f=fixture(); f.state.player.gauntletOpen=.73;
  for (const extract of [false,true]) {
    f.state.trophyExtracting=extract; f.state.trophyExtraction=.4;
    const frame=m.solvePlayerRigFrame(f.state,f.state.player,undefined,undefined,f.appearance);
    const wrist=m.hunterEquipmentLayersV254(f.appearance,frame,m.huntEquipmentUseV254(f.state)).find(item=>item.kind==="wrist-computer");
    assert.equal(wrist.assembly.openProgress,.73);
  }
  f.state.trophyExtracting=false; f.state.player.climbing=true;
  f.state.player.melee=m.requestHuntMeleeParry(m.createHuntMeleeState()).state;
  const frame=m.solvePlayerRigFrame(f.state,f.state.player,undefined,undefined,f.appearance);
  const layers=m.hunterEquipmentLayersV254(f.appearance,frame,m.huntEquipmentUseV254(f.state));
  assert.equal(layers.find(item=>item.kind==="wrist-computer").assembly.openProgress,0);
  assert.equal(layers.find(item=>item.kind==="shield").layer.state,"folded");
});

test("actual native and modular Canvas draw one replacement, no old casing, and only the real shield state", t => {
  let cases=0;
  for (const body of ["native","observations-hornhead","series02-rhino-rider"]) for (const facing of [-1,1])
    for (const guarding of [false,true]) {
      const f=fixture(body,facing); if(guarding)m.playerMeleeParry(f.state);
      const context=recorder(); m.drawHunterLayered(context,f.state,f.loadout,f.appearance,f.bank,.27);
      const ids=imageIds(context), shieldSources=m.feralShieldSourcesV254(), clawSources=m.lasershotClawSourcesV254();
      assert.equal(ids.filter(id=>id===clawSources.open.id||id===clawSources.grip.id).length,1);
      assert.equal(ids.filter(id=>id===shieldSources.folded.id||id===shieldSources.deployed.id).length,1);
      assert.ok(ids.includes(guarding?shieldSources.deployed.id:shieldSources.folded.id));
      for(const absent of ["native-hand-back","full-body","old-gauntlet-base","old-gauntlet-lid","old-bracer","old-blade-housing"])
        assert.ok(!ids.includes(absent),`${body}/${facing}: hidden ${absent}`);
      for(const part of m.userHunterVariantParts(f.appearance).filter(part=>m.hunterEquipmentReplacesSlotV254(f.appearance,part.slot)))
        assert.ok(!ids.includes(part.id),`hidden modular ${part.id}`);
      assert.equal(ids.includes("native-blades"),!guarding);
      assert.ok(ids.includes(m.WRIST_COMPUTER_PROFILES_V254[0].asset.id),"actual wrist atlas enters its composite draw");
      for(const draw of context.draws)assert.equal(draw.alpha,.27);
      assert.equal(context.globalAlpha,1); cases++;
    }
  t.diagnostic(`${cases} actual production Canvas draw cases`);
});

test("Hunt composites the complete avatar before cloak alpha and preserves camera/device transforms", () => {
  const canvas=new RecordingCanvas(1200,700),context=canvas.getContext("2d"),f=fixture("observations-hornhead");
  context.setTransform(1.7,0,0,1.7,-280,-110);
  const transform=context.getTransform();
  m.drawHunterLayered(context,f.state,f.loadout,f.appearance,f.bank,.27);
  assert.equal(context.draws.length,1,"one translucent image replaces per-piece transparency");
  const first=context.draws[0];
  assert.ok(first.image instanceof RecordingCanvas); assert.equal(first.alpha,.27);
  assert.deepEqual(first.matrix,identity()); assert.deepEqual(context.getTransform(),transform); assert.equal(context.globalAlpha,1);
  assert.ok(first.image.context.draws.length>10);
  for(const draw of first.image.context.draws)assert.equal(draw.alpha,1,"overlapping anatomy and plates compose opaquely before cloak");
  const originalSurface=first.image;
  m.drawHunterLayered(context,f.state,f.loadout,f.appearance,f.bank,.2);
  assert.strictEqual(context.draws[1].image,originalSurface,"one viewport surface is reused on subsequent frames");
  assert.equal(originalSurface.width,1200); assert.equal(originalSurface.height,700);
});
