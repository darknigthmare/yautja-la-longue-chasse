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

test('three new bidirectional attack cycles keep their actual walking and idle identity', async () => {
  const manifest = await read('app/game/data/clanWarUnitArtV237.json');
  assert.equal(manifest.humanArtValidated, false); assert.equal(manifest.canonCertified, false);
  assert.equal(manifest.entries.length, 6);
  assert.equal(manifest.entries.reduce((sum, entry) => sum + entry.frames.length, 0), 24);
  const semantics = { 'W3-U07': 'spear-strike', 'W3-U09': 'disc-throw', 'W3-U14': 'plasma-shot' };
  assert.deepEqual([...new Set(manifest.entries.map(entry => entry.unitId))].sort(), Object.keys(semantics));
  for (const [unitId, semantic] of Object.entries(semantics)) for (const facing of ['left', 'right']) {
    const attack = api.resolveCombatArtV235(unitId, facing, 'attack', semantic);
    const walk = api.resolveCombatArtV235(unitId, facing, 'walk');
    const idle = api.resolveCombatArtV235(unitId, facing, 'idle');
    assert.equal(attack.provenance, 'generated-v237'); assert.equal(attack.actionSemantic, semantic);
    assert.equal(attack.motion, 'attack'); assert.equal(attack.frames.length, 4);
    assert.equal(walk.motion, 'walk'); assert(walk.frames.length > 1);
    assert.equal(attack.identityFamily, walk.identityFamily ?? walk.provenance);
    assert.equal(attack.identityFamily, idle.identityFamily ?? idle.provenance);
    assert(!walk.frames[0].src.includes('/v237/'), 'new attack does not replace the walking cycle with a still');
    assert.equal(api.resolveCombatArtV235(unitId, facing, 'attack', 'net-launch').motion, 'idle');
    assert.equal(api.combatFrameV235(attack, 3 / attack.fps).src, attack.frames[3].src);
  }
  assert.equal(manifest.entries.some(entry => entry.unitId === 'W3-U15' && entry.motion === 'attack'), false, 'the refused V237 net generation remains absent from its historical manifest');
  const net = api.resolveCombatArtV235('W3-U15', 'right', 'attack', 'net-launch');
  assert.equal(net.motion, 'attack'); assert.equal(net.actionSemantic, 'net-launch');
  assert.equal(net.provenance, 'generated-v244', 'the later authored net sequence must not be attributed to V237');
  assert.equal(net.identityFamily, 'generated-v236'); assert.equal(net.frames.length, 4);
});

test('physical mission devices have distinct independent states and one ambiguous beacon appearance', async () => {
  const manifest = await read('app/game/data/clanWarMissionArtV237.json');
  assert.equal(manifest.beaconAppearanceSharedBeforeIdentification, true);
  assert.equal(manifest.terrain.length, 6);
  for (const id of ['mission-regulator', 'mission-valve-closed', 'mission-valve-open', 'mission-circuit-intact', 'mission-circuit-destroyed', 'mission-portable-beacon']) assert(api.getClanWarTerrainV235(id));
  assert.notEqual(api.getClanWarTerrainV235('mission-valve-closed').src, api.getClanWarTerrainV235('mission-valve-open').src);
  assert.notEqual(api.getClanWarTerrainV235('mission-circuit-intact').src, api.getClanWarTerrainV235('mission-circuit-destroyed').src);
  assert.equal(api.getClanWarTerrainV235('mission-decoy'), null, 'the look of an unidentified emitter does not reveal the decoy');
});

test('all thirty runtime crops match source RGBA and the 490-file registered inventory', async () => {
  const folder = 'art-source/clan-war-v237';
  const audit = await read(folder + '/art-extraction-audit.json');
  assert.equal(audit.runtimeFrames, 30); assert.equal(audit.unitFrames, 24); assert.equal(audit.missionProps, 6);
  assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false); assert.equal(audit.mirrored, false);
  const paths = new Set(), hashes = new Set(), sources = new Map();
  for (const record of audit.frames) {
    assert.match(record.file, /^public\/game\/clan-war\/v237\//);
    assert(!paths.has(record.file)); paths.add(record.file);
    const file = await fs.readFile(record.file); assert.equal(sha(file), record.sha256); hashes.add(sha(file));
    if (!sources.has(record.source)) sources.set(record.source, await fs.readFile(record.source));
    const meta = await sharp(file).metadata(); assert.equal(meta.width, record.width); assert.equal(meta.height, record.height); assert.equal(meta.hasAlpha, true);
    const [left, top, width, height] = record.sourceRect;
    const crop = await sharp(sources.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const runtime = await sharp(file).ensureAlpha().raw().toBuffer();
    assert(crop.equals(runtime), record.file); assert.equal(sha(runtime), record.rawPixelSha256);
    assert(record.fullyTransparentPixels > 0 && record.meaningfulPixels > 0); assert.equal(record.pixelMismatches, 0);
    assert(record.borderMaxAlpha <= 3, 'only sub-visible source edge samples may touch the padded crop boundary');
    assert(record.pivot[0] >= 0 && record.pivot[0] <= record.width && record.pivot[1] >= 0 && record.pivot[1] <= record.height);
  }
  assert.equal(paths.size, 30); assert.equal(hashes.size, 30);
  for (const source of audit.sources) { assert.equal(sha(await fs.readFile(source.file)), source.sha256); for (const reference of source.references ?? []) assert.equal(sha(await fs.readFile(reference.path)), reference.sha256); }
  const art = api.CLAN_WAR_COMBAT_ART_V235;
  const registered = new Set([...art.entries.flatMap(entry => entry.frames.map(frame => frame.src)), ...art.terrain.map(frame => frame.src)].filter(src => src.startsWith('/game/clan-war/v237/')).map(src => path.join('public', src)));
  assert.deepEqual(registered, paths);
  const inventory = await read(folder + '/runtime-inventory.json');
  assert.equal(inventory.runtimePngCount, 490); assert.equal(inventory.addedRuntimePngCount, 30);
  assert.equal(inventory.walkingRolesBothDirections, 29); assert.equal(inventory.attackBindings, 6);
});
