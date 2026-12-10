import assert from 'node:assert/strict';
import {assertClanWarPublishedInventory20261208} from './helpers/clan-war-published-source-inventory-20261208.mjs';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235'; export * from './app/game/systems/clanWarCombatPresentationV237'; export * from './app/game/systems/clanWarArtGalleryPresentationV239';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');
const gitHash = data => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
const root = 'art-source/clan-war-v241';

test('artisan and hauler work resolves on the existing identity without replacing walk or attack semantics', () => {
  for (const [unitId, semantic, family] of [['W3-U20', 'artisan-work', 'generated-v235'], ['W3-U19', 'cargo-haul', 'generated-v236']]) {
    for (const facing of ['left', 'right']) {
      const work = api.resolveCombatArtV235(unitId, facing, 'work', semantic);
      const walk = api.resolveCombatArtV235(unitId, facing, 'walk');
      const idle = api.resolveCombatArtV235(unitId, facing, 'idle');
      assert.equal(work.motion, 'work'); assert.equal(work.frames.length, 4);
      assert.equal(work.actionSemantic, semantic); assert.equal(work.provenance, 'generated-v241');
      assert.equal(work.identityFamily, family); assert.equal(walk.identityFamily ?? walk.provenance, family);
      assert.equal(walk.motion, 'walk'); assert(walk.frames.every(frame => !frame.src.includes('/v241/')));
      assert.equal(idle.motion, 'idle');
      assert.equal(api.combatFrameV235(work, .125).src, work.frames[1].src);
      assert.equal(api.combatFrameV235(work, .5).src, work.frames[0].src);
      assert.equal(api.resolveCombatArtV235(unitId, facing, 'work', 'field-stabilize').motion, 'idle');
      assert.equal(api.resolveCombatArtV235(unitId, facing, 'attack', semantic).motion, 'idle', 'work cannot become a weapon action');
    }
  }
});

test('cargo carrying is distinct from wounded carrying and from working in place', () => {
  for (const facing of ['left', 'right']) {
    const cargo = api.resolveCombatArtV235('W3-U19', facing, 'carry', 'carry-cargo');
    const patient = api.resolveCombatArtV235('W3-U17', facing, 'carry', 'carry-wounded');
    assert.equal(cargo.motion, 'carry'); assert.equal(cargo.frames.length, 4);
    assert.equal(cargo.actionSemantic, 'carry-cargo'); assert.equal(cargo.identityFamily, 'generated-v236');
    assert(cargo.frames.every(frame => frame.src.includes(`/v241/units/u19/${facing}/carry-`)));
    assert.equal(patient.actionSemantic, 'carry-wounded'); assert(patient.frames.every(frame => frame.src.includes('/v238/')));
    assert.equal(api.resolveCombatArtV235('W3-U19', facing, 'carry', 'carry-wounded').motion, 'idle');
    assert.equal(api.resolveCombatArtV235('W3-U17', facing, 'carry', 'carry-cargo').motion, 'idle');
    assert.notEqual(api.resolveCombatArtV235('W3-U19', facing, 'work', 'cargo-haul').frames[0].src, cargo.frames[0].src);
  }
});

test('beacon states keep one tower scale and the removed lens genuinely leaves empty space', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  const states = ['active', 'off', 'damaged', 'empty'].map(state => api.getClanWarTerrainV235('mission-beacon-tower-' + state));
  assert(states.every(Boolean));
  assert.equal(new Set(states.map(state => state.referenceHeight)).size, 1);
  const records = ['active', 'off', 'damaged', 'empty'].map(state => audit.frames.find(frame => frame.id === 'mission-beacon-tower-' + state));
  for (const record of records) assert.deepEqual(record.sourcePivot, records[0].sourcePivot);
  assert(states[3].height < states[0].height * .85, 'empty tower is shorter and is not enlarged to replace the full tower');
  const originals = new Map(await Promise.all(records.map(async record => [record.id, await sharp(record.source).ensureAlpha().raw().toBuffer({ resolveWithObject: true })])));
  const opacity = source => {
    let count = 0;
    for (let y = 40; y < 285; y++) for (let x = 460; x < 780; x++) if (source.data[(y * source.info.width + x) * 4 + 3] > 16) count++;
    return count;
  };
  assert(opacity(originals.get('mission-beacon-tower-active')) > 30000);
  assert.equal(opacity(originals.get('mission-beacon-tower-empty')), 0, 'removed module is transparent instead of duplicated on the tower');
  const lens = api.getClanWarTerrainV235('mission-beacon-lens');
  assert(lens && lens.referenceHeight > 0);
  assert.notEqual(lens.src, states[0].src);
});

