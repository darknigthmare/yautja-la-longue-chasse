import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';

const result = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { PIT_VERSUS_FIGHTER_IDS, getPitFighterProfile } from './app/game/systems/pitRosterExpansion';
    export { getPitCharacterStageAssociation } from './app/game/systems/pitCharacterStages';
    export { getPitFidelityV91 } from './app/game/systems/pitFidelityV91';
    export { getPitRosterIcon } from './app/game/pitRosterIcons';
    export { PIT_FIRST_EDITION_ARENAS } from './app/game/systems/pitFirstEdition';
    export { PIT_EXTENSION_ARENAS } from './app/game/systems/pitArenaExtensions';
  ` },
  platform: 'node', bundle: true, write: false, format: 'esm', logLevel: 'silent',
});
const game = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
const { packs } = JSON.parse(await readFile('app/game/systems/pitDlcCatalogue.generated.json', 'utf8'));
const { fighterIds: baseIds } = JSON.parse(await readFile('app/game/data/pitBaseRoster.json', 'utf8'));
const nativeArenas = { ...game.PIT_FIRST_EDITION_ARENAS, ...game.PIT_EXTENSION_ARENAS };
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('project originals ship in the core and the public installer lists only additional characters', async () => {
  const originals = game.PIT_VERSUS_FIGHTER_IDS.filter(id => game.getPitFidelityV91(id)?.identity === 'project-original');
  assert.deepEqual([...baseIds].sort(), originals.sort());
  const expectedCore = packs.filter(pack => baseIds.includes(pack.fighterId)).map(pack => pack.id).sort();
  const expectedOptional = packs.filter(pack => !baseIds.includes(pack.fighterId)).map(pack => pack.id).sort();
  async function directories(root) {
    return (await readdir(root, { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  }
  assert.deepEqual(await directories('public/game/the-pit/base'), expectedCore);
  assert.deepEqual(await directories('public/game/dlc/the-pit'), expectedOptional);
  for (const file of ['catalogue.json', 'status.json']) {
    const data = JSON.parse(await readFile('public/game/dlc/the-pit/' + file, 'utf8'));
    assert.deepEqual(data.packs.map(pack => pack.id).sort(), expectedOptional);
  }
});

test('every selectable fighter owns one content definition and every pack sector has a single owner', () => {
  assert.deepEqual(packs.map(p => p.fighterId).sort(), [...game.PIT_VERSUS_FIGHTER_IDS].sort());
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
    const dir = (baseIds.includes(fighter) ? 'public/game/the-pit/base/' : 'public/game/dlc/the-pit/') + pack.id + '/';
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
