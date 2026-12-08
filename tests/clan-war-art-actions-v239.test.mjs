import assert from 'node:assert/strict';
import {assertClanWarPublishedInventory20261208} from './helpers/clan-war-published-source-inventory-20261208.mjs';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235'; export * from './app/game/systems/clanWarCombatPresentationV237';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const sha = data => createHash('sha256').update(data).digest('hex');
const gitSha = data => createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex');
const folder = 'art-source/clan-war-v239';

test('four U08/U10 attack bindings retain their walking identity and exact committed-action semantic', async () => {
  const manifest = await read('app/game/data/clanWarUnitArtV239.json');
  assert.equal(manifest.humanArtValidated, false); assert.equal(manifest.canonCertified, false);
  assert.equal(manifest.entries.length, 4);
  assert.equal(manifest.entries.reduce((sum, entry) => sum + entry.frames.length, 0), 16);
  for (const [unitId, semantic] of [['W3-U08', 'wrist-blade-strike'], ['W3-U10', 'shield-bash']]) {
    assert.equal(api.combatShotSemanticV237(unitId), semantic);
    for (const facing of ['left', 'right']) {
      const attack = api.resolveCombatArtV235(unitId, facing, 'attack', semantic);
      const walk = api.resolveCombatArtV235(unitId, facing, 'walk');
      const idle = api.resolveCombatArtV235(unitId, facing, 'idle');
      assert.equal(attack.motion, 'attack'); assert.equal(attack.frames.length, 4);
      assert.equal(attack.actionSemantic, semantic); assert.equal(attack.provenance, 'generated-v239');
      assert.equal(attack.identityFamily, 'generated-v236');
      assert.equal(walk.motion, 'walk'); assert.equal(walk.provenance, 'generated-v236');
      assert.equal(walk.frames.length, 4); assert(walk.frames.every(frame => frame.src.includes('/v236/')));
      assert.equal(attack.identityFamily, walk.identityFamily ?? walk.provenance);
      assert.equal(attack.identityFamily, idle.identityFamily ?? idle.provenance);
      const incompatible = api.resolveCombatArtV235(unitId, facing, 'attack', 'plasma-shot');
      assert.equal(incompatible.motion, 'idle'); assert.equal(incompatible.frames.length, 1);
      assert.equal(api.combatFrameV235(attack, 3 / attack.fps).src, attack.frames[3].src);
      assert.equal(api.combatFrameV235(attack, 20).src, attack.frames[3].src, 'attack does not loop without a new receipt');
    }
  }
});

