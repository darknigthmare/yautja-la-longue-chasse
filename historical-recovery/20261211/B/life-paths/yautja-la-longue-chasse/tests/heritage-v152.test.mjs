import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

// Real modules (save, heritage rules, campaign slots, panel); nothing is mocked.
const source = homeworldSceneSsrV78();
const { defaultSave, normalizeSave, parseSaveImport, exportSave, replaceSaveWithStatus, writeSaveWithStatus } = source.load("app/game/save.ts");
const H = source.load("app/game/systems/heritageV152.ts");
const PANEL = "app/game/HeritagePanelV152.tsx";
const compiled = await build({ stdin: { contents: `
export * from "./app/game/systems/campaignSlots";
export {defaultSave, SAVE_STORAGE_KEY} from "./app/game/save";
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const S = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64"));
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { async request(_n, _o, callback) { return callback({ name: "lock" }); } } } });

const owner = "2026-11-19T09:00:00.000Z", now = "2026-11-19T10:00:00.000Z";
function elder(createdAt = owner) {
  const save = defaultSave(createdAt);
  save.profile = { ...save.profile, hunterName: "Kha’ra", honor: 1900, rankId: "elder" };
  save.appearance = { ...save.appearance, biomaskId: "wolf" };
  return save;
}
function sealed(createdAt = owner, weaponId = "combistick") {
  const save = elder(createdAt);
  const r = H.sealHeritageTestamentV152(save, { trigger: "elder-retirement", weaponId }, now);
  assert.equal(r.ok, true, r.reason);
  return { ...save, heritageV152: r.state };
}
function store(entries = []) {
  const values = new Map(entries);
  return { values, getItem: k => values.get(k) ?? null, setItem: (k, v) => { values.set(k, v); }, removeItem: k => { values.delete(k); } };
}

test("sources : bonus et déclencheurs tels que la bible les fixe ; seul le déclencheur proposé est jouable", () => {
  assert.equal(H.HERITAGE_BONUS_HONOR_V152, 100);
  const reachable = H.HERITAGE_TRIGGERS_V152.filter(t => t.reachable).map(t => [t.id, t.origin]);
  assert.deepEqual(reachable, [["elder-retirement", "proposé"]]);
  const bb = H.HERITAGE_TRIGGERS_V152.find(t => t.id === "bad-blood-e2");
  assert.equal(bb.transmitsMask, false);
});

test("sceller : Elder requis, arme possédée, masque porté, une seule fois", () => {
  const young = { ...elder(), profile: { ...elder().profile, honor: 300, rankId: "blooded" } };
  assert.equal(H.sealHeritageTestamentV152(young, { trigger: "elder-retirement", weaponId: "combistick" }, now).ok, false);
  assert.equal(H.sealHeritageTestamentV152(elder(), { trigger: "elder-retirement", weaponId: "smart-disc" }, now).ok, false, "arme non possédée");
  assert.equal(H.sealHeritageTestamentV152(elder(), { trigger: "hardcore-death", weaponId: "combistick" }, now).ok, false, "déclencheur absent du jeu");
  const s = sealed();
  assert.equal(s.heritageV152.testament.maskId, "wolf");
  assert.equal(s.heritageV152.testament.legend.honor, 1900);
  const again = H.sealHeritageTestamentV152(s, { trigger: "elder-retirement", weaponId: "plasma-caster" }, now);
  assert.equal(again.ok, false);
});

test("boucle complète : sceller et prendre sa retraite dans la partie 1, créer l’héritier dans la partie 2, déplacer l’original, refuser une seconde réception", async () => {
  const live = sealed();
  const retirement = source.load("app/game/systems/lifePathsV1.ts").actLifePathV1(live, { type: "retire", acknowledge: true, expectedRevision: 0 }, now);
  assert.equal(retirement.ok, true, retirement.message);
  const ancestor = { ...live, lifePathsV1: retirement.state };
  const s = store([[S.SAVE_STORAGE_KEY, JSON.stringify(ancestor)]]);
  const migrated = await S.migrateLegacyCampaignSlot(s);
  assert.equal(migrated.ok, true, migrated.message);
  const offers = S.loadCampaignSlots(s).heritageOffers;
  assert.equal(offers.length, 1);
  assert.equal(offers[0].claimed, false);
  assert.equal(offers[0].hunterName, "Kha’ra");

  const created = await S.createHeirCampaignSlot(2, "Descendant", migrated.slotId, s);
  assert.equal(created.ok, true, created.message);
  const doc = JSON.parse(s.getItem(S.campaignSlotStorageKey(2)));
  const heir = doc.checkpoints[0].archive.campaign;
  assert.equal(heir.profile.honor, 100);
  assert.equal(heir.profile.rankId, "young-blood", "aucun rang n’est donné");
  const inh = heir.heritageV152.inheritance;
  assert.equal(inh.testament.id, H.testamentIdV152(owner));
  assert.equal(inh.weapon.locationId, "archives-des-lignees");
  assert.equal(inh.weapon.ownerId, heir.createdAt);
  // Le legs source n'est pas modifié.
  assert.deepEqual(JSON.parse(s.getItem(S.SAVE_STORAGE_KEY)).heritageV152, ancestor.heritageV152);

  // Double transmission refusée, sans écriture.
  assert.equal(S.loadCampaignSlots(s).heritageOffers[0].claimed, true);
  const before = s.getItem(S.campaignSlotStorageKey(3));
  const twice = await S.createHeirCampaignSlot(3, "Second", migrated.slotId, s);
  assert.equal(twice.ok, false);
  assert.match(twice.message, /déjà été reçu/);
  assert.equal(s.getItem(S.campaignSlotStorageKey(3)), before);

  // L'original légué : rang Blooded requis (proposé), un seul emplacement.
  assert.equal(H.moveHeritageWeaponV152(heir, "porte-par-heritier").ok, false);
  const blooded = { ...heir, profile: { ...heir.profile, honor: 260, rankId: "blooded" } };
  const taken = H.moveHeritageWeaponV152(blooded, "porte-par-heritier");
  assert.equal(taken.ok, true, taken.reason);
  assert.equal(taken.state.inheritance.weapon.locationId, "porte-par-heritier");
  const carried = { ...blooded, heritageV152: taken.state };
  assert.equal(H.moveHeritageWeaponV152(carried, "porte-par-heritier").ok, false);
  // Re-normaliser ne redonne jamais le bonus.
  assert.equal(normalizeSave(carried).profile.honor, 260);
});

test("une partie déjà jouée ou le propriétaire du legs ne reçoit pas l’héritage", () => {
  const testament = sealed().heritageV152.testament;
  const played = defaultSave("2026-11-20T00:00:00.000Z"); played.profile.honor = 40;
  assert.equal(H.receiveHeritageV152(played, testament, new Set(), now).ok, false);
  assert.equal(H.receiveHeritageV152(defaultSave(owner), testament, new Set(), now).ok, false);
  assert.equal(H.receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), testament, new Set([testament.id]), now).ok, false);
});

test("sauvegarde : forme inchangée sans héritage, aller-retour exact, version future et legs copié refusés", () => {
  const plain = defaultSave(owner);
  assert.equal(Object.hasOwn(normalizeSave(plain), "heritageV152"), false);
  const s = sealed();
  const parsed = parseSaveImport(exportSave(s));
  assert.ok(parsed.save, parsed.failure);
  assert.deepEqual(parsed.save.heritageV152, s.heritageV152);
  const heir = H.receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), s.heritageV152.testament, new Set(), now).save;
  const heirParsed = parseSaveImport(exportSave(heir));
  assert.deepEqual(heirParsed.save.heritageV152, heir.heritageV152);
  assert.equal(heirParsed.save.profile.honor, 100);
  assert.equal(parseSaveImport(JSON.stringify({ ...plain, heritageV152: { version: 2 } })).failure, "future-version");
  // Un legs scellé recopié dans une autre partie ne correspond pas à son propriétaire.
  assert.equal(parseSaveImport(JSON.stringify({ ...defaultSave("2026-11-21T00:00:00.000Z"), heritageV152: s.heritageV152 })).failure, "invalid-save");
});

test("panneau SSR : niche de l’ancêtre, arme aux Archives, legs scellé", () => {
  const onAction = () => ({ ok: true, message: "" });
  const heir = H.receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), sealed().heritageV152.testament, new Set(), now).save;
  const html = source.render(PANEL, { save: heir, disabled: false, onAction });
  assert.match(html, /Descendant de <strong>Kha’ra<\/strong>/);
  assert.match(html, /data-heritage-mask="wolf"/);
  assert.match(html, /data-heritage-weapon-location="archives-des-lignees"/);
  assert.match(html, /Rang Blooded requis/);
  const open = source.render(PANEL, { save: elder(), disabled: false, onAction });
  assert.match(open, /data-heritage-testament="open"/);
  assert.match(open, /data-heritage-prepare/);
  const done = source.render(PANEL, { save: sealed(), disabled: false, onAction });
  assert.match(done, /data-heritage-sealed/);
  const future = source.render(PANEL, { save: { ...elder(), heritageV152: { version: 9 } }, disabled: false, onAction });
  assert.match(future, /version plus récente/);
});

test("lineage records the actual trophy site and advances only at the next post with matching evidence", () => {
  const ancestor = elder();
  ancestor.trophies.push(
    { missionId: "swamp-hydra", definitionId: "trophy-hydra", targetName: "Ancienne trace", claimedAt: owner },
    { missionId: "jungle-vey", definitionId: "trophy-vey", targetName: "Commandante Vey", claimedAt: now },
    { missionId: "desert-sandmaw", definitionId: "trophy-sandmaw", targetName: "Date future", claimedAt: "2026-11-30T00:00:00.000Z" },
  );
  const sealedState = H.sealHeritageTestamentV152(ancestor, { trigger: "elder-retirement", weaponId: "combistick" }, now);
  assert.equal(sealedState.ok, true);
  assert.deepEqual(sealedState.state.testament.provenance, {
    missionId: "jungle-vey", definitionId: "trophy-vey", targetName: "Commandante Vey",
  });
  const inherited = H.receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), sealedState.state.testament, new Set(), now);
  assert.equal(inherited.ok, true);
  const storage = store();
  const slot = "lineage-archive";
  const initial = replaceSaveWithStatus(inherited.save, storage, slot);
  assert.equal(initial.persisted, true, initial.failure);
  let heir = initial.save;
  assert.equal(H.advanceHeritageLineageV152(heir, { post: "niche", position: 90, answer: "wolf" }).ok, false);
  assert.equal(H.advanceHeritageLineageV152(heir, { post: "catalogue", position: 450, answer: "jungle-vey" }).ok, false);
  assert.equal(H.advanceHeritageLineageV152(heir, { post: "niche", position: 205, answer: "clan-seal" }).ok, false);
  for (const [index, [post, position, answer]] of [
    ["niche", 205, "wolf"], ["catalogue", 450, "jungle-vey"], ["archivist", 695, "file-evidence"],
  ].entries()) {
    const inquiry = H.heritageLineageInquiryV152(heir.heritageV152.inheritance);
    assert.equal(inquiry.id, post);
    if (post === "catalogue") assert.match(inquiry.observation, /Commandante Vey.*Oseris-IV/);
    if (post === "archivist") assert.match(inquiry.observation, /Descendant de Kha’ra/);
    const result = H.advanceHeritageLineageV152(heir, { post, position, answer });
    assert.equal(result.ok, true, result.reason);
    const written = writeSaveWithStatus({ ...heir, heritageV152: result.state }, storage, slot);
    assert.equal(written.persisted, true, written.failure);
    heir = parseSaveImport(storage.getItem(slot)).save;
    assert.equal(heir.heritageV152.inheritance.lineageCompleted, index + 1);
    assert.equal(heir.profile.honor, 100);
    assert.equal(heir.trophies.length, 0);
    assert.equal(H.advanceHeritageLineageV152(heir, { post, position, answer }).ok, false);
  }
  assert.equal(H.heritageLineageInquiryV152(heir.heritageV152.inheritance), null);
  assert.equal(writeSaveWithStatus(inherited.save, storage, slot).failure, "save-conflict");
});

test("old testaments have a playable unknown-provenance branch and invalid lineage progress is rejected", () => {
  const testament = sealed().heritageV152.testament;
  const heir = H.receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), testament, new Set(), now).save;
  const first = H.advanceHeritageLineageV152(heir, { post: "niche", position: 205, answer: "wolf" });
  assert.equal(first.ok, true);
  assert.equal(H.heritageLineageInquiryV152(first.state.inheritance).expected, "unattested");
  heir.heritageV152 = first.state;
  const second = H.advanceHeritageLineageV152(heir, { post: "catalogue", position: 450, answer: "unattested" });
  assert.equal(second.ok, true);
  heir.heritageV152 = second.state;
  assert.equal(H.advanceHeritageLineageV152(heir, { post: "archivist", position: 695, answer: "file-evidence" }).ok, true);
  heir.heritageV152.inheritance.lineageCompleted = 4;
  assert.equal(parseSaveImport(JSON.stringify(heir)).failure, "invalid-save");
});

test("field visit follows the sealed trophy to its terrain before the archivist can file it", () => {
  const ancestor = elder();
  ancestor.trophies.push({ missionId: "jungle-vey", definitionId: "trophy-vey", targetName: "Commandante Vey", claimedAt: now });
  const seal = H.sealHeritageTestamentV152(ancestor, { trigger: "elder-retirement", weaponId: "combistick" }, now);
  assert.equal(seal.ok, true, seal.reason);
  const received = H.receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), seal.state.testament, new Set(), now);
  assert.equal(received.ok, true, received.reason);
  let heir = received.save;
  const reading = { missionId: "jungle-vey", definitionId: "trophy-vey" };
  const fileProof = { post: "archivist", position: 695, answer: "file-field-proof" };
  assert.equal(H.heritageFieldRouteV152(heir.heritageV152.inheritance), null);
  assert.equal(H.recordHeritageFieldV152(heir, reading).ok, false);

  for (const [post, position, answer] of [
    ["niche", 205, "wolf"], ["catalogue", 450, "jungle-vey"], ["archivist", 695, "file-evidence"],
  ]) {
    const result = H.advanceHeritageLineageV152(heir, { post, position, answer });
    assert.equal(result.ok, true, result.reason);
    heir = { ...heir, heritageV152: result.state };
  }
  const storage = store();
  const slot = "lineage-terrain";
  const initial = replaceSaveWithStatus(heir, storage, slot);
  assert.equal(initial.persisted, true, initial.failure);
  heir = initial.save;
  assert.equal(H.heritageFieldRouteV152(heir.heritageV152.inheritance)?.planetName, "Oseris-IV");
  assert.equal(H.heritageFieldRouteV152(heir.heritageV152.inheritance)?.stage, "travel");
  assert.equal(H.advanceHeritageLineageV152(heir, fileProof).ok, false);
  assert.equal(H.recordHeritageFieldV152(heir, { ...reading, missionId: "ice-cryostalker" }).ok, false);
  assert.equal(H.recordHeritageFieldV152(heir, { ...reading, definitionId: "unused-art" }).ok, false);

  const observed = H.recordHeritageFieldV152(heir, reading);
  assert.equal(observed.ok, true, observed.reason);
  const skip = structuredClone(observed.state);
  skip.inheritance.lineageField.stage = "filed";
  assert.equal(writeSaveWithStatus({ ...heir, heritageV152: skip }, storage, slot).failure, "save-conflict");
  const saved = writeSaveWithStatus({ ...heir, heritageV152: observed.state }, storage, slot);
  assert.equal(saved.persisted, true, saved.failure);
  const imported = parseSaveImport(storage.getItem(slot));
  assert.equal(imported.failure, null);
  const resumed = imported.save;
  assert.equal(H.heritageLineageInquiryV152(resumed.heritageV152.inheritance)?.expected, "file-field-proof");
  assert.equal(H.recordHeritageFieldV152(resumed, reading).ok, false);
  assert.equal(H.advanceHeritageLineageV152(resumed, { ...fileProof, position: 205 }).ok, false);
  assert.equal(H.advanceHeritageLineageV152(resumed, { ...fileProof, answer: "claimed-trophy" }).ok, false);
  const forged = structuredClone(resumed);
  forged.heritageV152.inheritance.lineageField.missionId = "ice-cryostalker";
  assert.equal(parseSaveImport(JSON.stringify(forged)).failure, "invalid-save");

  const filed = H.advanceHeritageLineageV152(resumed, fileProof);
  assert.equal(filed.ok, true, filed.reason);
  const completed = writeSaveWithStatus({ ...resumed, heritageV152: filed.state }, storage, slot);
  assert.equal(completed.persisted, true, completed.failure);
  const finish = parseSaveImport(exportSave(completed.save)).save;
  assert.deepEqual(finish.heritageV152.inheritance.lineageField, { ...reading, stage: "filed" });
  assert.equal(H.advanceHeritageLineageV152(finish, fileProof).ok, false);
  assert.equal(writeSaveWithStatus({ ...completed.save, heritageV152: observed.state }, storage, slot).failure, "save-conflict");
  assert.deepEqual(finish.trophies, heir.trophies);
  assert.deepEqual(finish.profile, heir.profile);
  assert.deepEqual(finish.missionProgress, heir.missionProgress);
  assert.deepEqual(finish.inventory, heir.inventory);
  const html = source.render(PANEL, { save: finish, disabled: false, onAction: () => ({ ok: true, message: "" }) });
  assert.match(html, /data-heritage-field="filed"/);
});

test("an older legend without provenance never becomes a field visit", () => {
  const heir = H.receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), sealed().heritageV152.testament, new Set(), now).save;
  for (const [post, position, answer] of [
    ["niche", 205, "wolf"], ["catalogue", 450, "unattested"], ["archivist", 695, "file-evidence"],
  ]) {
    const result = H.advanceHeritageLineageV152(heir, { post, position, answer });
    assert.equal(result.ok, true, result.reason);
    heir.heritageV152 = result.state;
  }
  const reloaded = parseSaveImport(exportSave(heir)).save;
  assert.equal(H.heritageFieldRouteV152(reloaded.heritageV152.inheritance), null);
  assert.equal(Object.hasOwn(reloaded.heritageV152.inheritance, "lineageField"), false);
  assert.equal(H.recordHeritageFieldV152(reloaded, { missionId: "jungle-vey", definitionId: "trophy-vey" }).ok, false);
});

test("each native hunting ground has a safe lineage marker that requires reaching it on foot", () => {
  const { MISSIONS } = source.load("app/game/data.ts");
  const { worldBlueprintFor } = source.load("app/game/systems/worldBlueprints.ts");
  const { heritageFieldMarkerV152, canReadHeritageFieldMarkerV152 } = source.load("app/game/systems/heritageFieldV152.ts");
  for (const mission of MISSIONS) {
    const world = worldBlueprintFor(mission.id);
    const marker = heritageFieldMarkerV152(world);
    assert.ok(marker, mission.id);
    const actor = { x: marker.x - 36, y: marker.y - 116, width: 72, height: 116, grounded: true, climbing: false, health: 100 };
    assert.ok(marker.x - world.spawn.x >= 360, mission.id);
    assert.equal(world.hazards.some(hazard => marker.x >= hazard.x - 100 && marker.x <= hazard.x + hazard.width + 100), false);
    assert.equal(canReadHeritageFieldMarkerV152(marker, actor), true);
    assert.equal(canReadHeritageFieldMarkerV152(marker, { ...actor, x: world.spawn.x }), false);
    assert.equal(canReadHeritageFieldMarkerV152(marker, { ...actor, y: actor.y - 70 }), false);
    assert.equal(canReadHeritageFieldMarkerV152(marker, { ...actor, climbing: true }), false);
    assert.equal(canReadHeritageFieldMarkerV152(marker, { ...actor, health: 0 }), false);
  }
});
