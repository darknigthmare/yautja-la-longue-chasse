import { assertProducedArsenalSourceCompositionV329 } from "./helpers/produced-arsenal-sources-v329.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { build, stop } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterClanLeaderTentacleV266";',
  'export * from "./app/game/hunterClanLeaderTentacleV265";',
  'export * from "./app/game/hunterOfficialArsenalReferencesV265";',
  'export { hunterMountedBoneVisible } from "./app/game/hunterMountedPose";',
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
const api = await import(moduleUrl), c = api.CLAN_LEADER_TENTACLE_V265;
const shoulderReferenceIds = [c.leftShoulderReference, c.rightShoulderReference];
const shoulderSpecs = api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265.filter(spec => shoulderReferenceIds.includes(spec.referenceId));
assert.deepEqual(shoulderSpecs.map(spec => spec.referenceId).sort(), [...shoulderReferenceIds].sort());
const references = { left: c.leftReference, right: c.rightReference, "shoulder-left": c.leftShoulderReference, "shoulder-right": c.rightShoulderReference };
const slots = { left: "bras-gauche", right: "bras-droit", "shoulder-left": "epaule-gauche", "shoulder-right": "epaule-droite" };
const choose = (appearance, side) => api.applyHunterOfficialVariantV181(appearance, references[side], c.modelId);
const original = api.defaultSave("2026-12-11T00:00:00.000Z"), master = api.producedArsenalById(c.modelId).visuals[0];
const bind = api.solveHunterRig({ pose: "idle", facing: 1, phase: 0 });

test("V265 connects two exact shoulder references to the original item and seven parts", () => {
  const links = api.hunterOfficialArsenalReferenceLinksV265().filter(link => shoulderReferenceIds.includes(link.referenceId)); assert.equal(links.length, 2);
  const kit = api.modularWeaponKit(c.modelId);
  assert.equal(kit.parts.length, 7); assert.equal(kit.sourceScale, 1);
  assert.equal(kit.includesMount, false); assert.equal(kit.includesHousing, false);
  assert.equal(kit.hiddenSurfaceStatus, "not-visible-in-master");
  for (const link of links) {
    assert.strictEqual(link.entry, api.producedArsenalById(c.modelId)); assert.strictEqual(link.visuals[0], master);
    assert.equal(api.references.find(row => row.id === link.referenceId).sourceUrl, c.sourceUrl);
    assert.equal(link.sourceLinkV260.referenceSourceUrl, c.sourceUrl);
    assert.match(link.sourceLinkV260.note, /logement d’armure absent/);
    assert.equal(link.entry.artStatus, "generated-unvalidated"); assert.equal(link.entry.canonicalFidelity, "not-certified-1-to-1");
  }
  assertProducedArsenalSourceCompositionV329(api);
  const totals = api.hunterCustomizationCoverageTotalsV258();
  assert.equal(totals.referenceCount, 408); assert.equal(totals.arsenalReferenceCount, 73);
  assert.equal(totals.referenceOnlyCount, 224); assert.equal(totals.producedStudyCount, 4); assert.equal(totals.missingArtCount, 220);
});

test("V265 all sixteen transitions select one socket, preserve unrelated references and survive reload", () => {
  for (const from of Object.keys(references)) for (const to of Object.keys(references)) {
    const previous = choose(original.appearance, from), copy = structuredClone(previous);
    const selected = choose(previous, to), restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: selected })));
    assert.deepEqual(previous, copy, "selection never mutates prior appearance");
    for (const [side, reference] of Object.entries(references)) {
      assert.equal(restored.appearance.officialSelectionsV181?.[slots[side]] === reference, side === to);
      assert.equal(api.hunterOfficialArsenalSelectedV251(restored.appearance, api.hunterOfficialArsenalLinksV251(reference)[0]), side === to);
    }
    assert.equal(restored.appearance.clanLeaderTentacleMountV265, to.startsWith("shoulder-") ? to : undefined);
    assert.equal(restored.appearance.clanLeaderTentacleMountV264, to === "right" ? "right" : undefined);
    assert.deepEqual(restored.inventory, original.inventory); assert.deepEqual(restored.loadout, original.loadout);
    if (to !== "right") assert.strictEqual(api.producedArsenalVisualFor(restored.appearance, "whip"), master);
  }
  const unrelated = { ...original.appearance, officialSelectionsV181: { "bras-gauche": "v182-viper-bras-gauche-viper-gauntlet-lame-gauche" } };
  assert.equal(choose(unrelated, "shoulder-right").officialSelectionsV181["bras-gauche"], unrelated.officialSelectionsV181["bras-gauche"]);
});

