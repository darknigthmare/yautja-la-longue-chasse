import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235';export * from './app/game/systems/clanWarCombatPresentationV237';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const sha = data => createHash('sha256').update(data).digest('hex');

test('new weapon actions use the existing identities and the ordinary combat receipt semantics', () => {
  for (const [unitId, semantic] of [['W3-U11', 'spear-thrust'], ['W3-U13', 'ranged-shot'], ['W3-U26', 'wrist-slash']]) {
    assert.equal(api.combatShotSemanticV237(unitId), semantic);
    for (const facing of ['left', 'right']) {
      const art = api.resolveCombatArtV235(unitId, facing, 'attack', semantic);
      assert.equal(art.motion, 'attack'); assert.equal(art.actionSemantic, semantic);
      assert.equal(art.provenance, 'generated-v244'); assert.equal(art.identityFamily, 'generated-v236');
      assert.equal(art.frames.length, 4); assert.equal(art.fps, 8);
      assert.equal(api.combatFrameV235(art, 0), art.frames[0]);
      assert.equal(api.combatFrameV235(art, 1 / art.fps), art.frames[1]);
      assert.equal(api.combatFrameV235(art, 20), art.frames[3], 'a committed attack ends instead of looping');
      const walk = api.resolveCombatArtV235(unitId, facing, 'walk');
      assert.equal(walk.provenance, 'generated-v236', 'adding an attack must not replace the walking identity');
      assert(walk.frames.every(frame => frame.src.includes('/v236/')));
    }
  }
});

test('U15 net launch is selected only by its dedicated action and never by the normal ranged-shot receipt', () => {
  assert.equal(api.combatShotSemanticV237('W3-U15'), 'ranged-shot');
  for (const facing of ['left', 'right']) {
    const net = api.resolveCombatArtV235('W3-U15', facing, 'attack', 'net-launch');
    assert.equal(net.actionSemantic, 'net-launch'); assert.equal(net.motion, 'attack'); assert.equal(net.frames.length, 4);
    assert.equal(net.provenance, 'generated-v244'); assert.equal(net.identityFamily, 'generated-v236');
    const ordinary = api.resolveCombatArtV235('W3-U15', facing, 'attack', api.combatShotSemanticV237('W3-U15'));
    assert.equal(ordinary.motion, 'idle'); assert.notEqual(ordinary.actionSemantic, 'net-launch');
    assert.equal(api.resolveCombatArtV235('W3-U15', facing, 'walk').provenance, 'generated-v236');
    assert.notEqual(api.resolveCombatArtV235('W3-U15', facing, 'work', 'net-launch').motion, 'attack');
  }
});

test('all four weapon roles use an authored breathing cycle instead of a held walking pose', () => {
  for (const unitId of ['W3-U11', 'W3-U13', 'W3-U15', 'W3-U26']) for (const facing of ['left', 'right']) {
    const idle = api.resolveCombatArtV235(unitId, facing, 'idle');
    assert.equal(idle.motion, 'idle'); assert.equal(idle.provenance, 'generated-v244');
    assert.equal(idle.identityFamily, 'generated-v236'); assert.equal(idle.derivedStill, undefined);
    assert.equal(idle.frames.length, 4); assert.equal(idle.fps, 5);
    assert.equal(api.combatFrameV235(idle, 1 / idle.fps), idle.frames[1]);
    assert.equal(api.combatFrameV235(idle, 4 / idle.fps), idle.frames[0], 'idle breathing repeats in place');
    assert(idle.frames.every(frame => frame.src.includes('/idle-')));
  }
});

test('all lateral frames are separate lossless RGBA crops with their actual footprints inside transparent margins', async () => {
  const audit = JSON.parse(await readFile('art-source/clan-war-v244/art-extraction-audit.json', 'utf8'));
  assert.equal(audit.runtimeFrames, 64); assert.equal(audit.sources.length, 16);
  assert.equal(audit.frames.filter(frame => frame.motion === 'attack').length, 32);
  assert.equal(audit.frames.filter(frame => frame.motion === 'idle').length, 32);
  assert.equal(audit.pixelMismatches, 0); assert.equal(audit.mirrored, false);
  assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false);
  const sources = new Map(), pixels = new Set(), paths = new Set();
  for (const record of audit.frames) {
    const bytes = await readFile(record.file); assert.equal(sha(bytes), record.sha256);
    if (!sources.has(record.source)) sources.set(record.source, await readFile(record.source));
    const [left, top, width, height] = record.sourceRect;
    const expected = await sharp(sources.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, width); assert.equal(info.height, height); assert(data.equals(expected), record.file);
    const rawHash = sha(data); assert.equal(rawHash, record.rawPixelSha256); assert(!pixels.has(rawHash)); pixels.add(rawHash);
    assert(!paths.has(record.file)); paths.add(record.file);
    let transparent = 0, border = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (!alpha) transparent++;
      if (!x || !y || x === width - 1 || y === height - 1) border = Math.max(border, alpha);
    }
    assert(transparent > 0); assert.equal(transparent, record.fullyTransparentPixels);
    assert.equal(border, record.borderMaxAlpha); assert(border <= audit.meaningfulAlphaThreshold);
    assert(record.pivot[0] > 0 && record.pivot[0] < width); assert(record.pivot[1] > 0 && record.pivot[1] < height);
    assert.deepEqual(record.pivot.map((n, i) => n + record.sourceRect[i]), record.sourcePivot);
  }
  assert.equal(paths.size, 64); assert.equal(pixels.size, 64);
});
