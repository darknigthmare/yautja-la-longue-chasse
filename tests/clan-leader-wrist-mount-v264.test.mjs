import { assertProducedArsenalSourceCompositionV329 } from "./helpers/produced-arsenal-sources-v329.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build, stop } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterClanLeaderTentacleV266";',
  'export * from "./app/game/hunterOfficialArsenalReferencesV264";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export * from "./app/game/hunterRig";',
  'export * from "./app/game/hunterMountedCarry";',
  'export * from "./app/game/homeworldTraversalAvatarV246";',
  'export { modularWeaponKit } from "./app/game/modularWeapons";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { retargetUserHunterRigFrame } from "./app/game/userHunterVariants";',
  'export { hunterCustomizationCoverageTotalsV258 } from "./app/game/hunterCustomizationCoverageV249";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
stop();
const moduleUrl = "data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64");
const api = await import(moduleUrl), c = api.CLAN_LEADER_TENTACLE_V264;
const choose = (appearance, side) => api.applyHunterOfficialVariantV181(appearance, side === "right" ? c.rightReference : c.leftReference, c.modelId);
const original = api.defaultSave("2026-12-11T00:00:00.000Z"), master = api.producedArsenalById(c.modelId).visuals[0];
const bind = api.solveHunterRig({ pose: "idle", facing: 1, phase: 0 });

test("V264 connects one exact NECA wrist socket and adds no physical model or art asset", () => {
  const links = api.hunterOfficialArsenalReferenceLinksV264().filter(link => link.referenceId === c.rightReference); assert.equal(links.length, 1);
  assert.equal(links[0].referenceId, c.rightReference); assert.strictEqual(links[0].entry, api.producedArsenalById(c.modelId));
  assert.equal(links[0].visuals[0].registration.wristSide, "right");
  assert.equal(api.references.find(row => row.id === c.rightReference).sourceUrl, c.sourceUrl);
  assert.equal(links[0].sourceLinkV260.referenceSourceUrl, c.sourceUrl);
  assert.equal(links[0].entry.artStatus, "generated-unvalidated"); assert.equal(links[0].entry.canonicalFidelity, "not-certified-1-to-1");
  assertProducedArsenalSourceCompositionV329(api);
  assert.deepEqual(api.hunterCustomizationCoverageTotalsV258(), { referenceCount: 408, runtimeModuleCount: 72,
    modularReferenceCount: 6, arsenalReferenceCount: 73, accessoryReferenceCount: 5, tintStudyCount: 13,
    materialStudyCount: 15, referenceOnlyCount: 224, producedStudyCount: 4, missingArtCount: 220 });
  for (const id of ["v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche",
    "v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite"])
    assert.equal(links.some(link => link.referenceId === id), false, "the historical V264 wrist adapter itself does not provide shoulder attachments");
});

test("V264 left/right choices persist exclusively and preserve old saves, unrelated references and inventory", () => {
  const left = choose(original.appearance, "left"), leftBefore = structuredClone(left);
  const right = choose(left, "right"), restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: right })));
  assert.equal(restored.appearance.clanLeaderTentacleMountV264, "right");
  assert.equal(restored.appearance.officialSelectionsV181["bras-droit"], c.rightReference);
  assert.notEqual(restored.appearance.officialSelectionsV181["bras-gauche"], c.leftReference);
  const restoredLeft = choose(restored.appearance, "left");
  assert.equal(restoredLeft.clanLeaderTentacleMountV264, undefined);
  assert.notEqual(restoredLeft.officialSelectionsV181["bras-droit"], c.rightReference);
  assert.strictEqual(api.producedArsenalVisualFor(restoredLeft, "whip"), master, "left returns the exact historical object and registration");
  assert.deepEqual(left, leftBefore, "selectors do not mutate the prior choice");
  assert.deepEqual(restored.inventory, original.inventory); assert.deepEqual(restored.loadout, original.loadout);
  const leftLink = api.hunterOfficialArsenalLinksV251(c.leftReference)[0], rightLink = api.hunterOfficialArsenalLinksV251(c.rightReference)[0];
  assert.equal(api.hunterOfficialArsenalSelectedV251(right, rightLink), true); assert.equal(api.hunterOfficialArsenalSelectedV251(right, leftLink), false);
  assert.equal(api.hunterOfficialArsenalSelectedV251(restoredLeft, rightLink), false); assert.equal(api.hunterOfficialArsenalSelectedV251(restoredLeft, leftLink), true);
  const unrelated = { ...left, officialSelectionsV181: { ...left.officialSelectionsV181,
    "bras-gauche": "v182-viper-bras-gauche-viper-gauntlet-lame-gauche" } };
  assert.equal(choose(unrelated, "right").officialSelectionsV181["bras-gauche"], unrelated.officialSelectionsV181["bras-gauche"]);
  const oldSave = { ...right }; delete oldSave.clanLeaderTentacleMountV264;
  assert.strictEqual(api.producedArsenalVisualFor(oldSave, "whip"), master, "a formerly unsupported reference is still only a wish in V263 saves");
  assert.equal(api.normalizeSave({ ...original, appearance: oldSave }).appearance.clanLeaderTentacleMountV264, undefined);
});

