import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { build } from "esbuild";
import sharp from "sharp";

const root = new URL("../", import.meta.url).pathname;
const retainedSource = src => existsSync(root + "public" + src) ? readFileSync(root + "public" + src)
  : execFileSync("git", ["show", `HEAD:public${src}`], { cwd: root, maxBuffer: 16 * 1024 * 1024 });
const bundle = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
export * from './app/game/hunterGoldenAngelScabbardV252';
export * from './app/game/hunterRig';
export {USER_HUNTER_VARIANTS,selectUserHunterVariant,retargetUserHunterRigFrame} from './app/game/userHunterVariants';
export {defaultSave,normalizeSave} from './app/game/save';
export {PRODUCED_ARSENAL,equipProducedArsenal} from './app/game/producedArsenal';
` }, bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const spec = api.GOLDEN_ANGEL_SCABBARD_V252;
const original = api.defaultSave("2026-12-08T00:00:00.000Z");
const selected = api.selectGoldenAngelScabbardV252(original.appearance, spec.referenceId);
const bind = api.solveHunterRig({ pose: "idle", facing: 1 });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test("the retained sheath and sword identities, measured sockets and visible hilt match their unchanged pixels", async () => {
  const sources = api.goldenAngelScabbardSourcesV252();
  assert.equal(sources.sheath.role, "sheath");
  assert.equal(sources.sword.role, "main");
  for (const [kind, visual] of Object.entries(sources)) {
    const bytes = retainedSource(visual.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), spec[kind].sha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, spec[kind].width); assert.equal(info.height, spec[kind].height);
    const points = kind === "sheath" ? [spec.sheath.mouth, spec.sheath.innerTip] : [spec.sword.bladeRoot, spec.sword.bladeTip];
    for (const point of points) assert.ok(data[(point.y * info.width + point.x) * 4 + 3] >= 128,
      `${kind} socket ${JSON.stringify(point)} must be on visible retained pixels`);
    if (kind === "sword") {
      const { bladeRoot: a, bladeTip: b, visibleHiltBounds: r } = spec.sword;
      let visible = 0;
      for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
        if (data[(y * info.width + x) * 4 + 3] < 128 || (x-a.x)*(b.x-a.x)+(y-a.y)*(b.y-a.y) > 0) continue;
        visible++;
        assert.ok(x >= r.x && x <= r.x+r.width && y >= r.y && y <= r.y+r.height, "the hilt crop cannot cut retained opaque pixels");
      }
      assert.equal(visible, 30832, "guard and complete handle remain visible, the interior blade is occluded");
    }
  }
});

test("the carried model and actual active slot own draw/stow, with no phantom sheath or duplicate equipment", () => {
  const run = (ids, activeWeaponId, handsOccupied = false, pose = "idle", appearance = selected) =>
    api.goldenAngelScabbardV252(appearance, ids, api.solveHunterRig({ pose, facing: 1 }), { activeWeaponId, handsOccupied });
  assert.equal(run([], "sword"), null);
  assert.equal(run(["rifle", "wristblades"], "sword"), null);
  assert.deepEqual(api.goldenAngelScabbardAssetsV252(selected, []), []);
  for (const model of api.PRODUCED_ARSENAL.filter(entry => entry.binding.id === "sword" && entry.id !== spec.entryId))
    assert.equal(run(["sword"], "sword", false, "idle", { ...selected, producedArsenalSelections: { sword: model.id } }), null, model.id);
  const drawn = run(["sword", "sword"], "sword");
  assert.equal(drawn.state, "drawn"); assert.equal(drawn.suppressHandWeapon, false);
  assert.deepEqual(drawn.layers.map(layer => layer.role), ["sheath"]);
  for (const state of [run(["sword"], "wristblades"), run(["sword"], "sword", true),
    run(["sword"], "sword", false, "climb"), run(["sword"], "sword", false, "extract")]) {
    assert.equal(state.state, "stowed"); assert.equal(state.suppressHandWeapon, true);
    assert.equal(state.replacesGenericCarry, true);
    assert.deepEqual(state.layers.map(layer => layer.role), ["sheath", "stowed-hilt"]);
    assert.equal(state.layers[0].visual.id, sources().sheath.id);
    assert.equal(state.layers[1].visual.id, sources().sword.id);
  }
  function sources() { return api.goldenAngelScabbardSourcesV252(); }
  assert.equal(run(["sword"], "sword").layers.length, 1, "drawing again removes the stowed copy immediately");
});

test("source blade and sheath remain rigid, seated and mirrored through all poses and every existing modular bind", t => {
  const appearances = [selected, ...api.USER_HUNTER_VARIANTS.map(variant => api.selectUserHunterVariant(selected, variant.id))];
  const poses = ["idle", "walk", "run", "jump", "fall", "climb", "extract"], facings = [-1, 1], scales = [.6, 1.7];
  let cases = 0, greatestGap = 0;
  for (const appearance of appearances) for (const pose of poses)
    for (const facing of facings) for (const scale of scales) {
      const frame = api.retargetUserHunterRigFrame(appearance, api.solveHunterRig({ pose, facing, phase: .37,
        speed: 170, extractionProgress: .4, scale, worldX: 211, worldY: -82 }));
      const before = JSON.stringify(frame);
      const assembly = api.goldenAngelScabbardV252(appearance, ["sword"], frame, { activeWeaponId: null });
      const delta = gap(assembly.mouth, assembly.seatedBladeRoot);
      greatestGap = Math.max(greatestGap, delta); assert.ok(delta < 1e-8);
      const blade = gap(assembly.mouth, assembly.seatedBladeTip), depth = gap(assembly.mouth, assembly.innerTip);
      assert.ok(Math.abs(depth / blade - 1.04) < 1e-10, "the complete blade fits the measured internal depth");
      for (const layer of assembly.layers) {
        const m = layer.matrix, expectedScale = (layer.role === "sheath" ? assembly.sheathSourceScale : assembly.swordSourceScale) * scale;
        assert.ok(Math.abs(Math.hypot(m.a, m.b) - expectedScale) < 1e-10);
        assert.ok(Math.abs(Math.hypot(m.c, m.d) - expectedScale) < 1e-10);
        assert.ok(Math.abs(m.a*m.c+m.b*m.d) < 1e-10, "source silhouettes are never sheared or stretched");
        assert.equal(Math.sign(m.a*m.d-m.b*m.c), facing);
        assert.ok(layer.z < 0, "all ordinary anatomy and dread layers occlude the dorsal assembly");
      }
      assert.equal(JSON.stringify(frame), before, "the mounting cannot change anatomy or contacts"); cases++;
    }
  assert.equal(cases, appearances.length * poses.length * facings.length * scales.length);
  t.diagnostic(`${cases} measured rig/pose/scale cases; maximum seating gap ${greatestGap} px`);
});

test("arm rotation cannot drag the back assembly; turning mirrors its source pixels around the rig", () => {
  const base = api.goldenAngelScabbardV252(selected, ["sword"], bind, {});
  const armMoved = api.goldenAngelScabbardV252(selected, ["sword"], api.solveHunterRig({ pose: "idle", facing: 1,
    jointRotations: { armBackUpper: 1.1, armFrontUpper: -.9 } }), {});
  assert.deepEqual(base.layers, armMoved.layers);
  const left = api.goldenAngelScabbardV252(selected, ["sword"], api.solveHunterRig({ pose: "idle", facing: -1 }), {});
  for (let index = 0; index < base.layers.length; index++) for (const point of base.layers[index].clip) {
    const a = api.transformPoint(base.layers[index].matrix, point), b = api.transformPoint(left.layers[index].matrix, point);
    assert.ok(Math.abs(a.x+b.x-256) < 1e-9); assert.ok(Math.abs(a.y-b.y) < 1e-9);
  }
});

test("exact-reference selection survives existing saves and cannot bypass sword ownership", () => {
  for (const wrong of [undefined, "golden-angel-sword", "Golden Angel", "v185-hornhead-life-and-death-dos-ornement-hornhead-fourreau-dorsal-de-l-epee"])
    assert.strictEqual(api.selectGoldenAngelScabbardV252(original.appearance, wrong), original.appearance);
  const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: selected })));
  assert.equal(restored.appearance.producedArsenalSelections.sword, spec.entryId);
  assert.equal(restored.appearance.officialSelectionsV181["dos-ornement"], spec.referenceId);
  assert.deepEqual(restored.inventory, original.inventory); assert.deepEqual(restored.loadout, original.loadout);
  assert.equal(api.goldenAngelScabbardV252(restored.appearance, restored.loadout.weaponIds, bind, {}), null);
  const lockedSave = { ...restored, inventory: { ...restored.inventory,
    unlockedWeaponIds: restored.inventory.unlockedWeaponIds.filter(id => id !== "sword") } };
  const locked = api.equipProducedArsenal(lockedSave, spec.entryId);
  assert.equal(locked.ok, false); assert.equal(locked.failure, "locked"); assert.strictEqual(locked.save, lockedSave);
  const owned = { ...lockedSave, inventory: { ...lockedSave.inventory,
    unlockedWeaponIds: [...lockedSave.inventory.unlockedWeaponIds, "sword"] } };
  const equipped = api.equipProducedArsenal(owned, spec.entryId);
  assert.equal(equipped.ok, true); assert.deepEqual(equipped.save.inventory, owned.inventory);
  assert.ok(api.goldenAngelScabbardV252(equipped.save.appearance, equipped.save.loadout.weaponIds, bind, {}));
  assert.deepEqual(api.normalizeSave(JSON.parse(JSON.stringify(original))).appearance, original.appearance,
    "an old save acquires no selection or inventory from rendering");
});