test('each support sheet has a fixed scale and a grounded anchor across all four frames', async () => {
  const manifest = await read('app/game/data/clanWarUnitArtV241.json');
  const audit = await read(`${root}/art-extraction-audit.json`);
  assert.equal(manifest.entries.length, 6);
  for (const entry of manifest.entries) {
    const presentation = api.gallerySequencePresentationV239(entry);
    for (const [index, frame] of presentation.frames.entries()) {
      const source = entry.frames[index];
      assert.equal(frame.scale, presentation.frames[0].scale);
      assert(Math.abs(frame.x + source.pivot[0] * frame.scale) < 1e-8);
      assert(Math.abs(frame.y + source.pivot[1] * frame.scale) < 1e-8);
      const record = audit.frames.find(record => record.file === 'public' + source.src);
      assert(record);
      assert.equal(record.pivot[1] + record.sourceRect[1], record.sourcePivot[1]);
    }
  }
});

test('all twenty-nine runtime PNGs are exact independent RGBA crops with real transparency and preserved sources', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  assert.equal(audit.runtimeFrames, 29); assert.equal(audit.unitFrames, 24); assert.equal(audit.missionProps, 5);
  assert.equal(audit.retainedOriginals, 11); assert.equal(audit.pixelMismatches, 0);
  assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false); assert.equal(audit.mirrored, false);
  const sources = new Map(), hashes = new Set(), paths = new Set();
  for (const record of audit.frames) {
    const bytes = await readFile(record.file);
    assert.equal(hash(bytes), record.sha256); assert.equal(gitHash(bytes), record.gitBlobSha1);
    if (!sources.has(record.source)) sources.set(record.source, await readFile(record.source));
    const [left, top, width, height] = record.sourceRect;
    const crop = await sharp(sources.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, width); assert.equal(info.height, height); assert(data.equals(crop), record.file);
    assert.equal(hash(data), record.rawPixelSha256); assert.equal(record.pixelMismatches, 0);
    let transparent = 0, opaque = 0, borderMaxAlpha = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (!a) transparent++; if (a > 128) opaque++;
      if (!x || !y || x === width - 1 || y === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, a);
    }
    assert(transparent > 0 && opaque > 0); assert.equal(transparent, record.fullyTransparentPixels);
    assert.equal(borderMaxAlpha, record.borderMaxAlpha); assert(borderMaxAlpha <= 1);
    assert(record.pivot[0] >= 0 && record.pivot[0] < width && record.pivot[1] >= 0 && record.pivot[1] < height);
    assert(!hashes.has(hash(data)), 'no duplicate pose'); hashes.add(hash(data)); paths.add(record.file);
  }
  assert.equal(paths.size, 29); assert.equal(hashes.size, 29);
  for (const source of audit.sources) {
    assert.equal(hash(await readFile(source.file)), source.sha256); assert.equal(source.sourceMatchesToolOutput, true);
    assert(!paths.has(source.file), 'original sheets are not counted as independent runtime images');
  }
  const registered = new Set([
    ...api.CLAN_WAR_COMBAT_ART_V235.entries.flatMap(entry => entry.frames.map(frame => frame.src)),
    ...api.CLAN_WAR_COMBAT_ART_V235.terrain.map(entry => entry.src),
  ].filter(src => src.startsWith('/game/clan-war/v241/')).map(src => 'public' + src));
  assert.deepEqual(registered, paths);
  await assertClanWarPublishedInventory20261208(241, paths, audit.sources);
});

