import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const cataloguePath = path.join(root, 'app/game/systems/pitDlcCatalogue.generated.json');
const { fighterIds } = JSON.parse(await readFile(path.join(root, 'app/game/data/pitBaseRoster.json'), 'utf8'));
const baseIds = new Set(fighterIds);
const check = process.argv.includes('--check');
const jsonBytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// These are the same registries used by the roster, stage selector and portrait grid.
const bundled = await build({
  stdin: { resolveDir: root, contents: `
    export { PIT_VERSUS_FIGHTER_IDS, getPitFighterProfile } from './app/game/systems/pitRosterExpansion';
    export { getPitFighterVariants } from './app/game/systems/pitUserRoster';
    export { getPitCharacterStageAssociation } from './app/game/systems/pitCharacterStages';
    export { getPitRosterIcon } from './app/game/pitRosterIcons';
    export { PIT_FIRST_EDITION_ARENAS } from './app/game/systems/pitFirstEdition';
    export { PIT_EXTENSION_ARENAS } from './app/game/systems/pitArenaExtensions';
  ` },
  platform: 'node', bundle: true, write: false, format: 'esm',
});
const game = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const arenas = { ...game.PIT_FIRST_EDITION_ARENAS, ...game.PIT_EXTENSION_ARENAS };
const catalogue = JSON.parse(await readFile(cataloguePath, 'utf8'));
const historical = catalogue.packs.filter(pack => !pack.runtimeArenaId);
const historicalIds = new Set(historical.map(pack => pack.fighterId));

async function output(filename, bytes) {
  if (check) {
    const existing = await readFile(filename);
    assert(existing.equals(bytes), 'Regenerate ' + path.relative(root, filename));
  } else {
    await mkdir(path.dirname(filename), { recursive: true });
    await writeFile(filename, bytes);
  }
}

function manifestFile(filename, bytes) {
  return { path: filename, size: bytes.length, sha256: digest(bytes) };
}

async function prepare(fighterId) {
  const profile = game.getPitFighterProfile(fighterId);
  const variants = game.getPitFighterVariants(fighterId);
  const icon = game.getPitRosterIcon(fighterId);
  assert(icon, 'Missing roster portrait for ' + fighterId);
  const iconBytes = await readFile(path.join(root, 'public', icon.src));
  assert.equal(iconBytes.length, icon.bytes, icon.src);
  assert.equal(iconBytes.toString('ascii', 8, 12), 'WEBP', icon.src);
  if (icon.sha256) assert.equal(digest(iconBytes), icon.sha256, icon.src);

  const association = game.getPitCharacterStageAssociation(fighterId);
  const runtimeArenaId = association?.stageId ?? 'the-pit';
  const arena = arenas[runtimeArenaId];
  assert(arena, 'Unplayable source arena for ' + fighterId + ': ' + runtimeArenaId);
  const continuityNote = association?.stageId ? association.reason :
    'Exhibition dans l’arène commune de THE PIT. La provenance de ce combattant ne permet pas de lui attribuer un lieu précis.';
  const references = [...(association?.sourceUrls ?? []), ...variants.flatMap(v => v.sourceUrls ?? [])];
  const sourceUrls = [...new Set(references.map(ref => typeof ref === 'string' ? ref : ref?.url)
    .filter(url => typeof url === 'string' && /^https?:\/\//.test(url)))];
  const stageBindingKind = association?.coverage ?? 'original-exhibition';
  const id = 'pit-' + fighterId;
  const stageId = 'arena-dlc-' + fighterId + '-duel';
  const reward = fighterId + '-title-duel';
  const stage = {
    id: stageId, slug: 'duel', name: arena.name + ' · ' + profile.name,
    setting: arena.setting, sector: 0, visualTheme: arena.name, landmarks: [],
    canonicalStatus: continuityNote, palette: arena.palette,
  };
  const content = {
    id, fighterId, title: profile.name + ' — ' + arena.name, sourceWork: profile.sourceWork,
    sourceUrls, continuityNote,
    intro: profile.name + ' entre en lice sur le terrain « ' + arena.name + ' ».',
    ending: 'Le titre de cette exhibition peut être équipé après la victoire dans le duel du pack.',
    stageIds: [stageId], stages: [stage], runtimeArenaId, stageBindingKind, role: 'fighter',
    silhouetteKind: 'yautja', artStatus: 'not-generated', selectable: true,
    challenges: [{ id: fighterId + '-exhibition-victory', title: 'Victoire en exhibition',
      objective: 'Remporter le duel contre le CPU avec ' + profile.name + ' dans l’arène de son pack.',
      kind: 'victory', target: 1, subject: 'player', requireVictory: true, stageSlugs: ['duel'],
      playerFighterId: fighterId, role: 'play-fighter', cosmeticReward: reward }],
    rewards: [reward], rewardDefinitions: [{ id: reward, type: 'title',
      label: profile.name + ' · Victoire en exhibition', description: 'Titre de profil gagné sur ' + arena.name + '.',
      exclusiveToPack: fighterId }],
  };
  const binding = jsonBytes({
    schemaVersion: 1, fighterId, arenaId: stageId, runtimeArenaId,
    association: stageBindingKind, sourceStatus: association?.sourceStatus ?? 'unresolved',
    portrait: { path: 'assets/roster-icon.webp', original: icon.src, width: icon.width, height: icon.height,
      originalStance: icon.sourceSrc, stanceSha256: icon.sourceSha256, defaultVariantId: icon.sourceVariantId },
    variants: variants.map(v => ({ id: v.id, name: v.label, sprite: v.src, sha256: v.sha256 })),
    moves: Object.fromEntries(Object.entries(profile.attacks).map(([command, move]) => [command, move.label])),
    techniqueId: profile.technique.id, sourceUrls,
  });
  const files = [manifestFile('assets/duel.json', binding), manifestFile('assets/roster-icon.webp', iconBytes)];
  const manifest = jsonBytes({ schemaVersion: catalogue.schemaVersion, gameId: catalogue.gameId,
    contentVersion: catalogue.contentVersion, id, fighterId, title: content.title,
    stageIds: [stageId], files, content });
  const folder = path.join(root, baseIds.has(fighterId) ? 'public/game/the-pit/base' : 'public/game/dlc/the-pit', id);
  await output(path.join(folder, files[0].path), binding);
  await output(path.join(folder, files[1].path), iconBytes);
  await output(path.join(folder, 'manifest.json'), manifest);
  return { ...content, manifestSha256: digest(manifest) };
}

const rosterPacks = [];
for (const fighterId of game.PIT_VERSUS_FIGHTER_IDS) {
  if (!historicalIds.has(fighterId)) rosterPacks.push(await prepare(fighterId));
}
const packs = [...historical, ...rosterPacks];
assert.deepEqual(new Set(packs.map(pack => pack.fighterId)), new Set(game.PIT_VERSUS_FIGHTER_IDS));
assert.equal(packs.length, game.PIT_VERSUS_FIGHTER_IDS.length);
await output(cataloguePath, jsonBytes({ ...catalogue, packs }));
console.log('%d roster packs %s alongside %d historical packs.', rosterPacks.length, check ? 'verified' : 'prepared', historical.length);
