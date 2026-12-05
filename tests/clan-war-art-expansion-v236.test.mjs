import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235';export * from './app/game/systems/clanWarDirectionalArtV236';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');

test('RTS headings select eight real screen-space views after isometric projection', () => {
  const directions = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  for (const [index, expected] of directions.entries()) {
    const theta = index * Math.PI / 4;
    const worldAngle = Math.atan2(Math.sin(theta) / .38 - Math.cos(theta) / .74, Math.sin(theta) / .38 + Math.cos(theta) / .74);
    assert.equal(api.rtsSpriteDirectionV236(worldAngle), expected);
    assert.equal(api.rtsSpriteDirectionV236(worldAngle + 8 * Math.PI), expected);
    for (const role of ['W3-U02', 'W3-U07', 'W3-U14']) {
      const art = api.resolveDirectionalArtV236(role, worldAngle);
      assert.equal(art.direction, expected); assert.equal(art.motion, 'idle'); assert.equal(art.frames.length, 1);
    }
  }
  assert.equal(api.resolveDirectionalArtV236('W3-U01', 0), null);
  assert.equal(api.rtsSpriteDirectionV236(NaN), 'SE');
});

test('new role walks resolve without inventing an attack or replacing their generated identity', async () => {
  const manifest = await read('app/game/data/clanWarUnitArtV236.json');
  assert.equal(manifest.humanArtValidated, false); assert.equal(manifest.canonCertified, false);
  const roles = [...new Set(manifest.entries.map(entry => entry.unitId))].sort();
  const expected = [3, 4, 6, 8, 10, 11, 12, 13, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30].map(id => `W3-U${String(id).padStart(2, '0')}`);
  assert.deepEqual(roles, expected); assert.equal(manifest.entries.length, 46);
  assert.equal(manifest.entries.reduce((sum, entry) => sum + entry.frames.length, 0), 184);
  assert(manifest.entries.every(entry => entry.motion === 'walk'), 'V236 contains no authored idle or attack cycles; later generations do not change its historical coverage');
  const v244Semantics = { 'W3-U11': 'spear-thrust', 'W3-U13': 'ranged-shot', 'W3-U15': 'net-launch', 'W3-U26': 'wrist-slash' };
  for (const role of roles) for (const facing of ['left', 'right']) {
    const walk = api.resolveCombatArtV235(role, facing, 'walk');
    assert.equal(walk.motion, 'walk'); assert.equal(walk.frames.length, 4); assert.equal(new Set(walk.frames.map(frame => frame.src)).size, 4);
    const idle = api.resolveCombatArtV235(role, facing, 'idle'), attack = api.resolveCombatArtV235(role, facing, 'attack', v244Semantics[role]);
    if (role === 'W3-U24') {
      assert.equal(idle.frames.length, 4); assert.equal(idle.actionSemantic, 'polar-watch');
      assert.equal(idle.provenance, 'generated-v243'); assert.equal(idle.identityFamily, 'generated-v236');
      assert.equal(idle.derivedStill, undefined);
    } else if (v244Semantics[role]) {
      assert.equal(walk.provenance, 'generated-v236', 'the added V244 guard preserves this role\'s original walk');
      assert.equal(idle.motion, 'idle'); assert.equal(idle.frames.length, 4); assert.equal(idle.fps, 5);
      assert.equal(idle.provenance, 'generated-v244'); assert.equal(idle.identityFamily, 'generated-v236');
      assert.equal(idle.derivedStill, undefined, 'an authored V244 guard replaces the former held walking pose');
    } else {
      assert.equal(idle.frames.length, 1); assert.equal(idle.derivedStill, true);
    }
    if (role === 'W3-U08' || role === 'W3-U10') {
      assert.equal(attack.motion, 'attack'); assert.equal(attack.provenance, 'generated-v239');
      assert.equal(attack.identityFamily, walk.identityFamily ?? walk.provenance);
      assert.equal(attack.actionSemantic, role === 'W3-U08' ? 'wrist-blade-strike' : 'shield-bash');
    } else if (v244Semantics[role]) {
      assert.equal(attack.motion, 'attack'); assert.equal(attack.frames.length, 4);
      assert.equal(attack.provenance, 'generated-v244'); assert.equal(attack.actionSemantic, v244Semantics[role]);
      assert.equal(attack.identityFamily, walk.identityFamily ?? walk.provenance);
    } else {
      assert.equal(attack.motion, 'idle'); assert.equal(attack.provenance, role === 'W3-U24' ? 'generated-v243' : walk.provenance);
    }
    if (role === 'W3-U15') {
      const ordinaryShot = api.resolveCombatArtV235(role, facing, 'attack', 'ranged-shot');
      assert.equal(ordinaryShot.motion, 'idle'); assert.equal(ordinaryShot.provenance, 'generated-v244');
      assert.notEqual(ordinaryShot.actionSemantic, 'net-launch', 'the dedicated net does not fill the missing ordinary ranged attack');
    }
    assert.equal(api.combatFrameV235(walk, 4 / walk.fps).src, walk.frames[0].src);
  }
});