test('seven mission props resolve with a shared state scale and a physically transparent breach', async () => {
  const manifest = await read('app/game/data/clanWarMissionArtV239.json');
  assert.equal(manifest.terrain.length, 7);
  for (const [first, second] of [
    ['mission-canopy-anchor-intact', 'mission-canopy-anchor-cut'],
    ['mission-dock-lever-idle', 'mission-dock-lever-held'],
    ['assault-breastwork-intact', 'assault-breastwork-breached'],
  ]) {
    const a = api.getClanWarTerrainV235(first), b = api.getClanWarTerrainV235(second);
    assert(a && b); assert.notEqual(a.src, b.src);
    assert(a.referenceHeight > 0); assert.equal(a.referenceHeight, b.referenceHeight);
  }
  assert(api.getClanWarTerrainV235('mission-canopy-platform')?.referenceHeight > 0);
  assert(api.getClanWarTerrainV235('mission-coastal-transport').src.includes('/v238/'), 'existing transport is reused');
  const opaqueFraction = async id => {
    const art = api.getClanWarTerrainV235(id);
    const { data, info } = await sharp('public' + art.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let opaque = 0, count = 0;
    for (let y = Math.floor(info.height * .25); y < Math.floor(info.height * .8); y++) {
      for (let x = Math.floor(info.width * .42); x < Math.floor(info.width * .58); x++) {
        count++; if (data[(y * info.width + x) * 4 + 3] > 16) opaque++;
      }
    }
    return opaque / count;
  };
  assert(await opaqueFraction('assault-breastwork-intact') > .95);
  assert.equal(await opaqueFraction('assault-breastwork-breached'), 0, 'central passage has no opaque visual blocker');
});

test('the original unnamed prey has two independent four-frame walking profiles', async () => {
  const manifest = await read('app/game/data/clanWarFaunaArtV239.json');
  assert.equal(manifest.humanArtValidated, false); assert.equal(manifest.canonCertified, false);
  assert.equal(manifest.classification, 'original-unspecified-understory-prey');
  assert.equal(manifest.entries.length, 2);
  const hashes = new Set();
  for (const facing of ['left', 'right']) {
    const art = api.resolveClanWarFaunaV239('understory-prey', facing);
    assert(art); assert.equal(art.motion, 'walk'); assert.equal(art.semantic, 'ground-crossing');
    assert.equal(art.frames.length, 4); assert.equal(art.fps, 8); assert(art.referenceBodyHeight > 0);
    assert.equal(api.clanWarFaunaFrameV239(art, 0).src, art.frames[0].src);
    assert.equal(api.clanWarFaunaFrameV239(art, 1 / art.fps).src, art.frames[1].src);
    assert.equal(api.clanWarFaunaFrameV239(art, 4 / art.fps).src, art.frames[0].src);
    for (const frame of art.frames) hashes.add(sha(await fs.readFile('public' + frame.src)));
  }
  assert.equal(hashes.size, 8);
  assert.equal(api.resolveClanWarFaunaV239('canonical-species-not-declared', 'right'), null);
});

test('all 31 registered runtime PNGs are exact RGBA source crops; 10 originals remain separately registered source sheets', async () => {
  const audit = await read(folder + '/art-extraction-audit.json');
  assert.equal(audit.runtimeFrames, 31); assert.equal(audit.attackFrames, 16);
  assert.equal(audit.missionProps, 7); assert.equal(audit.faunaFrames, 8); assert.equal(audit.sources.length, 10);
  assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false); assert.equal(audit.mirrored, false);
  const paths = new Set(), hashes = new Set(), sources = new Map();
  for (const record of audit.frames) {
    assert.match(record.file, /^public\/game\/clan-war\/v239\//);
    assert(!paths.has(record.file)); paths.add(record.file);
    const bytes = await fs.readFile(record.file);
    assert.equal(sha(bytes), record.sha256); assert.equal(gitSha(bytes), record.gitBlobSha1);
    if (!sources.has(record.source)) sources.set(record.source, await fs.readFile(record.source));
    const meta = await sharp(bytes).metadata();
    assert.equal(meta.width, record.width); assert.equal(meta.height, record.height); assert.equal(meta.hasAlpha, true);
    const [left, top, width, height] = record.sourceRect;
    const crop = await sharp(sources.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const decoded = await sharp(bytes).ensureAlpha().raw().toBuffer();
    assert(crop.equals(decoded), record.file); assert.equal(sha(decoded), record.rawPixelSha256); hashes.add(sha(decoded));
    assert.equal(record.pixelMismatches, 0); assert(record.fullyTransparentPixels > 0 && record.meaningfulPixels > 0);
    assert(record.borderMaxAlpha <= 2); assert(record.saturatedRedOpacity.maxAlpha <= 3);
    assert.equal(record.saturatedRedOpacity.alpha17to128 + record.saturatedRedOpacity.alphaAbove128, 0);
    assert(record.pivot[0] >= 0 && record.pivot[0] < width && record.pivot[1] >= 0 && record.pivot[1] < height);
  }
  assert.equal(paths.size, 31); assert.equal(hashes.size, 31);
  for (const source of audit.sources) {
    assert(source.file.startsWith(folder + '/')); assert(!paths.has(source.file));
    assert.equal(sha(await fs.readFile(source.file)), source.sha256); assert.equal(source.byteIdenticalToToolOutput, true);
    for (const reference of source.references) assert.equal(sha(await fs.readFile(reference.path)), reference.sha256);
  }
  const art = api.CLAN_WAR_COMBAT_ART_V235;
  const registered = new Set([
    ...art.entries.flatMap(entry => entry.frames.map(frame => frame.src)),
    ...art.terrain.map(frame => frame.src),
    ...api.CLAN_WAR_FAUNA_ART_V239.flatMap(entry => entry.frames.map(frame => frame.src)),
  ].filter(src => src.startsWith('/game/clan-war/v239/')).map(src => path.join('public', src)));
  assert.deepEqual(registered, paths);
  await assertClanWarPublishedInventory20261208(239, paths, audit.sources);
});