test("V265 old desired shoulder references never migrate; invalid and conflicting markers fail closed", () => {
  for (const side of ["shoulder-left", "shoulder-right"]) {
    const selected = choose(original.appearance, side), old = { ...selected }; delete old.clanLeaderTentacleMountV265;
    assert.equal(api.normalizeSave({ ...original, appearance: old }).appearance.clanLeaderTentacleMountV265, undefined);
    assert.equal(api.clanLeaderShoulderMountV265(old, master, bind), null);
    assert.strictEqual(api.producedArsenalVisualFor(old, "whip"), master);
    for (const appearance of [{ ...selected, clanLeaderTentacleMountV265: "left" }, { ...selected, clanLeaderTentacleMountV265: true },
      { ...selected, producedArsenalSelections: { whip: "oni-chain-whip-phg" } }, { ...selected, officialSelectionsV181: {} },
      ...Object.keys(references).filter(other => other !== side).map(other => ({ ...selected,
        officialSelectionsV181: { ...selected.officialSelectionsV181, [slots[other]]: references[other] } })),
    ]) assert.equal(api.normalizeSave({ ...original, appearance }).appearance.clanLeaderTentacleMountV265, undefined);
    assert.equal(api.normalizeClanLeaderTentacleMountV265(side, { ...selected, clanLeaderTentacleMountV264: "right" }), undefined);
  }
  const legacyRight = choose(original.appearance, "right"), legacyVisual = api.producedArsenalVisualFor(legacyRight, "whip");
  assert.strictEqual(api.producedArsenalVisualFor(api.normalizeSave({ ...original, appearance: legacyRight }).appearance, "whip"), legacyVisual);
});

test("V265 source edition, side, geometry and original registration are mandatory", () => {
  const appearance = choose(original.appearance, "shoulder-left"), entry = api.producedArsenalById(c.modelId);
  for (const spec of shoulderSpecs) {
    for (const delta of [{ assetSha256: "0".repeat(64) }, { referenceSourceUrl: "https://example.invalid" },
      { assetSourceUrl: "https://example.invalid" }, { sourceReferenceId: "another-edition" }, { modelId: "oni-chain-whip-phg" },
      { slot: spec.slot === "epaule-gauche" ? "epaule-droite" : "epaule-gauche" }, { referenceId: c.leftReference },
      { placement: { ...spec.placement, registration: { ...spec.placement.registration, flipX: true } } },
    ]) assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265(api.PRODUCED_ARSENAL, [{ ...spec, ...delta }]), []);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265([entry, entry], [spec]), []);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265([entry], [spec, spec]), []);
  }
  for (const delta of [{ sha256: "0".repeat(64) }, { id: "other" }, { bounds: { ...master.bounds, width: 1400 } },
    { pivot: { x: 80, y: 580 } }, { muzzle: { x: 100, y: 100 } }, { bytes: 42 },
    { registration: { ...master.registration, flipX: true } }, { registration: { ...master.registration, wristSide: "right" } },
    { registration: { ...master.registration, anchor: "shoulder-cannon" } }, { registration: { ...master.registration, longSideRigPx: 300 } },
  ]) assert.equal(api.clanLeaderShoulderMountV265(appearance, { ...master, ...delta }, bind), null);
  assert.strictEqual(api.applyHunterOfficialVariantV181(original.appearance, c.leftShoulderReference, "oni-chain-whip-phg"), original.appearance);
});