test('new VFX lifetimes and independent finished/destroyed structures keep distinct resources', () => {
  for (const id of ['construction-dust', 'cover-break', 'brace-impact', 'net-snare']) {
    const entry = api.CLAN_WAR_COMBAT_ART_V235.effects.find(entry => entry.id === id);
    assert.equal(entry.frames.length, 4); assert.equal(entry.loop, id === 'construction-dust');
    assert.equal(api.getClanWarEffectV235(id, -1), null);
    assert.equal(api.getClanWarEffectV235(id, 4 / entry.fps) === null, !entry.loop);
  }
  for (const id of ['W3-S01', 'W3-S06', 'W3-S07']) {
    const ready = api.getClanWarTerrainV235(id + '-ready'), destroyed = api.getClanWarTerrainV235(id + '-destroyed');
    assert(ready && destroyed); assert.notEqual(ready.src, destroyed.src);
  }
});

test('every V236 PNG matches its original RGBA crop, alpha, dimensions and provenance audit', async () => {
  const folder = 'art-source/clan-war-v236';
  const units = await read(folder + '/unit-art-audit.json');
  const directions = await read(folder + '/directional-extraction-audit.json');
  const effects = await read(folder + '/tactical-fx-extraction-audit.json');
  const structures = await read(folder + '/structure-extraction-audit.json');
  assert.equal(directions.files.length, 24); assert.equal(effects.files.length, 16); assert.equal(structures.files.length, 6);
  const records = [
    ...units.frames.map(frame => ({ ...frame, src: frame.file.replace(/^public/, ''), fileSha256: frame.sha256, pixelSha256: frame.rawPixelSha256 })),
    ...directions.files.map(frame => ({ ...frame, source: folder + '/' + frame.source })),
    ...effects.files.map(frame => ({ ...frame, source: effects.sourceFile })),
    ...structures.files.map(frame => ({ ...frame, source: structures.sourceFile })),
  ];
  const sources = new Map(), files = new Set(), hashes = new Set();
  for (const record of records) {
    assert.match(record.src, /^\/game\/clan-war\/v236\//);
    assert(!files.has(record.src)); files.add(record.src);
    if (!sources.has(record.source)) sources.set(record.source, await fs.readFile(record.source));
    const source = sources.get(record.source), file = await fs.readFile(path.join('public', record.src));
    assert.equal(sha(file), record.fileSha256); assert(!hashes.has(sha(file))); hashes.add(sha(file));
    const metadata = await sharp(file).metadata(); assert.equal(metadata.width, record.width); assert.equal(metadata.height, record.height); assert.equal(metadata.hasAlpha, true);
    const [left, top, width, height] = record.sourceRect;
    const crop = await sharp(source).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const runtime = await sharp(file).ensureAlpha().raw().toBuffer();
    assert.equal(sha(runtime), record.pixelSha256); assert(crop.equals(runtime), record.src);
    let transparent = 0, visible = 0;
    for (let i = 3; i < runtime.length; i += 4) { if (runtime[i] === 0) transparent++; if (runtime[i] > 16) visible++; }
    assert(transparent > 0 && visible > 0, record.src);
  }
  const manifestFiles = new Set([
    ...api.CLAN_WAR_COMBAT_ART_V235.entries.flatMap(entry => entry.frames.map(frame => frame.src)),
    ...api.CLAN_WAR_COMBAT_ART_V235.effects.flatMap(entry => entry.frames.map(frame => frame.src)),
    ...api.CLAN_WAR_COMBAT_ART_V235.terrain.map(frame => frame.src),
    ...api.CLAN_WAR_DIRECTIONAL_ART_V236.flatMap(entry => entry.frames.map(frame => frame.src)),
  ].filter(src => src.startsWith('/game/clan-war/v236/')));
  assert.deepEqual(manifestFiles, files); assert.equal(files.size, 230);
  const inventory = await read(folder + '/runtime-inventory.json');
  assert.equal(inventory.runtimePngCount, 460); assert.equal(inventory.addedRuntimePngCount, 230);
  assert.equal(inventory.walkingRolesBothDirections, 29);
  assert.deepEqual(new Set(inventory.files.filter(file => file.src.startsWith('/game/clan-war/v236/')).map(file => file.src)), files);
});