test("V264 invalid mounts, incorrect sources, foreign models and conflicting references fail closed", () => {
  const right = choose(original.appearance, "right"), spec = api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264.find(row => row.referenceId === c.rightReference);
  for (const appearance of [
    { ...right, clanLeaderTentacleMountV264: "left" }, { ...right, clanLeaderTentacleMountV264: true },
    { ...right, clanLeaderTentacleMountV264: "RIGHT" }, { ...right, officialSelectionsV181: {} },
    { ...right, officialSelectionsV181: { ...right.officialSelectionsV181, "bras-gauche": c.leftReference } },
    { ...right, producedArsenalSelections: { whip: "oni-chain-whip-phg" } },
  ]) assert.equal(api.normalizeSave({ ...original, appearance }).appearance.clanLeaderTentacleMountV264, undefined);
  for (const delta of [{ assetSha256: "0".repeat(64) }, { referenceSourceUrl: "https://example.invalid" },
    { assetSourceUrl: "https://example.invalid" }, { sourceReferenceId: "different-edition" }, { slot: "epaule-droite" },
    { referenceId: c.leftReference }, { modelId: "oni-chain-whip-phg" },
    { placement: { ...spec.placement, registration: { ...spec.placement.registration, flipX: true } } },
    { placement: { ...spec.placement, registration: { ...spec.placement.registration, wristSide: "right" } } },
  ]) assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264(api.PRODUCED_ARSENAL, [{ ...spec, ...delta }]), []);
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264([api.producedArsenalById(c.modelId), api.producedArsenalById(c.modelId)]), []);
  for (const delta of [{ id: "other" }, { sha256: "0".repeat(64) },
    { registration: { ...master.registration, longSideRigPx: 300 } }, { registration: { ...master.registration, flipX: true } },
    { registration: { ...master.registration, rotationDegrees: 30 } },
  ]) assert.equal(api.clanLeaderRightWristVisualV264({ ...master, ...delta }), null);
  assert.strictEqual(api.applyHunterOfficialVariantV181(original.appearance, c.rightReference, "oni-chain-whip-phg"), original.appearance);
});

test("V264 a socket choice does not grant the whip, change its cost, or bypass capacity", () => {
  const appearance = choose(original.appearance, "right");
  const locked = { ...original, appearance, inventory: { ...original.inventory,
    unlockedWeaponIds: original.inventory.unlockedWeaponIds.filter(id => id !== "whip") } };
  const rejected = api.equipProducedArsenal(locked, c.modelId); assert.equal(rejected.failure, "locked"); assert.strictEqual(rejected.save, locked);
  const owned = { ...locked, inventory: { ...locked.inventory, unlockedWeaponIds: [...locked.inventory.unlockedWeaponIds, "whip"],
    armorUpgrades: { ...locked.inventory.armorUpgrades, [locked.loadout.armorId]: 100 } } };
  const equipped = api.equipProducedArsenal(owned, c.modelId); assert.equal(equipped.ok, true);
  assert.deepEqual(equipped.save.inventory, owned.inventory); assert.equal(equipped.save.appearance.clanLeaderTentacleMountV264, "right");
  assert.deepEqual(equipped.save.loadout.weaponIds, ["wristblades", "whip"]);
  const overloaded = { ...owned, inventory: { ...owned.inventory, armorUpgrades: { [owned.loadout.armorId]: -100 } } };
  const capacity = api.equipProducedArsenal(overloaded, c.modelId); assert.equal(capacity.failure, "capacity-exceeded"); assert.strictEqual(capacity.save, overloaded);
});

