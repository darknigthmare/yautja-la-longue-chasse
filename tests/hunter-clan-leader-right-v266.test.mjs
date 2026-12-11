import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build, stop } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(process.env.CLAN_LEADER_V266_SOURCE ?? root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, createEmptyHunterAssetBank, solvePlayerRigFrame, drawHunterLayeredParts,
    drawHunterHandWeapon, HUNTER_BIND_FRAME, HUNTER_BODY_PART_IDS, externalHunterFrames};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export * from './hunterRig';
  export * from './producedArsenal';
  export * from './modularWeapons';
  export * from './userHunterVariants';
  export {HunterRigPreview} from './HunterRigPreview';
  export * from './hunterClanLeaderTentacleV266';
  export * from './hunterOfficialArsenalReferencesV266';
  export * from './hunterOfficialArsenalReferencesV265';
  export {hunterOfficialArsenalReferenceLinksV264} from './hunterOfficialArsenalReferencesV264';
  export * from './hunterOfficialArsenalLinksV251';
  export {applyHunterMorphologyProfileV185} from './hunterMorphologyProfilesV185';
  export {applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references} from './hunterOfficialVariantsV181';
  export {normalizeSave} from './save';
  export {mountedHunterCarryLayers} from './hunterMountedCarry';
  export {traversalAvatarLayersV246} from './homeworldTraversalAvatarV246';
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom", "react-dom/server"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, URL, document: {
    baseURI: "https://native-render-fixture.invalid/",
    // Dimensioned markers verify native geometry; absent pixel access uses the
    // renderer's existing fallback without claiming to sample any pigments.
    createElement(tag) {
      assert.equal(tag, "canvas");
      return { width: 0, height: 0, getContext(kind) { assert.equal(kind, "2d"); return null; } };
    },
  } });
const m = loaded.exports;
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const image = (id, width = 256, height = 384) => ({ id, src: id, width, height, naturalWidth: width, naturalHeight: height });

