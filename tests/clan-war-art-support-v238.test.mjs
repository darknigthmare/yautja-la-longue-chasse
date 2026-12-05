import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const sha = data => createHash('sha256').update(data).digest('hex');

test('real carry and stabilization sequences resolve only for their own action and keep walking identity', async () => {
  const manifest = await read('app/game/data/clanWarSupportArtV238.json');
  assert.equal(manifest.humanArtValidated, false); assert.equal(manifest.canonCertified, false);
  assert.equal(manifest.entries.length, 4);
  assert.equal(manifest.entries.reduce((sum, entry) => sum + entry.frames.length, 0), 16);
  for (const [unitId, motion, semantic] of [['W3-U17', 'carry', 'carry-wounded'], ['W3-U18', 'stabilize', 'field-stabilize']]) {
    for (const facing of ['left', 'right']) {
      const art = api.resolveCombatArtV235(unitId, facing, motion, semantic);
      const walk = api.resolveCombatArtV235(unitId, facing, 'walk');
      assert.equal(art.motion, motion); assert.equal(art.actionSemantic, semantic);
      assert.equal(art.provenance, 'generated-v238'); assert.equal(art.frames.length, 4);
      assert.equal(walk.motion, 'walk'); assert(walk.frames.length > 1);
      assert.equal(art.identityFamily, walk.identityFamily ?? walk.provenance);
      assert.equal(api.resolveCombatArtV235(unitId, facing, motion, 'unrelated-action').motion, 'idle');
      assert.equal(api.resolveCombatArtV235(unitId, facing, 'attack').motion, 'idle');
      assert.equal(api.combatFrameV235(art, 0).src, art.frames[0].src);
      assert.equal(api.combatFrameV235(art, 4 / art.fps).src, art.frames[motion === 'carry' ? 0 : 3].src);
    }
  }
  assert.equal(api.resolveCombatArtV235('W3-U07', 'right', 'carry', 'carry-wounded').motion, 'idle');
  assert.equal(manifest.entries.some(entry => entry.unitId === 'W3-U15' && entry.motion === 'attack'), false, 'V238 support production did not supply the missing net attack');
  const net = api.resolveCombatArtV235('W3-U15', 'right', 'attack', 'net-launch');
  assert.equal(net.motion, 'attack'); assert.equal(net.actionSemantic, 'net-launch');
  assert.equal(net.provenance, 'generated-v244', 'the dedicated net comes from its later weapon generation, not a support action');
  assert.equal(net.identityFamily, 'generated-v236'); assert.equal(net.frames.length, 4);
});

test('intact and destroyed devices keep one physical presentation scale', async () => {
  const manifest = await read('app/game/data/clanWarMissionArtV238.json');
  assert.equal(manifest.terrain.length, 9);
  for (const [intactId, brokenId] of [['mission-relay-box-intact', 'mission-relay-box-broken'], ['mission-relay-panel-intact', 'mission-relay-panel-broken'], ['mission-lock-active', 'mission-lock-inactive']]) {
    const intact = api.getClanWarTerrainV235(intactId), broken = api.getClanWarTerrainV235(brokenId);
    assert(intact && broken); assert.notEqual(intact.src, broken.src);
    assert(intact.referenceHeight > 0); assert.equal(intact.referenceHeight, broken.referenceHeight);
  }
  for (const id of ['mission-collapse-rubble', 'mission-root-bridge', 'mission-coastal-transport']) assert(api.getClanWarTerrainV235(id)?.referenceHeight > 0);
});

test('all twenty-five registered runtime files exactly preserve their source RGBA crops', async () => {
  const folder = 'art-source/clan-war-v238', audit = await read(folder + '/art-extraction-audit.json');
  assert.equal(audit.runtimeFrames, 25); assert.equal(audit.supportFrames, 16); assert.equal(audit.missionProps, 9);
  assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false); assert.equal(audit.mirrored, false);
  const paths = new Set(), hashes = new Set(), sources = new Map();
  for (const record of audit.frames) {
    assert.match(record.file, /^public\/game\/clan-war\/v238\//);
    assert(!paths.has(record.file)); paths.add(record.file);
    const file = await fs.readFile(record.file); assert.equal(sha(file), record.sha256); hashes.add(sha(file));
    if (!sources.has(record.source)) sources.set(record.source, await fs.readFile(record.source));
    const meta = await sharp(file).metadata(); assert.equal(meta.width, record.width); assert.equal(meta.height, record.height); assert.equal(meta.hasAlpha, true);
    const [left, top, width, height] = record.sourceRect;
    const crop = await sharp(sources.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const runtime = await sharp(file).ensureAlpha().raw().toBuffer();
    assert(crop.equals(runtime), record.file); assert.equal(sha(runtime), record.rawPixelSha256);
    assert(record.fullyTransparentPixels > 0 && record.meaningfulPixels > 0); assert.equal(record.pixelMismatches, 0);
    assert(record.borderMaxAlpha <= 16, 'crop boundaries must not cut a meaningful silhouette');
    assert(record.pivot[0] >= 0 && record.pivot[0] <= record.width && record.pivot[1] >= 0 && record.pivot[1] <= record.height);
  }
  assert.equal(paths.size, 25); assert.equal(hashes.size, 25); assert.equal(audit.sources.length, 7);
  for (const source of audit.sources) { assert.equal(sha(await fs.readFile(source.file)), source.sha256); for (const reference of source.references ?? []) assert.equal(sha(await fs.readFile(reference.path)), reference.sha256); }
  const art = api.CLAN_WAR_COMBAT_ART_V235;
  const registered = new Set([...art.entries.flatMap(entry => entry.frames.map(frame => frame.src)), ...art.terrain.map(frame => frame.src)].filter(src => src.startsWith('/game/clan-war/v238/')).map(src => path.join('public', src)));
  assert.deepEqual(registered, paths);
  const inventory = await read(folder + '/runtime-inventory.json');
  assert.equal(inventory.runtimePngCount, 515); assert.equal(inventory.addedRuntimePngCount, 25);
  assert.equal(inventory.walkingRolesBothDirections, 29); assert.equal(inventory.attackBindings, 6); assert.equal(inventory.supportBindings, 4);
});
