import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as rig from "../app/game/hunterRig.ts";
import * as accessories from "../app/game/hunterNativeAccessories.ts";
import { HUNTER_EQUIPMENT_V3, HUNTER_GAUNTLET_HINGE, HUNTER_WRISTBLADE_REGISTRATION,
  hunterWristbladeRegistrationMatrix } from "./helpers/gauntlet-visual-runtime-v141.mjs";
import { gauntletFrontArmMatrixV145, gauntletRigSpriteV139 } from "./helpers/gauntlet-visual-runtime-v141.mjs";
import { loadGauntletRigPartV141 } from "./helpers/gauntlet-visual-runtime-v141.mjs";
import { registeredHunterVisionPartV269, withHunterVisionPartV269 } from "./helpers/gauntlet-visual-runtime-v141.mjs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const master = JSON.parse(readFileSync("production/native-outfits-20261206/manifest.json", "utf8"));
const data = JSON.parse(readFileSync("app/game/hunterNativeAccessoryData.json", "utf8"));
const morphs = Object.keys(data);
const bind = rig.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-8, `${label}: ${actual} != ${expected}`);
const pointClose = (actual, expected, label) => { close(actual.x, expected.x, label + ".x"); close(actual.y, expected.y, label + ".y"); };

test("78 runtime accessories are the unchanged cuts of the six equipped masters", () => {
  let count = 0;
  for (const morph of morphs) {
    assert.equal(Object.keys(data[morph]).length, 13);
    for (const cut of master.morphs[morph].accessories) {
      const asset = accessories.hunterNativeAccessoryAsset(morph, cut.key);
      assert.deepEqual(readFileSync("public" + asset.src), readFileSync(cut.cutout.path));
      assert.equal(hash(readFileSync("public" + asset.src)), cut.cutout.sha256);
      assert.deepEqual(asset.placement, cut.placement);
      assert.deepEqual(asset.sourceRegistration, cut.matrix);
      assert.equal(asset.source, cut.src); assert.equal(asset.bone, cut.bone);
      assert.equal(accessories.hunterNativeAccessoryForSource(morph, asset.source), asset);
      assert.equal(accessories.hunterNativeAccessoryForCutSource("http://localhost:3000" + asset.src), asset);
      assert.equal(accessories.hunterNativeAccessoryForCutSource(asset.source), null);
      count++;
    }
  }
  assert.equal(count, 78);
});

test("source selection preserves other gauntlet identities, custom SVGs and the full fallback order", async () => {
  const morph = "super", selected = gauntletRigSpriteV139("wolf", "base");
  const custom = gauntletRigSpriteV139("wolf", "base", { primary: "#123456", secondary: null, accent: null, light: null });
  assert.equal(accessories.hunterNativeAccessoryForSource(morph, selected), null);
  assert.equal(accessories.hunterNativeAccessoryForSource(morph, custom), null);
  const factory = accessories.hunterNativeAccessoryAsset(morph, "gauntlet-factory-base");
  assert.equal(accessories.hunterNativeAccessoryForSource(morph, factory.source + "?color=red"), null);
  assert.equal(accessories.hunterNativeAccessoryForSource(morph, factory.source + "#custom"), null);
  const loaded = [];
  const fallback = accessories.hunterNativeAccessoryAsset(morph, "gauntlet-native-base");
  const image = { src: fallback.src };
  const livery = { primary: "#123456", secondary: null, accent: null, light: null };
  const result = await loadGauntletRigPartV141("wolf", "base", source => accessories.loadHunterNativeAccessory(morph, source,
    async path => { loaded.push(path); return path === fallback.src ? image : null; }), HUNTER_EQUIPMENT_V3.gauntlet.base, livery);
  assert.equal(result, image);
  assert.deepEqual(loaded, [custom, selected, fallback.src]);
  const calls = [];
  assert.equal(await accessories.loadHunterNativeAccessory(morph, factory.source, async path => {
    calls.push(path); if (path === factory.src) throw Error("missing optional cut"); return path;
  }), factory.source);
  assert.deepEqual(calls, [factory.src, factory.source]);
});

