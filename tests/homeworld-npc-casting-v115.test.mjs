import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {homeworldQaModelV64} from '../scripts/homeworld-qa-model-v64.mjs';

const api = homeworldQaModelV64(process.cwd(), [
  'homeworldNpcVariantsV84.ts', 'homeworldNpcCastingV115.ts', 'homeworldClanCastingV115.ts',
]);
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const legacy = json('tests/fixtures/homeworld-npc-assignments-before-v115.json');
const supplemental = json('app/game/data/homeworldNpcCastV115.json');
const clans = json('app/game/data/homeworldClanCastingV115.json');
const options = json('docs/homeworld-clan-source-options-v115.json');
const library = json('app/game/data/recentSpriteLibraryV85.json');
const anchors = json('docs/qa/homeworld-clan-casting-v115-visual-anchors.json').records;

test('all 444 pre-existing assignments match the frozen pre-V115 identities, including preserved story bodies', () => {
  assert.equal(legacy.assignments.length, 444);
  assert.equal(api.HOMEWORLD_NPC_CAST_V84.length, 444);
  assert.deepEqual([...api.HOMEWORLD_NPC_CAST_V84.map(actor => actor.id)].sort(), legacy.assignments.map(actor => actor.id));
  for (const before of legacy.assignments) {
    const current = api.homeworldNpcVariantV115(before.id, 'guard');
    assert.equal(current?.id ?? null, before.variantId, before.id);
    assert.equal(current, api.homeworldNpcVariantV84(before.id, 'guard'), before.id + ' retains the original catalogue object');
  }
  for (const role of api.HOMEWORLD_NPC_VARIANT_ROLES_V84) {
    for (const id of ['unregistered-future-actor', 'clan-ship-crew:ash-scar', 'clan-ship-crew:star-watch',
      'clan-ship-crew:iron-claw', 'clan-ship-crew:cold-trace', 'clan-ship-crew:black-suture',
      'clan-ship-crew:threshold-guard', '', 'hunt-king', 'terrace-instructor']) {
      assert.equal(api.homeworldNpcVariantV115(id, role), api.homeworldNpcVariantV84(id, role), id);
    }
  }
});

test('50 explicit new actors compile separately: 40 village hosts and one professional for each of ten tribal jobs', () => {
  assert.equal(api.HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115.rejected.length, 0);
  assert.equal(supplemental.cast.length, 50);
  assert.equal(api.HOMEWORLD_NPC_SUPPLEMENTAL_CAST_V115.length, 50);
  assert.equal(new Set(supplemental.cast.map(actor => actor.id)).size, 50);
  const oldIds = new Set(api.HOMEWORLD_NPC_CAST_V84.map(actor => actor.id));
  for (const actor of supplemental.cast) {
    assert(!oldIds.has(actor.id));
    const selected = api.homeworldNpcVariantV115(actor.id, 'guard');
    assert(selected, actor.id);
    assert.equal(selected.role, actor.role, 'authored profession wins over the renderer fallback');
    assert.equal(selected.motionStatus, 'single-pose-static');
    assert.equal(actor.motionStatus, 'single-pose-static');
    assert.match(actor.identityStatus, /^original-project-/);
    assert.notEqual(actor.groupId, 'city');
    assert(!actor.groupId.startsWith('region:'));
  }
  const buildingRoles = {hall: 'herald', forge: 'forge-master', clinic: 'healer', archive: 'archivist'};
  for (const clan of clans.clans) {
    const hosts = supplemental.cast.filter(actor => actor.source === 'village-interior-host-v115' && actor.regionId === clan.regionId);
    assert.equal(hosts.length, 4);
    for (const [buildingId, role] of Object.entries(buildingRoles)) {
      const host = hosts.find(actor => actor.buildingId === buildingId);
      assert(host);
      assert.equal(host.id, clan.regionId + ':service:' + buildingId);
      assert.equal(host.role, role);
      assert.equal(host.clanId, clan.clanId);
      assert.equal(host.groupId, 'region-service:' + clan.regionId);
    }
  }
  const specialists = supplemental.cast.filter(actor => actor.source === 'tribal-professional-v115');
  assert.equal(specialists.length, 10);
  assert.equal(new Set(specialists.map(actor => actor.role)).size, 10);
  for (const role of api.HOMEWORLD_NPC_VARIANT_ROLES_V84.filter(role => role.startsWith('tribe-'))) {
    assert.equal(specialists.filter(actor => actor.role === role).length, 1, role);
  }
  for (const actor of specialists.filter(actor => ['LAVA', 'DARKJUNGLE'].includes(actor.tribeId))) {
    assert.equal(actor.regionId, 'capital');
    assert.equal(actor.presenceStatus, 'visiting-professional');
    assert.equal(actor.clanId, undefined, 'an origin community does not become a biome clan');
  }
});