test("V264 rigid socket adaptation preserves scale, source handedness and old left attachments on eight anatomies", t => {
  let cases = 0;
  const fit = api.producedArsenalRigPlacement(master).sourceToRig;
  for (const body of ["classic", "elder", "super", "feral", "huntress", "young", "hornhead-life-and-death", "spiked-tail-kenner"])
    for (const pose of ["idle", "walk", "climb"]) for (const facing of [-1, 1]) for (const phase of [.07, .42]) {
      const anatomy = body.includes("-") ? api.applyHunterMorphologyProfileV185(original.appearance, body) : { ...original.appearance, bodyMorphId: body };
      const appearance = choose(anatomy, "right"), visual = api.producedArsenalVisualFor(appearance, "whip");
      const frame = api.solveHunterRig({ pose, facing, phase }), target = api.retargetUserHunterRigFrame(appearance, frame);
      const rightFit = api.producedArsenalRigPlacement(visual).sourceToRig;
      assert.ok(Math.abs(Math.hypot(rightFit.a, rightFit.b) - Math.hypot(fit.a, fit.b)) < 1e-12);
      assert.ok(rightFit.a * rightFit.d - rightFit.b * rightFit.c > 0, "rig attachment rotates native pixels without mirroring");
      assert.equal(visual.registration.flipX, undefined); assert.equal(visual.registration.longSideRigPx, master.registration.longSideRigPx);
      assert.equal(api.producedArsenalWristOwnerV264(visual), "armBackLower");
      const layers = api.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: ["whip"] }, frame, true);
      const wrist = layers.filter(layer => layer.tentacleV266); assert.equal(wrist.length, 1); assert.equal(wrist[0].bone, "armBackLower");
      const root = api.transformPoint(wrist[0].matrix, visual.pivot);
      const socket = api.transformPoint(api.relativeBoneMatrix(target, bind, "armBackLower"), visual.registration.rigPivot);
      assert.ok(Math.hypot(root.x - socket.x, root.y - socket.y) < 1e-9);
      assert.deepEqual(api.mountedHunterCarryLayers(appearance, ["whip"], target), [], "right wrist does not duplicate its same item on the back");
      const left = choose(appearance, "left"); assert.strictEqual(api.producedArsenalVisualFor(left, "whip"), master);
      assert.equal(api.mountedHunterCarryLayers(left, ["whip"], target).length, 1, "historical V263 carry stays unchanged");
      assert.equal(api.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: [] }, frame).some(layer => layer.tentacleV266), false);
      assert.equal(api.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: ["whip"], inspectionHideEquipmentV260: true }, frame).some(layer => layer.tentacleV266), false);
      cases++;
    }
  t.diagnostic(`${cases} actual traversal layer registrations, same source scale, no reflected master, no unequipped or dorsal duplicate`);
});

test("V264 uses all seven existing native parts with unchanged bytes and dimensions", async () => {
  const kit = api.modularWeaponKit(master.id); assert.equal(kit.parts.length, 7); assert.equal(kit.masterSha256, c.sha256);
  for (const source of [master, ...kit.parts]) {
    const bytes = readPublicAssetV252(root, source.src); assert.ok(bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), source.sha256); assert.equal(bytes.length, source.bytes);
    const info = await sharp(bytes).metadata(); assert.equal(info.width, source.width ?? source.sourceRect.width);
    assert.equal(info.height, source.height ?? source.sourceRect.height); assert.equal(info.hasAlpha, true);
  }
  const right = api.producedArsenalVisualFor(choose(original.appearance, "right"), "whip");
  for (const key of ["id", "src", "sha256", "bytes", "width", "height", "pivot", "bounds", "referenceIds", "sourceUrls"])
    assert.deepEqual(right[key], master[key], key);
});

test("V264 real traversal painter draws a complete kit or the complete master when a part is unavailable", async () => {
  const kit = api.modularWeaponKit(master.id), originalImage = globalThis.Image;
  try {
    for (const blocked of [null, kit.parts.at(-1).src]) {
      const isolated = await import(moduleUrl + (blocked ? "#missing-tip" : "#complete-chain"));
      globalThis.Image = class {
        naturalWidth = 1; naturalHeight = 1; decoding = "";
        set src(value) {
          this._src = value;
          // The production atomic assembly validates every decoded native size.
          // A 1x1 stand-in represents a corrupt piece, not a loaded tentacle.
          const part = kit.parts.find(part => part.src === value);
          this.naturalWidth = part?.sourceRect.width ?? (value === master.src ? master.width : 1);
          this.naturalHeight = part?.sourceRect.height ?? (value === master.src ? master.height : 1);
          if (value === blocked) { this.naturalWidth = 0; this.onerror?.(); } else this.onload?.();
        }
        get src() { return this._src; }
      };
      const draws = [], context = new Proxy({ globalAlpha: 1, drawImage(image) { draws.push(image.src); } },
        { get(target, key) { return target[key] ?? (() => {}); } });
      const appearance = choose(original.appearance, "right");
      const state = isolated.drawTraversalAvatarV246(context, { appearance, armorId: "scout", weaponIds: ["whip"] }, bind, true);
      assert.equal(state.ready, state.selected);
      const parts = draws.filter(src => src?.includes("/modular-weapons/clan-leader-tentacle-neca/"));
      assert.equal(parts.length, blocked ? 0 : 7, "a decode failure never renders a broken partial chain");
      assert.equal(draws.filter(src => src === master.src).length, blocked ? 1 : 0, "the complete native master remains the only fallback");
    }
  } finally { if (originalImage === undefined) delete globalThis.Image; else globalThis.Image = originalImage; }
});
