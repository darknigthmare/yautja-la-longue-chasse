import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const bundle = await build({
  stdin: { contents: `
    export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";
    export { defaultSave } from "./app/game/save.ts";
    export { WEAPON_BY_ID } from "./app/game/data.ts";
    export { effectiveWeaponStats } from "./app/game/systems/arsenal.ts";
    export * from "./app/game/playerProstheticsVisualV1.ts";
    export * from "./app/game/hunterOfficialEquipmentArsenalV258.ts";
    export * from "./app/game/systems/weaponModelGameplay.ts";
    export * from "./app/game/systems/huntMeleeCombat.ts";
    export * from "./app/game/systems/modularWeaponMeleePose.ts";
    export * from "./app/game/systems/phgCrossboltV282.ts";
    export * from "./app/game/producedArsenal.ts";
    export * from "./app/game/hunterClanLeaderTentacleV266.ts";
    export * from "./app/game/hunterClanLeaderTentacleV265.ts";
    export * from "./app/game/modularWeapons.ts";
    export * from "./app/game/hunterRig.ts";
    export * from "./app/game/hunterNativeAccessories.ts";
    export * from "./app/game/hunterVisionV269.ts";
    export * from "./app/game/visionCanvas.ts";
    export * from "./app/game/hunterEquipmentColors.ts";
    export * from "./app/game/hunterNativeColorCanvas.ts";
    export * from "./app/game/hunterPieceZonesV148.ts";
    export * from "./app/game/hunterCasterColorsV188.ts";
    export { normalizeUserHunterVariant } from "./app/game/userHunterVariants.ts";
    export { hunterWeaponIsCarried, hunterWeaponUsesHandAim } from "./app/game/systems/huntSystems.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", write: false, logLevel: "silent", outfile: "modular-weapon-melee-render.cjs",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles.find(file => file.path.endsWith(".cjs")).text)(require, loaded, loaded.exports);
const m = loaded.exports;

// Execute the production painters verbatim, not a second rendering implementation.
// The current vision wrappers and their internal painters are extracted together;
// image selection, colour descriptors, poses and fallback branches stay native.
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["HUNTER_HAND_WEAPON_PIVOT", "HUNTER_BIND_FRAME", "externalCrossboltLoadedV282", "clamp", "selectedHandWeapon", "applyAffine",
  "externalWeaponRecoilSecondsV285", "hunterWeaponRecoilSecondsV285", "hunterWeaponRecoilV285",
  "drawRegisteredLayer", "drawRegisteredHunterLayer", "drawProducedArsenalLayer", "drawProducedHunterArsenal",
  "hunterBackWristTentacleV266", "drawHunterHandWeapon", "drawHunterWristCannon",
  "wristCannonActionBlocked", "wristCannonAimAngle"];
const declarations = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name ||
    ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name));
  assert.ok(node, `production declaration ${name}`);
  return node.getText(ast);
});
const code = ts.transpileModule(declarations.join("\n"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const runtime = runInNewContext(`${code}\n({${names.join(",")}})`, { ...m });

const CHAIN_MODELS = ["wolf-chain-whip-avpr", "clan-leader-tentacle-neca"];
const FIXED_MODELS = ["warrior-flail-neca", "assassin-wrist-cannon-neca"];
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
function matrixClose(actual, expected, label, tolerance = 0.0005) {
  for (const key of ["a", "b", "c", "d", "e", "f"]) {
    assert.ok(Math.abs(actual[key] - expected[key]) < tolerance,
      `${label}.${key}: ${actual[key]} != ${expected[key]}`);
  }
}
function canvasRecorder() {
  let matrix = identity();
  const stack = [], draws = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; },
    transform(a, b, c, d, e, f) { matrix = m.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { const cos = Math.cos(angle), sin = Math.sin(angle); this.transform(cos, sin, -sin, cos, 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(image, x, y, width = image.naturalWidth, height = image.naturalHeight) {
      draws.push({ src: image.id, matrix: m.multiplyAffine(matrix, {
        a: width / image.naturalWidth, b: 0, c: 0, d: height / image.naturalHeight, e: x, f: y,
      }) });
    },
  };
  return { context, draws };
}
function fixture(modelId, facing = 1) {
  const save = m.defaultSave("2026-12-08T16:00:00.000Z");
  const entry = m.producedArsenalById(modelId), weaponId = entry.binding.id;
  const appearance = { ...save.appearance, producedArsenalSelections: { [weaponId]: modelId } };
  const loadout = { ...save.loadout, weaponIds: ["wristblades", weaponId] };
  const visual = m.producedArsenalVisualFor(appearance, weaponId);
  const kit = m.modularWeaponKit(visual.id);
  assert.ok(kit, `${modelId}: native kit must be installed`);
  const assets = { hunterProducedArsenal: {
    [visual.id]: { id: visual.id, naturalWidth: visual.width, naturalHeight: visual.height },
  }, hunterWeapons: {} };
  for (const part of kit.parts) assets.hunterProducedArsenal[part.src] = {
    id: part.src, naturalWidth: part.sourceRect.width, naturalHeight: part.sourceRect.height,
  };
  const state = { elapsed: 0, trophyExtracting: false, projectiles: [],
    player: { climbing: false, aiming: false, facing, aimAngle: facing > 0 ? 0 : Math.PI,
      activeWeaponSlot: 1, weaponAmmo: [-1, m.WEAPON_BY_ID[weaponId].ammo ?? -1],
      weaponCooldown: 0, melee: m.createHuntMeleeState() } };
  const paint = weaponId === "wrist-cannon" ? runtime.drawHunterWristCannon : runtime.drawHunterHandWeapon;
  return { modelId, weaponId, appearance, loadout, visual, kit, assets, state, paint, facing,
    slot: weaponId === "wrist-cannon" ? "produced-wrist-cannon" : `produced-weapon-${weaponId}` };
}
function attackStates(f) {
  const attack = m.resolveWeaponModelAttack(f.weaponId, m.effectiveWeaponStats(f.weaponId, 0), 0, f.modelId);
  const profile = { weaponId: f.weaponId, modelId: f.modelId, damage: attack.damage,
    cooldownSeconds: attack.cooldownSeconds, reachPx: Math.max(1, attack.meleeReachPx), maxTargetHits: attack.maxTargetHits,
    noiseLoudness: attack.noiseLoudness, noiseRadius: attack.noiseRadius };
  const request = m.requestHuntMeleeAttack(m.createHuntMeleeState(), profile, f.facing);
  assert.ok(request.started, `${f.modelId}: attack fixture starts in the real melee engine`);
  const start = request.state, spec = m.currentHuntMeleeAttack(start);
  const at = seconds => m.stepHuntMeleeCombat(start, seconds).state;
  const states = [start, at(spec.startupSeconds * 0.5), at(spec.startupSeconds),
    at(spec.startupSeconds + spec.activeSeconds * 0.5), at(spec.startupSeconds + spec.activeSeconds),
    at(spec.startupSeconds + spec.activeSeconds + spec.recoverySeconds * 0.5),
    at(spec.startupSeconds + spec.activeSeconds + spec.recoverySeconds)];
  assert.deepEqual(states.map(state => state.phase), ["startup", "startup", "active", "active", "recovery", "recovery", "idle"]);
  return states;
}
function frameFor(f, pose = "idle") {
  return m.solveHunterRig({ pose, facing: f.facing, phase: 0.31, speed: pose === "run" ? 200 : 0,
    extractionProgress: pose === "extract" ? 0.4 : 0 });
}
function paint(f, frame) {
  const canvas = canvasRecorder();
  f.paint(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
  return canvas.draws;
}
function markup(f, frame, overrides = {}) {
  return renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance: f.appearance, armorId: f.loadout.armorId, weaponIds: f.loadout.weaponIds, gearIds: [],
    rigFrame: frame, pose: frame.pose, facing: f.facing, phase: 0.31,
    aiming: f.state.player.aiming, aimAngle: f.state.player.aimAngle,
    weaponMeleeState: f.state.player.melee, ...overrides,
  }));
}
function domMatrix(html, slot, part) {
  const layer = html.match(new RegExp(`<span\\b[^>]*data-rig-placement="${slot}"[^>]*><img\\b[^>]*>`));
  assert.ok(layer, `${slot}: native DOM layer`);
  const [outer, image] = layer[0].split("><img");
  const transform = outer.match(/transform:translate\(([-\d.e]+)%, ([-\d.e]+)%\) matrix\(([^)]+)\)/);
  assert.ok(transform, `${slot}: native CSS transform`);
  const [a, b, c, d] = transform[3].split(",").map(Number);
  const property = key => {
    const value = image.match(new RegExp(`(?:[;" ])${key}:([-\\d.e]+)%`));
    assert.ok(value, `${slot}:${key}`); return Number(value[1]);
  };
  return m.multiplyAffine({ a, b, c, d, e: Number(transform[1]) * 256 / 100, f: Number(transform[2]) * 384 / 100 }, {
    a: property("width") * 256 / 100 / part.sourceRect.width, b: 0, c: 0,
    d: property("height") * 384 / 100 / part.sourceRect.height,
    e: property("left") * 256 / 100, f: property("top") * 384 / 100,
  });
}
function assertNativeAgreement(f, frame, overrides = {}) {
  const before = JSON.stringify(f.state), draws = paint(f, frame), html = markup(f, frame, overrides);
  assert.equal(JSON.stringify(f.state), before, "painting must not advance or rewrite combat/checkpoint state");
  assert.deepEqual(draws.map(draw => draw.src).sort(), f.kit.parts.map(part => part.src).sort(),
    `${f.modelId}: all native pieces once, without the full master`);
  if (f.visual.id === m.CLAN_LEADER_TENTACLE_V264.visualId) {
    // The V266 decoder does not run in SSR. Compare the actual master
    // transform to the Canvas fallback and all seven decoded chain poses.
    assert.equal(m.clanLeaderTentacleSourcesV266(f.visual).length, 7);
    assert.equal(html.split(`src="${f.visual.src}"`).length - 1, 1, "one pending master");
    assert.ok(!html.includes(`data-modular-model="${f.kit.modelId}"`), "no pending assembly");
    const master = domMatrix(html, f.slot, { sourceRect: f.visual });
    const pending = paint({ ...f, assets: { ...f.assets, hunterProducedArsenal: {
      [f.visual.id]: f.assets.hunterProducedArsenal[f.visual.id],
    } } }, frame);
    assert.deepEqual(pending.map(draw => draw.src), [f.visual.id]);
    matrixClose(master, pending[0].matrix, `${f.modelId}: complete fallback`);
    const melee = f.state.player.melee, owner = melee.profile;
    const active = frame.pose !== "climb" && frame.pose !== "extract" && owner?.weaponId === f.weaponId
      && (!owner.modelId || owner.modelId === f.modelId);
    for (const { part, matrix } of m.solveModularWeapon(f.kit, m.modularWeaponMeleePose(active ? melee : null))) {
      assert.ok(!html.includes(`src="${part.src}"`), `${part.id}: no partial kit`);
      matrixClose(m.multiplyAffine(master, matrix), draws.find(draw => draw.src === part.src).matrix,
        `${f.modelId}:${f.facing}:${melee.phase}:${part.id}`);
    }
    assert.equal(JSON.stringify(f.state), before, "the fallback also leaves the checkpoint intact");
    return draws;
  }
  assert.ok(!html.includes(`src="${f.visual.src}"`), `${f.modelId}: DOM does not also draw the master`);
  for (const part of f.kit.parts) {
    assert.equal(html.split(`src="${part.src}"`).length - 1, 1, `${f.modelId}:${part.id}: one DOM image`);
    matrixClose(domMatrix(html, `${f.slot}-${part.id}`, part), draws.find(draw => draw.src === part.src).matrix,
      `${f.modelId}:${f.facing}:${f.state.player.melee.phase}:${part.id}`);
  }
  return draws;
}

test("DOM pieces or the pending master anchor each Canvas crop through real melee phases on both sides", t => {
  let cases = 0, parts = 0;
  for (const modelId of CHAIN_MODELS) for (const facing of [-1, 1]) {
    const f = fixture(modelId, facing), frame = frameFor(f);
    const states = attackStates(f), rendered = [];
    for (const melee of states) {
      f.state.player.melee = melee;
      f.state.elapsed = 91.237;
      const draws = assertNativeAgreement(f, frame, { speed: 0, phase: 17.83 });
      rendered.push(draws); cases++; parts += draws.length;
    }
    assert.notDeepEqual(rendered[1], rendered[0], `${modelId}: anticipation visibly moves the native chain`);
    assert.notDeepEqual(rendered[3], rendered[1], `${modelId}: active strike is distinct from anticipation`);
    assert.notDeepEqual(rendered[5], rendered[3], `${modelId}: recovery changes the native chain`);
    assert.deepEqual(rendered.at(-1), rendered[0], `${modelId}: a completed strike returns exactly to its rest pose`);
  }
  t.diagnostic(`${cases} real action/facing cases and ${parts} Canvas part transforms checked against DOM placements`);
});

test("walking speed and the global clock cannot initiate or retime a weapon strike", () => {
  for (const modelId of CHAIN_MODELS) {
    const f = fixture(modelId), frame = frameFor(f, "run");
    for (const melee of [m.createHuntMeleeState(), attackStates(f)[3]]) {
      f.state.player.melee = melee;
      const reference = assertNativeAgreement(f, frame, { phase: 0, speed: 0 });
      for (const elapsed of [0.125, 3901.789, 0x7fffffff]) {
        f.state.elapsed = elapsed;
        assert.deepEqual(assertNativeAgreement(f, frame, { phase: elapsed, speed: 350 }), reference,
          `${modelId}:${melee.phase}: only the real action clock can move the chain`);
      }
    }
  }
});

test("pause and checkpoint restoration reproduce the same chain pose without another animation clock", () => {
  for (const modelId of CHAIN_MODELS) for (const facing of [-1, 1]) {
    const f = fixture(modelId, facing), frame = frameFor(f);
    for (const melee of attackStates(f).slice(1, -1)) {
      f.state.player.melee = melee;
      const before = assertNativeAgreement(f, frame);
      f.state.player.melee = m.stepHuntMeleeCombat(melee, 0).state;
      assert.deepEqual(assertNativeAgreement(f, frame), before, `${modelId}: pause holds the exact native part matrices`);
      f.state.player.melee = m.normalizeHuntMeleeState(JSON.parse(JSON.stringify(melee)));
      f.state.elapsed += 0.73;
      assert.deepEqual(assertNativeAgreement(f, frame), before, `${modelId}: persisted action is sufficient to resume the same pose`);
    }
  }
});

test("a different weapon or native model cannot animate the carried chain", () => {
  for (const modelId of CHAIN_MODELS) {
    const f = fixture(modelId), frame = frameFor(f);
    const rest = assertNativeAgreement(f, frame), active = attackStates(f)[3];
    for (const profile of [
      { ...active.profile, weaponId: "wristblades" },
      { ...active.profile, modelId: CHAIN_MODELS.find(id => id !== modelId) },
    ]) {
      f.state.player.melee = { ...active, profile };
      assert.deepEqual(assertNativeAgreement(f, frame), rest, `${modelId}: the active profile must own this exact model`);
    }
  }
});

test("climbing and trophy extraction keep carried chains at rest even with a retained melee state", () => {
  for (const modelId of CHAIN_MODELS) for (const pose of ["climb", "extract"]) {
    const f = fixture(modelId), frame = frameFor(f, pose);
    f.state.player.climbing = pose === "climb";
    f.state.trophyExtracting = pose === "extract";
    const rest = assertNativeAgreement(f, frame);
    f.state.player.melee = attackStates(f)[3];
    assert.deepEqual(assertNativeAgreement(f, frame), rest, `${modelId}:${pose}: no unstowed attack animation`);
  }
});

test("Assassin and Warrior remain fixed native assemblies during a melee action", () => {
  for (const modelId of FIXED_MODELS) for (const facing of [-1, 1]) {
    const f = fixture(modelId, facing), frame = frameFor(f);
    assert.ok(f.kit.parts.every(part => part.joint.type === "fixed"), `${modelId}: no invented articulation`);
    const rest = assertNativeAgreement(f, frame);
    for (const melee of attackStates(f).slice(1, -1)) {
      f.state.player.melee = melee;
      assert.deepEqual(assertNativeAgreement(f, frame), rest, `${modelId}: native internal matrices stay fixed`);
    }
  }
});

test("a missing articulated piece falls back to one complete master, never a partial or duplicate weapon", t => {
  let missingCases = 0;
  for (const modelId of [...CHAIN_MODELS, ...FIXED_MODELS]) for (const facing of [-1, 1]) {
    const f = fixture(modelId, facing), frame = frameFor(f);
    f.state.player.melee = attackStates(f)[3];
    const allParts = { ...f.assets.hunterProducedArsenal };
    for (const part of f.kit.parts) delete f.assets.hunterProducedArsenal[part.src];
    const fallback = paint(f, frame);
    assert.equal(fallback.length, 1);
    assert.equal(fallback[0].src, f.visual.id);
    f.assets.hunterProducedArsenal = allParts;
    for (const part of f.kit.parts) {
      const image = f.assets.hunterProducedArsenal[part.src];
      delete f.assets.hunterProducedArsenal[part.src];
      assert.deepEqual(paint(f, frame), fallback, `${modelId}:${facing}:${part.id}: whole master fallback remains atomic`);
      f.assets.hunterProducedArsenal[part.src] = image;
      missingCases++;
    }
  }
  t.diagnostic(`${missingCases} independent missing-piece cases preserve the full native fallback`);
});