test('new same-role actors avoid historical settlement files while assignments remain independent of authored input order', () => {
  const reordered = api.compileHomeworldNpcSupplementalCastingV115([...supplemental.cast].reverse());
  for (const actor of supplemental.cast) {
    const assigned = api.homeworldNpcVariantV115(actor.id);
    assert.equal(reordered.assignments.get(actor.id)?.id, assigned.id);
    const groupId = actor.regionId === 'capital' ? 'city' : 'region:' + actor.regionId;
    for (const previous of api.HOMEWORLD_NPC_CAST_V84.filter(old => old.groupId === groupId && old.role === actor.role)) {
      const oldImage = api.homeworldNpcVariantV84(previous.id);
      if (oldImage) assert.notEqual(assigned.src, oldImage.src, actor.id + ' should use a free same-role drawing');
    }
    for (const other of supplemental.cast.filter(other => other.id !== actor.id
      && other.regionId === actor.regionId && other.role === actor.role)) {
      assert.notEqual(assigned.src, api.homeworldNpcVariantV115(other.id).src);
    }
  }
});

test('190 distinct V5 sources are options: exactly ten own-clan hall appearances are bound, with 180 reserved', () => {
  const originals = library.assets.filter(asset => asset.packId === 'clans-v5');
  assert.equal(originals.length, 190);
  assert.equal(options.options.length, 190);
  assert.equal(new Set(options.options.map(option => option.sourceId)).size, 190);
  assert.equal(new Set(options.options.map(option => option.sha256)).size, 190);
  assert.equal(new Set(options.options.map(option => option.sourceRole)).size, 19);
  assert.equal(options.options.filter(option => option.status === 'selected-v115-hall').length, 10);
  assert.equal(options.options.filter(option => option.status === 'reserved-option').length, 180);
  for (const option of options.options) {
    const original = originals.find(asset => asset.id === option.sourceId);
    assert(original);
    assert.equal(option.identityId, original.identityId);
    assert.equal(option.clanId, original.groupId);
    assert.equal(option.sha256, original.sha256);
    assert.equal(option.src, original.src);
    assert.equal(option.sourcePath, original.sourcePath);
    assert.equal(option.motionStatus, 'single-pose-static');
    assert.equal(option.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(option.identityStatus, 'original-project-variant');
    if (option.status === 'selected-v115-hall') {
      assert.equal(option.sourceRole, 'Chefs de clan');
      assert.equal(option.npcId, option.regionId + ':service:hall');
      assert(api.homeworldClanNpcSourceV115(option.npcId, option.regionId));
    } else assert.equal(option.npcId, undefined);
  }
  for (const clan of clans.clans) {
    assert.equal(options.options.filter(option => option.clanId === clan.clanId).length, 19);
  }
});

test('only ten exact adult classic clan hall bindings resolve; foreign halls, jobs and ranks fail closed', () => {
  assert.equal(clans.bindings.length, 10);
  assert.equal(api.HOMEWORLD_CLAN_NPC_SOURCES_V115.length, 10);
  assert.equal(api.HOMEWORLD_CLAN_CASTING_CATALOGUE_V115.rejected.length, 0);
  for (const binding of clans.bindings) {
    const profile = api.homeworldClanNpcSourceV115(binding.npcId, binding.regionId);
    assert(profile);
    assert.equal(profile.id, binding.id);
    assert.equal(profile.clanId, binding.clanId);
    assert.equal(profile.sourceRole, 'Chefs de clan');
    assert.equal(profile.role, 'clan-representative');
    assert.equal(profile.actorIdentityStatus, 'original-project-civic-host');
    assert.equal(profile.nativeFacing, 1);
    assert.equal(profile.lifeStage, 'adult');
    assert.equal(profile.morphotypeId, 'classic-yautja');
    for (const badId of ['hall', 'chief', 'hunt-king', binding.regionId + ':service:forge',
      binding.regionId + ':service:clinic', binding.regionId + ':service:archive']) {
      assert.equal(api.homeworldClanNpcSourceV115(badId, binding.regionId), null);
    }
    const foreign = clans.clans.find(clan => clan.regionId !== binding.regionId);
    assert.equal(api.homeworldClanNpcSourceV115(binding.npcId, foreign.regionId), null);
  }
});

test('malformed, cross-clan, juvenile, royal and duplicate source metadata cannot acquire a civic identity', () => {
  const good = clans.bindings[0];
  const malformed = [
    null, {...good, regionId: 'glass-desert'}, {...good, clanId: 'unknown-clan'},
    {...good, npcId: good.regionId + ':chief'}, {...good, sourceRole: 'Kings'},
    {...good, role: 'king'}, {...good, sourceArchive: 'other.zip'}, {...good, sourcePath: 'sprites/other-clan.png'},
    {...good, pixelPolicy: 'repainted'}, {...good, lifeStage: 'juvenile'}, {...good, morphotypeId: 'super-yautja'},
    {...good, sha256: 'changed'}, {...good, src: '/game/imports/other-clan.png'},
    {...good, sourceWidth: 0}, {...good, alphaBounds: {x: 0, y: 0, width: 9999, height: 10}},
    {...good, pivot: {x: -1, y: 4}}, {...good, soleY: 0}, {...good, bodyHeightPixels: -1},
    {...good, motionStatus: 'walk-cycle'}, {...good, canonicalFidelity: 'certified-1-to-1'},
    {...good, nativeFacing: -1}, {...good, status: 'pending'},
  ];
  const rejected = api.compileHomeworldClanCastingV115(malformed);
  assert.equal(rejected.profiles.length, 0);
  assert.equal(rejected.rejected.length, malformed.length);
  const duplicate = api.compileHomeworldClanCastingV115([good, good]);
  assert.equal(duplicate.profiles.length, 0);
  assert.equal(duplicate.rejected.length, 2);
});

test('ten selected PNGs retain original bytes, dimensions and measured alpha16 bounds; anatomy stays an explicit visual estimate', async () => {
  for (const profile of clans.bindings) {
    const original = library.assets.find(asset => asset.id === profile.id);
    const estimate = anchors.find(record => record.identityId === profile.sourceIdentityId);
    assert(original);
    assert(estimate);
    assert.deepEqual(profile.pivot, estimate.pivotPixels);
    assert.equal(profile.bodyTopY, estimate.bodyTopY);
    assert.equal(profile.bodyHeightPixels, estimate.bodyHeightPixels);
    assert.equal(estimate.sourcePixelsModified, false);
    assert.equal(estimate.artValidation, 'not-promoted');
    assert.equal(original.packId, 'clans-v5');
    assert.equal(original.role, 'Chefs de clan');
    assert.equal(original.groupId, profile.clanId);
    assert.equal(profile.sourceArchive, original.sourceArchive);
    assert.equal(profile.sourcePath, original.sourcePath);
    assert.equal(profile.pixelPolicy, 'original-bytes-preserved');
    const bytes = fs.readFileSync('public' + profile.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), profile.sha256);
    const {data, info} = await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject: true});
    assert.deepEqual([info.width, info.height, info.channels], [profile.sourceWidth, profile.sourceHeight, 4]);
    let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0, transparent = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      if (alpha === 0) transparent++;
      if (alpha >= 16) {x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);}
    }
    assert(transparent > 0);
    assert.deepEqual(profile.alphaBounds, {x: x0, y: y0, width: x1 - x0, height: y1 - y0});
    assert.equal(profile.pivot.y, profile.soleY);
    assert.equal(profile.bodyHeightPixels, profile.soleY - profile.bodyTopY);
    assert.equal(profile.anchorMethod, 'alpha16-and-visual-estimate');
    assert(profile.pivot.x >= x0 && profile.pivot.x <= x1);
    assert(profile.bodyTopY >= y0 && profile.soleY <= y1);
    const scale = 100 / profile.bodyHeightPixels;
    assert.equal(-profile.pivot.y * scale + profile.soleY * scale, 0);
    assert(Math.abs(-profile.pivot.y * scale + profile.bodyTopY * scale + 100) < 1e-10);
  }
});