test("V265 sockets follow the retargeted torso, ignore arm rotation, and preserve native source scale on eight bodies", t => {
  let cases = 0;
  for (const body of ["classic", "elder", "super", "feral", "huntress", "young", "hornhead-life-and-death", "spiked-tail-kenner"])
    for (const side of ["shoulder-left", "shoulder-right"]) for (const pose of ["idle", "walk", "climb"])
      for (const facing of [-1, 1]) for (const phase of [.07, .42]) {
        const anatomy = body.includes("-") ? api.applyHunterMorphologyProfileV185(original.appearance, body) : { ...original.appearance, bodyMorphId: body };
        const appearance = choose(anatomy, side), frame = api.solveHunterRig({ pose, facing, phase });
        const target = api.retargetUserHunterRigFrame(appearance, frame), mount = api.clanLeaderShoulderMountV265(appearance, master, target);
        assert.ok(mount); assert.equal(mount.ownerBone, side === "shoulder-left" ? "armFrontUpper" : "armBackUpper");
        assert.equal(mount.renderBone, "torso"); assert.equal(mount.z, 35);
        const layers = api.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: ["whip"],
          inspectionHideEquipmentV260: true, inspectionKeepClanTentacleV265: true }, frame, true);
        const chain = layers.filter(layer => layer.tentacleV266); assert.equal(chain.length, 1);
        const point = api.transformPoint(chain[0].matrix, master.pivot);
        assert.ok(Math.hypot(point.x - mount.socket.x, point.y - mount.socket.y) < 1e-9);
        const scale = master.registration.longSideRigPx / Math.max(master.bounds.width, master.bounds.height);
        assert.ok(Math.abs(Math.hypot(chain[0].matrix.a, chain[0].matrix.b) - scale) < 1e-9);
        assert.ok(Math.abs(mount.registration.a * mount.registration.d - mount.registration.b * mount.registration.c - 1) < 1e-12);
        assert.deepEqual(api.mountedHunterCarryLayers(appearance, ["whip", "whip"], target), []);
        assert.equal(["near", "far", "grip"].filter(pass => api.hunterMountedBoneVisible(mount.ownerBone, pass)).length, 1);
        assert.ok(layers.every(layer => layer.tentacleV266 || layer.userPartSlot || layer.id.startsWith("body-") || layer.id.startsWith("dread-")));
        const rotated = structuredClone(target);
        for (const bone of ["armFrontUpper", "armBackUpper", "armFrontLower", "armBackLower"]) {
          Object.assign(rotated.localMatrices[bone], { a: 0, b: 1, c: -1, d: 0 });
          Object.assign(rotated.bones[bone], { a: 0, b: 1, c: -1, d: 0 });
        }
        assert.deepEqual(api.clanLeaderShoulderMountV265(appearance, master, rotated), mount, "arm aim/bend cannot turn a collar socket");
        cases++;
      }
  t.diagnostic(`${cases} actual traversal registrations across two sockets, eight anatomies, three poses, two facings and two phases`);
});

test("V265 shoulder selection grants no weapon, bypasses no capacity gate and is invisible when unequipped", () => {
  for (const side of ["shoulder-left", "shoulder-right"]) {
    const appearance = choose(original.appearance, side), locked = { ...original, appearance,
      inventory: { ...original.inventory, unlockedWeaponIds: original.inventory.unlockedWeaponIds.filter(id => id !== "whip") } };
    const rejected = api.equipProducedArsenal(locked, c.modelId); assert.equal(rejected.failure, "locked"); assert.strictEqual(rejected.save, locked);
    const owned = { ...locked, inventory: { ...locked.inventory, unlockedWeaponIds: [...locked.inventory.unlockedWeaponIds, "whip"],
      armorUpgrades: { ...locked.inventory.armorUpgrades, [locked.loadout.armorId]: 100 } } };
    const equipped = api.equipProducedArsenal(owned, c.modelId); assert.equal(equipped.ok, true);
    assert.equal(equipped.save.appearance.clanLeaderTentacleMountV265, side); assert.deepEqual(equipped.save.inventory, owned.inventory);
    const overloaded = { ...owned, inventory: { ...owned.inventory, armorUpgrades: { [owned.loadout.armorId]: -100 } } };
    assert.equal(api.equipProducedArsenal(overloaded, c.modelId).failure, "capacity-exceeded");
    assert.equal(api.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: [] }, bind).some(layer => layer.tentacleV266), false);
    assert.equal(api.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: ["whip"], inspectionHideEquipmentV260: true }, bind).some(layer => layer.tentacleV266), false);
  }
});

test("V265 both shoulders draw seven parts or one complete master, in exactly one mounted pass", async () => {
  const kit = api.modularWeaponKit(master.id), oldImage = globalThis.Image;
  try {
    for (const side of ["shoulder-left", "shoulder-right"]) for (const blocked of [null, kit.parts.at(-1).src]) {
      const isolated = await import(moduleUrl + `#${side}-${blocked ? "missing-tip" : "complete"}`);
      globalThis.Image = class {
        naturalWidth = 1; naturalHeight = 1;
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
      for (const pass of ["far", "near", "grip"]) isolated.drawTraversalAvatarV246(context,
        { appearance: choose(original.appearance, side), armorId: "scout", weaponIds: ["whip"] }, bind, true, pass);
      assert.equal(draws.filter(src => src?.includes("/modular-weapons/clan-leader-tentacle-neca/")).length, blocked ? 0 : 7);
      assert.equal(draws.filter(src => src === master.src).length, blocked ? 1 : 0);
    }
  } finally { if (oldImage === undefined) delete globalThis.Image; else globalThis.Image = oldImage; }
});