function recorder() {
  let matrix = identity();
  const stack = [], draws = [];
  const context = new Proxy({ globalAlpha: 1, filter: "none",
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha, filter: this.filter }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; this.filter = saved.filter; },
    transform(a, b, c, d, e, f) { matrix = m.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { const c = Math.cos(angle), s = Math.sin(angle); this.transform(c, s, -s, c, 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(source, x, y, width = source.naturalWidth, height = source.naturalHeight) {
      draws.push({ id: source.id, alpha: this.globalAlpha, matrix: m.multiplyAffine(matrix,
        { a: width / source.naturalWidth, b: 0, c: 0, d: height / source.naturalHeight, e: x, f: y }) });
    },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
  }, { get(target, key) { return key in target ? target[key] : () => {}; } });
  return { context, draws };
}


const C = m.CLAN_LEADER_TENTACLE_V264, clean = value => JSON.parse(JSON.stringify(value));
const raw = m.producedArsenalById(C.modelId).visuals.find(v => v.id === C.visualId);
const pick = (appearance, reference = C.rightReference) =>
  m.applyHunterOfficialVariantV181(appearance, reference, C.modelId);
const right = appearance => m.normalizeClanLeaderTentacleMountV264(appearance.clanLeaderTentacleMountV264, appearance);
const bodies = ["classic", "elder", "super", "feral", "huntress", "young", "spiked-tail-kenner", "bone-crown-user-reference"];
function bodyAppearance(appearance, body) {
  return body.endsWith("-kenner") || body.endsWith("-reference")
    ? m.applyHunterMorphologyProfileV185(appearance, body)
    : { ...appearance, bodyMorphId: body, userVariant: undefined, morphologyProfileIdV185: undefined };
}
function fixture(body, facing, pose, complete = true, mount = C.rightReference) {
  const save = m.defaultSave("2026-12-11T12:00:00.000Z");
  save.loadout.weaponIds = ["wristblades", "whip"]; save.loadout.gearIds = [];
  save.appearance = pick(bodyAppearance(save.appearance, body), mount);
  save.appearance.biomaskId = null; save.appearance.trophyAdornmentId = "none";
  const state = m.makeGameState(m.MISSION_BY_ID["jungle-vey"], save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.player.activeWeaponSlot = 1;
  const frame = m.solveHunterRig({ pose, facing, phase: .37, speed: pose === "run" ? 200 : pose === "walk" ? 80 : 0 });
  m.externalHunterFrames.set(state, frame);
  const visual = m.producedArsenalVisualFor(save.appearance, "whip"), kit = m.modularWeaponKit(visual.id);
  const assets = m.createEmptyHunterAssetBank();
  assets.hunterProducedArsenal[visual.id] = image(visual.id, visual.width, visual.height);
  if (complete) for (const part of kit.parts) assets.hunterProducedArsenal[part.src] = image(part.src, part.sourceRect.width, part.sourceRect.height);
  for (const id of m.HUNTER_BODY_PART_IDS) assets.hunterBodyParts[id] = image(id);
  for (const part of m.userHunterVariantParts(save.appearance)) assets.hunterUserVariants[part.id] = image(part.id);
  return { save, state, frame, visual, kit, assets };
}
function allDraws(f) {
  const canvas = recorder();
  m.drawHunterLayeredParts(canvas.context, f.state, f.save.loadout, f.save.appearance, f.assets, 1);
  return canvas.draws;
}
function draws(f) {
  return allDraws(f).filter(draw => draw.id === f.visual.id || f.kit.parts.some(part => part.src === draw.id));
}
function close(actual, expected, message) {
  for (const key of ["a", "b", "c", "d", "e", "f"])
    assert.ok(Math.abs(actual[key] - expected[key]) < 1e-7, message + "/" + key);
}

test("V266 copies the raw V265 source pins before the exact PR318 rigid right adapter", () => {
  const sourceSpec = m.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265.find(spec => spec.referenceId === C.leftReference);
  const spec = m.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V266[0], link = m.hunterOfficialArsenalReferenceLinksV266()[0];
  assert.equal(m.hunterOfficialArsenalReferenceLinksV266().length, 1);
  assert.deepEqual(clean(spec.placement), clean(sourceSpec.placement));
  assert.equal(spec.assetSha256, C.sha256); assert.equal(link.entry.id, C.modelId);
  assert.equal(raw.registration.wristSide, undefined);
  assert.equal(raw.registration.rigPivot.x, 205); assert.equal(raw.registration.rigPivot.y, 220);
  const p = m.HUNTER_RIG_BIND_POINTS;
  const angle = Math.atan2(p.handBack.y - p.armBackLower.y, p.handBack.x - p.armBackLower.x)
    - Math.atan2(p.handFront.y - p.armFrontLower.y, p.handFront.x - p.armFrontLower.x);
  assert.equal(link.visuals[0].registration.rotationDegrees, angle * 180 / Math.PI);
  assert.equal(link.visuals[0].registration.rigPivot.x, p.handBack.x + Math.cos(angle) * (205 - p.handFront.x) - Math.sin(angle) * (220 - p.handFront.y));
  assert.equal(link.visuals[0].registration.rigPivot.y, p.handBack.y + Math.sin(angle) * (205 - p.handFront.x) + Math.cos(angle) * (220 - p.handFront.y));
  assert.equal(m.producedArsenalWristOwnerV264(link.visuals[0]), "armBackLower");
  assert.equal(m.modularWeaponKit(raw.id).parts.length, 7);
  const { registration: adapted, ...samePixels } = link.visuals[0];
  void adapted;
  const { registration: original, ...sourcePixels } = raw;
  void original;
  assert.deepEqual(clean(samePixels), clean(sourcePixels));
  assert.equal(m.hunterOfficialArsenalLinksV251("official-v181-arme-exalted-dual-swords").length, 0);
  const editionReferences = ["arme-phganubis-anubis-eye-of-ra", "v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames"];
  const retained = m.hunterOfficialArsenalReferenceLinksV264().filter(link => editionReferences.includes(link.referenceId));
  assert.deepEqual(clean(retained.map(link => link.referenceId).sort()), [...editionReferences].sort());
  assert.equal(retained.length, 2);
  assert.ok(retained.every(link => link.entry.id !== C.modelId && link.entry.id !== "exalted-dual-swords-phg"));
});

test("real catalogue selection is exclusive, persists through normalizeSave and grants no inventory or loadout", () => {
  const base = m.defaultSave();
  const withOther = { ...base.appearance, officialSelectionsV181: { "bras-gauche": "unrelated-left-reference" } };
  const selected = pick(withOther);
  assert.equal(selected.officialSelectionsV181["bras-gauche"], "unrelated-left-reference");
  let current = pick(pick(base.appearance, C.leftReference));
  assert.equal(current.officialSelectionsV181["bras-gauche"], undefined);
  assert.equal(current.clanLeaderTentacleMountV264, "right");
  const saved = m.normalizeSave(clean({ ...base, appearance: current }));
  assert.equal(right(saved.appearance), "right");
  assert.deepEqual(clean(saved.inventory), clean(base.inventory));
  assert.deepEqual(clean(saved.loadout), clean(base.loadout));
  assert.equal(m.hunterOfficialArsenalSelectedV251(saved.appearance, m.hunterOfficialArsenalLinksV251(C.rightReference)[0]), true);
  assert.equal(m.hunterOfficialArsenalSelectedV251(saved.appearance, m.hunterOfficialArsenalLinksV251(C.leftReference)[0]), false);
  current = pick(saved.appearance, C.leftReference);
  assert.equal(current.clanLeaderTentacleMountV264, undefined);
  assert.equal(current.officialSelectionsV181["bras-droit"], undefined);
  assert.strictEqual(m.producedArsenalVisualFor(current, "whip"), raw);
  const oldWish = { ...pick(base.appearance), clanLeaderTentacleMountV264: undefined };
  assert.strictEqual(m.producedArsenalVisualFor(oldWish, "whip"), raw, "a historical catalogue wish never moves the old left wrist");
});

test("invalid fields and duplicate specs fail closed; shoulder references cannot use the wrist adapter", () => {
  const base = pick(m.defaultSave().appearance);
  for (const value of [undefined, null, false, "left", "shoulder-right", "right ", 264, {}, []])
    assert.equal(right({ ...base, clanLeaderTentacleMountV264: value }), undefined);
  for (const delta of [
    { producedArsenalSelections: { whip: "dek-whip-neca" } },
    { officialSelectionsV181: {} },
    { officialSelectionsV181: { ...base.officialSelectionsV181, "bras-gauche": C.leftReference } },
  ]) assert.equal(right({ ...base, ...delta }), undefined);
  const model = m.producedArsenalById(C.modelId), spec = m.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V266[0];
  assert.equal(m.hunterOfficialArsenalReferenceLinksV266([model, model], [spec]).length, 0);
  assert.equal(m.hunterOfficialArsenalReferenceLinksV266([model], [spec, spec]).length, 0);
  for (const delta of [{ assetSha256: "0".repeat(64) }, { slot: "bras-gauche" }, { state: "folded" },
    { placement: { ...spec.placement, registration: { ...spec.placement.registration, wristSide: "right" } } }])
    assert.equal(m.hunterOfficialArsenalReferenceLinksV266([model], [{ ...spec, ...delta }]).length, 0);
  for (const side of ["gauche", "droite"]) {
    const id = "v182-clan-epaule-" + side + "-clan-leader-tentacules-fixables-a-l-epaule-" + side;
    const slot = "epaule-" + side;
    assert.equal(m.hunterOfficialArsenalReferenceLinksV266([model], [{ ...spec, referenceId: id, slot }]).length, 0,
      "the wrist adapter cannot impersonate the independently measured shoulder socket");
    assert.deepEqual(clean(m.hunterOfficialArsenalLinksV251(id).map(link => link.entry.id)), [C.modelId]);
    const shoulder = m.applyHunterOfficialVariantV181(base, id, C.modelId);
    assert.equal(shoulder.clanLeaderTentacleMountV264, undefined);
    assert.equal(shoulder.clanLeaderTentacleMountV265, side === "gauche" ? "shoulder-left" : "shoulder-right");
  }
});

test("the actual campaign renderer shares all seven source matrices across 96 anatomical poses", () => {
  let combinations = 0;
  for (const body of bodies) for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "run", "jump", "climb", "extract"]) {
    const f = fixture(body, facing, pose), before = JSON.stringify(f.state);
    const actual = draws(f);
    assert.equal(actual.length, 7, body + "/" + facing + "/" + pose);
    assert.equal(new Set(actual.map(draw => draw.id)).size, 7);
    const frame = f.save.appearance.userVariant ? m.retargetUserHunterRigFrame(f.save.appearance, f.frame) : f.frame;
    const deployment = 1; // Imposed rig poses; the campaign attack/trophy state stays unchanged.
    const expected = m.solveModularWeapon(f.kit, { deployment, recoil: 0, projectileVisible: true });
    const owner = m.relativeBoneMatrix(frame, m.HUNTER_BIND_FRAME, "armBackLower");
    for (const solved of expected) close(actual.find(draw => draw.id === solved.part.src).matrix,
      m.multiplyAffine(owner, m.multiplyAffine(m.producedArsenalRigPlacement(f.visual).sourceToRig, solved.matrix)),
      body + "/" + pose + "/" + solved.part.id);
    assert.equal(JSON.stringify(f.state), before, "rendering cannot change the campaign");
    const layers = m.traversalAvatarLayersV246({ appearance: f.save.appearance, armorId: "scout", weaponIds: ["whip"], gearIds: [] }, f.frame, true);
    const tentacles = layers.filter(layer => layer.tentacleV266);
    assert.equal(tentacles.length, 1); assert.equal(tentacles[0].bone, "armBackLower");
    close(tentacles[0].matrix, m.multiplyAffine(owner, m.producedArsenalRigPlacement(f.visual).sourceToRig), "traversal");
    assert.equal(m.mountedHunterCarryLayers(f.save.appearance, ["whip"], f.frame).length, 0, "no second copy on the back");
    combinations++;
  }
  assert.equal(combinations, 96);
});