const source = readFileSync("app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer"];
const code = ts.transpileModule(names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name);
  assert.ok(node, name); return node.getText(ast);
}).join("\n"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const canvasRuntime = runInNewContext(`${code}\n({drawRegisteredLayer})`, {
  ...rig, ...accessories, HUNTER_BIND_FRAME: bind,
  registeredHunterVisionPartV269, withHunterVisionPartV269,
  pieceZoneColorsV148: () => null, casterZoneColorsV188: () => null,
});
function recorder() {
  let matrix = identity(); const stack = [], draws = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; },
    transform(a, b, c, d, e, f) { matrix = rig.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(a) { this.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(image, x, y, width, height) {
      draws.push({ alpha: this.globalAlpha, matrix: rig.multiplyAffine(matrix,
        { a: width / image.naturalWidth, b: 0, c: 0, d: height / image.naturalHeight, e: x, f: y }) });
    },
  };
  return { context, draws };
}
function optionsFor(morph, key, amount) {
  if (key.startsWith("gauntlet-")) return { registration: gauntletFrontArmMatrixV145(morph, key.includes("factory")),
    ...(key.endsWith("lid") ? { pivot: HUNTER_GAUNTLET_HINGE, rotation: -1.12 * amount } : {}) };
  if (key === "blade-housing" || key === "blades") return { registration: hunterWristbladeRegistrationMatrix(morph),
    ...(key === "blades" ? { translateX: -46 * (1 - amount), alpha: amount } : {}) };
  return {};
}

test("the actual Canvas painter preserves hinges, blade travel and seven caster bones through every native pose", () => {
  let checks = 0;
  for (const morph of morphs) for (const asset of Object.values(data[morph])) {
    const sourcePoints = asset.key.startsWith("gauntlet-") ? [HUNTER_GAUNTLET_HINGE, { x: 65, y: 180 }]
      : asset.key.startsWith("blade") ? [HUNTER_WRISTBLADE_REGISTRATION.pivot, { x: 98, y: 220 }]
      : [{ x: 150, y: 55 }, { x: 185, y: 70 }];
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) for (const amount of [0, .5, 1]) {
      const frame = rig.solveHunterRig({ pose, facing, phase: .37, aimAngle: facing > 0 ? -.3 : Math.PI + .3,
        speed: 240, verticalVelocity: pose === "fall" ? 400 : 0, extractionProgress: .5 });
      const options = optionsFor(morph, asset.key, amount), previous = recorder(), current = recorder();
      const untouched = structuredClone(options);
      canvasRuntime.drawRegisteredLayer(previous.context, { src: asset.source, naturalWidth: 256, naturalHeight: 384 }, frame, asset.bone, options);
      canvasRuntime.drawRegisteredLayer(current.context, { src: "http://localhost" + asset.src,
        naturalWidth: asset.placement.width, naturalHeight: asset.placement.height }, frame, asset.bone, options);
      for (const point of sourcePoints) {
        const baked = rig.transformPoint(asset.sourceRegistration, point);
        const actual = rig.transformPoint(current.draws[0].matrix, { x: baked.x - asset.placement.x, y: baked.y - asset.placement.y });
        pointClose(actual, rig.transformPoint(previous.draws[0].matrix, point), `${morph}/${asset.key}/${pose}/${facing}/${amount}`);
      }
      assert.equal(current.draws[0].alpha, previous.draws[0].alpha);
      assert.deepEqual(options, untouched, "per-frame options remain reusable");
      checks++;
    }
  }
  assert.equal(checks, 2808);
});

test("the six native Homeworld players render their explicit kit and leave anatomy-only previews lightweight", () => {
  const qa = homeworldSceneSsrV78(), { defaultSave } = qa.load("app/game/save.ts");
  const save = defaultSave("2026-12-06T00:00:00Z"), before = JSON.stringify(save);
  for (const morph of morphs) {
    const appearance = { ...save.appearance, bodyMorphId: morph, userVariant: undefined, trophyAdornmentId: "skull-spine" };
    const props = { appearance, morphId: morph, dreadStyleId: "classic", showArmor: true, armorId: "hunter" };
    const equipped = qa.render("app/game/HomeworldModularHunter.tsx", { ...props,
      weaponIds: ["wristblades", "plasma-caster", "combistick"], gearIds: ["netgun"], gauntletVariantId: "wolf" });
    assert.match(equipped, /data-modular-status="native-equipped-rig"/);
    assert.match(equipped, /data-native-equipped-frame/);
    assert.match(equipped, /data-rig-framing="none"/);
    for (const slot of ["caster-mount", "caster-muzzle", "blade-housing", "weapon-combistick", "gear-netgun", "trophy-skull"]) {
      assert.ok(equipped.includes(`data-rig-slot="${slot}"`), `${morph}/${slot}`);
    }
    assert.ok(equipped.includes(data[morph]["caster-muzzle"].src));
    assert.ok(equipped.includes("/gear/registered/netgun.webp"));
    assert.ok(equipped.includes("/rig-gauntlets/wolf/base.svg"));
    const empty = qa.render("app/game/HomeworldModularHunter.tsx", { ...props, weaponIds: [], gearIds: [] });
    assert.doesNotMatch(empty, /data-rig-slot="(?:caster-|blade-housing|weapon-|gear-)/);
    const light = qa.render("app/game/HomeworldModularHunter.tsx", props);
    assert.match(light, /data-modular-status="static-bitmap-composition"/);
    assert.doesNotMatch(light, /data-hunter-rig=/);
  }
  const nativeLook = { ...save.appearance, bodyMorphId: "classic", userVariant: undefined };
  const homeProps = { appearance: nativeLook, morphId: "classic", dreadStyleId: nativeLook.dreadStyleId,
    showArmor: true, armorId: "hunter", weaponIds: [], gearIds: [] };
  const dreads = html => html.match(/<span\b[^>]*data-rig-slot="dread(?:-side)?-\d+"[^>]*>/g);
  const still = dreads(qa.render("app/game/HomeworldModularHunter.tsx", { ...homeProps, dreadAngles: Array(7).fill(0) }));
  const moving = dreads(qa.render("app/game/HomeworldModularHunter.tsx", { ...homeProps, dreadAngles: Array(7).fill(.22) }));
  const shared = dreads(qa.render("app/game/HunterRigPreview.tsx", { appearance: nativeLook,
    armorId: "hunter", weaponIds: [], dreadAngles: Array(7).fill(.22) }));
  assert.ok(still.length >= 9); assert.notDeepEqual(still, moving, "The world's explicit dread motion survives the full rig path");
  assert.deepEqual(moving, shared, "Homeworld forwards the original strand state to the shared solver");
  assert.equal(JSON.stringify(save), before, "rendering does not mutate appearance, ownership or saves");
});
