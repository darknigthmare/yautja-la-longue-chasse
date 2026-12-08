import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import sharp from 'sharp';

const modules = [
  'systems/pitCampaignRivals', 'systems/pitRosterExpansion', 'systems/pitCombat', 'systems/pitCharacterStages',
  'systems/pitCharacterChroniclesV79', 'systems/pitFidelityV91', 'pitCombatBitmapArt', 'pitRosterIcons',
  'pitCampaignRivalMotion',
];
const bundle = await build({
  stdin: { contents: modules.map(name => `export * from './app/game/${name}'`).join('\n'), resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'error',
});
const pit = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const rivals = pit.PIT_CAMPAIGN_RIVALS;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('all thirty campaign opponents select, fight, and resume under their own IDs', () => {
  assert.equal(rivals.length, 30);
  assert.deepEqual(rivals.map(r => r.tier), Array.from({ length: 30 }, (_, i) => 1 + Math.floor(i / 5)));
  for (const key of ['id', 'name', 'style']) assert.equal(new Set(rivals.map(r => r[key])).size, 30);
  assert.equal(new Set(rivals.map(r => r.stageId)).size, 8);
  assert.equal(pit.PIT_ARCHIVE_VERSUS_FIGHTER_IDS.length, 201);
  assert.deepEqual(pit.PIT_VERSUS_FIGHTER_IDS.slice(201), rivals.map(r => r.id));
  for (const [i, rival] of rivals.entries()) {
    const { id, name, stageId } = rival;
    assert.match(id, /^campaign-/);
    assert.equal(pit.isPitVersusFighterId(id), true);
    for (const mode of ['cpu', 'local', 'training']) assert(pit.canPitFighterEnterMode(id, mode));
    assert.equal(pit.getPitCharacterChronicleStatusV79(id), null);
    assert.equal(pit.getPitCharacterChronicleRouteV79(id), null);
    assert.equal(pit.getPitFighterProfile(id).name, name);
    assert.equal(pit.getPitCharacterStageAssociation(id).stageId, stageId);
    assert.equal(pit.getPitFidelityV91(id).identity, 'project-original');
    const other = rivals[(i + 1) % rivals.length].id;
    const initial = pit.createPitCombatState(id, other, { arenaId: stageId });
    assert.equal(initial.arenaId, stageId);
    const stepped = pit.stepPitCombat(initial, [{ attack: 'heavy' }, {}]);
    assert.deepEqual(stepped.fighters.map(f => f.definitionId), [id, other]);
    assert.equal(stepped.fighters[0].phase, 'startup');
    assert.deepEqual(pit.deserializePitCombat(pit.serializePitCombat(stepped)), stepped);
  }
});

test('thirty distinct source drawings each provide a transparent portrait, plate, and 24 different motion cells', async () => {
  for (const key of ['source', 'sourceSha256', 'src', 'sha256', 'portraitSha256', 'motionSha256']) {
    assert.equal(new Set(rivals.map(r => r.art[key])).size, 30, key);
  }
  for (const { id, art } of rivals) {
    const icon = pit.getPitRosterIcon(id);
    assert.equal(icon.src, art.portrait);
    const definition = pit.getPitCombatBitmapArtDefinition(id);
    assert.equal(definition.src, art.src);
    assert.equal(pit.getPitCombatBitmapArtDefinition(id, 'wrong-costume'), null);
    for (const [url, digest, width, height] of [
      [art.src, art.sha256, art.width, art.height], [art.portrait, art.portraitSha256, 96, 96],
      [art.motion, art.motionSha256, art.width * 6, art.height * 4],
    ]) {
      const bytes = await readFile('public' + url);
      assert.equal(hash(bytes), digest);
      const metadata = await sharp(bytes).metadata();
      assert.deepEqual([metadata.width, metadata.height, metadata.hasAlpha], [width, height, true]);
    }
    const { data, info } = await sharp('public' + art.motion).extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
    const silhouettes = new Set();
    for (let i = 0; i < 24; i++) {
      const silhouette = Buffer.alloc(art.width * art.height);
      const left = (i % 6) * art.width, top = Math.floor(i / 6) * art.height;
      for (let y = 0; y < art.height; y++) {
        const offset = (top + y) * info.width + left;
        for (let x = 0; x < art.width; x++) silhouette[y * art.width + x] = Number(data[offset + x] > 96);
      }
      assert(silhouette.includes(0) && silhouette.includes(1));
      silhouettes.add(hash(silhouette));
    }
    assert.equal(silhouettes.size, 24, id);
  }
});

test('distinct phases and locomotion select the corresponding cells for both facings', () => {
  const base = pit.createPitCombatState(rivals[0].id, rivals[1].id).fighters[0];
  for (const facing of [-1, 1]) {
    const cell = (props, tick = 0) => pit.pitCampaignRivalMotionFrame({ ...base, facing, ...props }, tick);
    assert.deepEqual([0, 10, 20, 30].map(n => cell({}, n)), [0, 1, 0, 2]);
    assert.deepEqual([0, 6].map(n => cell({ velocityX: facing * 3 }, n)), [3, 4]);
    assert.deepEqual([0, 6].map(n => cell({ velocityX: facing * -3 }, n)), [5, 6]);
    assert.deepEqual([0, 10].map(n => cell({ guard: 'high' }, n)), [7, 8]);
    assert.equal(cell({ crouching: true }), 9);
    assert.equal(cell({ guard: 'low' }), 10);
    assert.deepEqual([8, -8].map(velocityY => cell({ grounded: false, velocityY })), [11, 12]);
    for (const [attack, expected] of [['light', [13, 14, 15]], ['medium', [13, 18, 15]], ['heavy', [16, 17, 15]], ['technique', [19, 20, 15]]]) {
      assert.deepEqual(['startup', 'active', 'recovery'].map(phase => cell({ phase, action: { kind: 'attack', attack } })), expected);
    }
    assert.equal(cell({ phase: 'hitstun' }), 21);
    assert.equal(cell({ action: { kind: 'throw' } }), 22);
    assert.equal(cell({ phase: 'knockdown' }), 23);
  }
});