test("campaign and server preview retain the complete master while any source piece is absent", () => {
  const f = fixture("classic", 1, "idle");
  assert.equal(m.clanLeaderTentacleImagesReadyV266(f.visual, src => f.assets.hunterProducedArsenal[src]), true);
  delete f.assets.hunterProducedArsenal[f.kit.parts.at(-1).src];
  assert.equal(m.clanLeaderTentacleImagesReadyV266(f.visual, src => f.assets.hunterProducedArsenal[src]), false);
  assert.deepEqual(draws(f).map(draw => draw.id), [C.visualId]);
  const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: f.save.appearance,
    armorId: "scout", weaponIds: ["whip"], gearIds: [], pose: "idle", facing: 1, rigFrame: f.frame, showGauntlet: true }));
  assert.ok(html.includes(raw.src)); assert.ok(!html.includes('data-modular-model="clan-leader-tentacle-neca"'));
});

test("the actual far pass occludes the right wrist behind its torso while the historical left stays in front", () => {
  let cases = 0;
  for (const body of ["classic", "bone-crown-user-reference"]) for (const facing of [-1, 1])
    for (const pose of ["idle", "run", "climb"]) for (const complete of [false, true])
      for (const mount of [C.leftReference, C.rightReference]) {
        const f = fixture(body, facing, pose, complete, mount), rendered = allDraws(f);
        const torsoId = f.save.appearance.userVariant
          ? m.userHunterVariantParts(f.save.appearance, false).find(part => part.slot === "torso")?.id : "torso";
        assert.ok(torsoId, "the selected catalogue owns its torso");
        const torso = rendered.findIndex(draw => draw.id === torsoId);
        const weapons = rendered.flatMap((draw, index) => draw.id === f.visual.id || f.kit.parts.some(part => part.src === draw.id) ? [index] : []);
        assert.ok(torso >= 0); assert.equal(weapons.length, complete ? 7 : 1, "one complete item, never both passes");
        const rear = mount === C.rightReference;
        assert.ok(rear ? Math.max(...weapons) < torso : Math.min(...weapons) > torso,
          body + "/" + facing + "/" + pose + ": actual campaign order relative to its own torso");
        const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: f.save.appearance,
          armorId: "scout", weaponIds: ["whip"], gearIds: [], pose, facing, rigFrame: f.frame, showGauntlet: true }));
        const depth = slot => {
          const tag = html.match(new RegExp('<span\\b[^>]*data-rig-placement="' + slot + '"[^>]*>'))?.[0]
            ?? html.match(new RegExp('<img\\b[^>]*data-rig-slot="' + slot + '"[^>]*>'))?.[0];
          assert.ok(tag, slot); const value = tag.match(/z-index:([-\d.]+)/)?.[1];
          assert.ok(value); return Number(value);
        };
        const weaponDepth = depth("produced-weapon-whip"), torsoDepth = depth(f.save.appearance.userVariant ? "user-variant-torso" : "body-torso");
        assert.ok(rear ? weaponDepth < torsoDepth : weaponDepth > torsoDepth, "DOM master shares the real torso order");
        if (rear) {
          const layers = m.traversalAvatarLayersV246({ appearance: f.save.appearance, armorId: "scout", weaponIds: ["whip"], gearIds: [] }, f.frame, true);
          const torsoLayer = layers.find(layer => layer.userPartSlot === "torso" || layer.id === "body-torso");
          const tentacle = layers.find(layer => layer.tentacleV266);
          assert.ok(torsoLayer && tentacle); assert.ok(tentacle.z < torsoLayer.z, "traversal uses its own catalogue torso depth");
        }
        cases++;
      }
  assert.equal(cases, 48);
});
