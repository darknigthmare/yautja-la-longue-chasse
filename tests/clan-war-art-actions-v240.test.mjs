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
const root = 'art-source/clan-war-v240';

test('U01 resolves coherent walk, committed ranged action and stationary idle on both sides', () => {
  assert.equal(api.combatShotSemanticV237('W3-U01'), 'ranged-shot');
  for (const facing of ['left', 'right']) {
    const walk = api.resolveCombatArtV235('W3-U01', facing, 'walk');
    const attack = api.resolveCombatArtV235('W3-U01', facing, 'attack', 'ranged-shot');
    const idle = api.resolveCombatArtV235('W3-U01', facing, 'idle');
    assert.equal(walk.motion, 'walk'); assert.equal(attack.motion, 'attack');
    assert.equal(walk.frames.length, 4); assert.equal(attack.frames.length, 4);
    assert.equal(walk.identityFamily, 'generated-v240'); assert.equal(attack.identityFamily, walk.identityFamily);
    assert.equal(idle.identityFamily, walk.identityFamily); assert.equal(idle.motion, 'idle');
    assert.equal(idle.frames.length, 1); assert.equal(idle.derivedStill, true);
    assert.equal(attack.actionSemantic, 'ranged-shot');
    assert(walk.frames.every(frame => frame.src.includes(`/v240/units/u01/${facing}/walk-`)));
    assert(attack.frames.every(frame => frame.src.includes(`/v240/units/u01/${facing}/attack-`)));
    assert.equal(api.combatFrameV235(walk, .125).src, walk.frames[1].src);
    assert.equal(api.combatFrameV235(walk, .5).src, walk.frames[0].src);
    assert.equal(api.combatFrameV235(attack, 10).src, attack.frames[3].src, 'a firing action cannot loop without another event');
    assert.equal(api.combatFrameV235(idle, 10).src, idle.frames[0].src, 'idle does not walk in place');
    const wrongAction = api.resolveCombatArtV235('W3-U01', facing, 'attack', 'shield-bash');
    assert.equal(wrongAction.motion, 'idle', 'another weapon action does not borrow this ranged animation');
  }
});

test('U01 frame timing follows actual shot receipts and stays frozen when simulation time does not advance', () => {
  const state = { mission: { id: 'W3-RTS14' }, time: 0, nextEffect: 1, effects: [] };
  const presentation = api.updateCombatPresentationV237(undefined, state);
  assert.equal(presentation.shots.size, 0);
  state.time = .1; state.nextEffect = 2;
  state.effects = [{ id: 1, kind: 'shot', side: 'ally', sourceId: 'scout', x: 0, y: 0, toX: 10, toY: 0, life: .22 }];
  api.updateCombatPresentationV237(presentation, state);
  const shot = presentation.shots.get('scout');
  assert(shot); assert.equal(shot.eventId, 1);
  const art = api.resolveCombatArtV235('W3-U01', 'right', 'attack', 'ranged-shot');
  const frozen = api.combatFrameV235(art, state.time - shot.at).src;
  api.updateCombatPresentationV237(presentation, state);
  assert.equal(api.combatFrameV235(art, state.time - presentation.shots.get('scout').at).src, frozen);
  state.time += .125;
  api.updateCombatPresentationV237(presentation, state);
  assert.equal(api.combatFrameV235(art, state.time - shot.at).src, art.frames[1].src);
  assert.equal(api.updateCombatPresentationV237(undefined, state).shots.size, 0, 'reload never invents historical fire');
});

test('four cargo states resolve with stable paired scales and no replacement of the existing transport', async () => {
  const manifest = await read('app/game/data/clanWarMissionArtV240.json');
  assert.equal(manifest.terrain.length, 4);
  for (const [first, second] of [
    ['mission-cargo-winch-idle', 'mission-cargo-winch-active'],
    ['mission-cargo-crate-ground', 'mission-cargo-crate-secured'],
  ]) {
    const a = api.getClanWarTerrainV235(first), b = api.getClanWarTerrainV235(second);
    assert(a && b); assert.notEqual(a.src, b.src);
    assert(a.referenceHeight > 0); assert.equal(a.referenceHeight, b.referenceHeight);
    assert.equal(a.width - a.pivot[0] > 0, true); assert.equal(b.height - b.pivot[1] > 0, true);
  }
  assert(api.getClanWarTerrainV235('mission-coastal-transport').src.includes('/v238/'));
  assert(api.getClanWarTerrainV235('mission-dock-lever-idle').src.includes('/v239/'));
});

test('all twenty runtime PNGs are exact independent RGBA crops with real transparency and preserved sources', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  assert.equal(audit.runtimeFrames, 20); assert.equal(audit.unitFrames, 16); assert.equal(audit.missionProps, 4);
  assert.equal(audit.retainedOriginals, 6); assert.equal(audit.pixelMismatches, 0);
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
  assert.equal(paths.size, 20); assert.equal(hashes.size, 20);
  for (const source of audit.sources) {
    assert.equal(hash(await readFile(source.file)), source.sha256); assert.equal(source.sourceMatchesToolOutput, true);
    assert(!paths.has(source.file), 'original sheets are not counted as independent runtime images');
  }
  const registered = new Set([
    ...api.CLAN_WAR_COMBAT_ART_V235.entries.flatMap(entry => entry.frames.map(frame => frame.src)),
    ...api.CLAN_WAR_COMBAT_ART_V235.terrain.map(entry => entry.src),
  ].filter(src => src.startsWith('/game/clan-war/v240/')).map(src => 'public' + src));
  assert.deepEqual(registered, paths);
  await assertClanWarPublishedInventory20261208(240, paths, audit.sources);
});

test('rejected and superseded jobs stay excluded while each sequence has a common scale and pivot', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  assert.equal(audit.rejectedGenerations.filter(job => job.rejection?.stage === 'output').length, 3);
  assert.equal(audit.rejectedGenerations.filter(job => job.status === 'rejected-alpha-halo').length, 1);
  assert.equal(audit.unselectedGenerations.length, 2);
  const used = new Set(audit.sources.map(source => source.jobId));
  for (const job of [...audit.rejectedGenerations, ...audit.unselectedGenerations]) assert(!used.has(job.id));
  const manifest = await read('app/game/data/clanWarUnitArtV240.json');
  assert.equal(manifest.entries.length, 4);
  for (const entry of manifest.entries) {
    const presentation = api.gallerySequencePresentationV239(entry);
    for (const [index, frame] of presentation.frames.entries()) {
      const source = entry.frames[index];
      assert.equal(frame.scale, presentation.frames[0].scale);
      assert(Math.abs(frame.x + source.pivot[0] * frame.scale) < 1e-8);
      assert(Math.abs(frame.y + source.pivot[1] * frame.scale) < 1e-8);
    }
  }
});
