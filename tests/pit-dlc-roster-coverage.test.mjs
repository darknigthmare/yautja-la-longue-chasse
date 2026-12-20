import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';

const result = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { PIT_VERSUS_FIGHTER_IDS, getPitFighterProfile } from './app/game/systems/pitRosterExpansion';
    export { getPitCharacterStageAssociation } from './app/game/systems/pitCharacterStages';
    export { getPitRosterIcon } from './app/game/pitRosterIcons';
    export { PIT_FIRST_EDITION_ARENAS } from './app/game/systems/pitFirstEdition';
    export { PIT_EXTENSION_ARENAS } from './app/game/systems/pitArenaExtensions';
  ` },
  platform: 'node', bundle: true, write: false, format: 'esm', logLevel: 'silent',
});
const game = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
const { packs } = JSON.parse(await readFile('app/game/systems/pitDlcCatalogue.generated.json', 'utf8'));
const rivals = JSON.parse(await readFile('app/game/data/pitCampaignRivals.json', 'utf8'));
const baseIds = rivals.map(rival => rival.id);
const nativeArenas = { ...game.PIT_FIRST_EDITION_ARENAS, ...game.PIT_EXTENSION_ARENAS };
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('all thirty campaign opponents are native, the 201 optional packs keep their own installable folders', async () => {
  assert.equal(baseIds.length, 30);
  const expectedOptional = packs.map(pack => pack.id).sort();
  assert.equal(expectedOptional.length, 201);
  assert(packs.some(pack => pack.fighterId === 'original-arid-ermit-yautja'));
  assert(packs.some(pack => pack.fighterId === 'original-mutated-yautja'));
  assert(packs.every(pack => !baseIds.includes(pack.fighterId)));
  const entries = await readdir('public/game/dlc/the-pit', { withFileTypes: true });
  // Artwork in reference-packs is delivered alongside, outside the installable DLC.
  const directories = entries.filter(entry => entry.isDirectory()).map(entry => entry.name);
  assert.deepEqual(directories.filter(name => name !== 'reference-packs').sort(), expectedOptional);
  if (directories.includes('reference-packs')) {
    const references = await readdir('public/game/dlc/the-pit/reference-packs');
    assert(!references.includes('manifest.json'), 'Reference artwork cannot masquerade as an installed DLC');
  }
  for (const file of ['catalogue.json', 'status.json']) {
    const data = JSON.parse(await readFile('public/game/dlc/the-pit/' + file, 'utf8'));
    assert.deepEqual(data.packs.map(pack => pack.id).sort(), expectedOptional);
  }
});

test('every selectable fighter owns one content definition and every pack sector has a single owner', () => {
  assert.deepEqual([...baseIds, ...packs.map(p => p.fighterId)].sort(), [...game.PIT_VERSUS_FIGHTER_IDS].sort());
  assert.equal(new Set(packs.map(p => p.id)).size, packs.length);
  const stageIds = packs.flatMap(p => p.stageIds);
  assert.equal(new Set(stageIds).size, stageIds.length);
  for (const key of ['challenges', 'rewardDefinitions']) {
    const ids = packs.flatMap(pack => pack[key].map(entry => entry.id));
    assert.equal(new Set(ids).size, ids.length);
  }
});

test('each modern duel installs its real portrait, verified arena binding, current move set and own victory reward', async () => {
  for (const pack of packs.filter(p => p.runtimeArenaId)) {
    const fighter = pack.fighterId;
    const profile = game.getPitFighterProfile(fighter);
    const association = game.getPitCharacterStageAssociation(fighter);
    const icon = game.getPitRosterIcon(fighter);
    const arena = nativeArenas[pack.runtimeArenaId];
    assert.equal(pack.runtimeArenaId, association.stageId ?? 'the-pit', fighter);
    assert.equal(pack.stageBindingKind, association.coverage, fighter);
    assert.deepEqual(pack.stageIds, ['arena-dlc-' + fighter + '-duel']);
    assert.equal(pack.stages[0].setting, arena.setting);
    assert.equal(pack.stages[0].id, pack.stageIds[0]);
    assert(!pack.panorama, fighter);
    assert(pack.sourceUrls.every(url => typeof url === 'string' && /^https?:\/\//.test(url)), fighter);
    const dir = 'public/game/dlc/the-pit/' + pack.id + '/';
    const manifestBytes = await readFile(dir + 'manifest.json');
    assert.equal(digest(manifestBytes), pack.manifestSha256, fighter);
    const manifest = JSON.parse(manifestBytes);
    const { manifestSha256, ...definition } = pack;
    assert.deepEqual(manifest.content, definition, fighter);
    assert.deepEqual(manifest.files.map(f => f.path).sort(), ['assets/duel.json', 'assets/roster-icon.webp']);
    for (const entry of manifest.files) {
      const bytes = await readFile(dir + entry.path);
      assert.equal(bytes.length, entry.size, fighter);
      assert.equal(digest(bytes), entry.sha256, fighter);
    }
    const binding = JSON.parse(await readFile(dir + 'assets/duel.json'));
    assert.equal(binding.fighterId, fighter);
    if (['user-dek','user-kwei'].includes(fighter)) {
      assert.equal(binding.runtimeArenaId, 'arena-badlands-amber-cave');
      assert.equal(binding.sourceStatus, association.sourceStatus);
      assert.equal(pack.continuityNote, association.reason);
      assert.equal(binding.sourceUrls[0], association.sourceUrls[0]);
      assert.equal(pack.rewardDefinitions[0].id, fighter + '-title-duel');
    }
    assert.equal(binding.runtimeArenaId, pack.runtimeArenaId);
    assert.equal(binding.arenaId, pack.stageIds[0]);
    assert.equal(binding.portrait.original, icon.src);
    assert.equal(binding.portrait.stanceSha256, icon.sourceSha256);
    assert.equal(binding.techniqueId, profile.technique.id);
    assert.deepEqual(binding.moves, Object.fromEntries(Object.entries(profile.attacks).map(([k, v]) => [k, v.label])));
    const challenge = pack.challenges[0];
    assert.equal(challenge.kind, 'victory');
    assert.equal(challenge.playerFighterId, fighter);
    assert.equal(challenge.cosmeticReward, pack.rewardDefinitions[0].id);
  }
});
