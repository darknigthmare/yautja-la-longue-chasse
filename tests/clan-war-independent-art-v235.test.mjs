import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const all = api.CLAN_WAR_COMBAT_ART_V235;

test('all thirty roles have genuinely separate left/right files, and missing actions preserve their selected identity', () => {
  for (let n = 1; n <= 30; n++) {
    const id = 'W3-U' + String(n).padStart(2, '0');
    const left = api.resolveCombatArtV235(id, 'left', 'idle'), right = api.resolveCombatArtV235(id, 'right', 'idle');
    assert(left && right, id); assert.notEqual(left.frames[0].src, right.frames[0].src);
    for (const facing of ['left', 'right']) for (const motion of ['idle', 'walk', 'attack']) {
      const art = api.resolveCombatArtV235(id, facing, motion);
      assert.equal(art.unitId, id); assert.equal(art.facing, facing);
      const idle = api.resolveCombatArtV235(id, facing, 'idle');
      assert.equal(art.identityFamily ?? art.provenance, idle.identityFamily ?? idle.provenance,
        'separately generated actions retain their explicitly referenced visual identity');
      for (const seconds of [NaN, -10, 0, 10, Infinity]) assert(art.frames.includes(api.combatFrameV235(art, seconds)));
    }
  }
  const idle = api.resolveCombatArtV235('W3-U09', 'left', 'idle');
  assert.equal(idle.derivedStill, true); assert.equal(idle.frames.length, 1);
  assert.equal(api.resolveCombatArtV235('W3-U09', 'left', 'attack').motion, 'attack');
  assert.equal(api.resolveCombatArtV235('W3-U09', 'right', 'attack').motion, 'attack');
  assert.equal(api.resolveCombatArtV235('UNKNOWN', 'left', 'walk'), null);
});

test('an effect outside its real event interval does not loop unless explicitly authored as looping', () => {
  for (const effect of all.effects) {
    assert.equal(api.getClanWarEffectV235(effect.id, -1), null);
    assert.equal(api.getClanWarEffectV235(effect.id, NaN), null);
    assert.equal(api.getClanWarEffectV235(effect.id, 0).src, effect.frames[0].src);
    const later = api.getClanWarEffectV235(effect.id, effect.frames.length / effect.fps + .001);
    assert.equal(later === null, !effect.loop);
  }
});

test('the 230 runtime PNGs are individual, unique, correctly sized files covered by preserved-pixel audits', async () => {
  const frames = [...all.entries.flatMap(entry => entry.frames), ...all.effects.flatMap(effect => effect.frames), ...all.terrain];
  // This historical audit covers the immutable V235 pack; V236 additions have their own pixel audit.
  const files = new Map(frames.filter(frame => frame.src.startsWith('/game/clan-war/v235/')).map(frame => [frame.src, frame]));
  assert.equal(files.size, 230);
  const auditDirectory = 'art-source/clan-war-v235';
  const old = JSON.parse(await fs.readFile(path.join(auditDirectory, 'existing-extraction-audit.json'), 'utf8'));
  const units = JSON.parse(await fs.readFile(path.join(auditDirectory, 'unit-art-audit.json'), 'utf8'));
  const visual = JSON.parse(await fs.readFile(path.join(auditDirectory, 'visual-extraction-audit.json'), 'utf8'));
  assert.equal(old.generatedNewPoses, 0);
  assert.equal(old.files.length, 92); assert.equal(units.frames.length, 64); assert.equal(visual.files.length, 70);
  const checked = new Set(), hashes = new Set();
  for (const [src, frame] of files) {
    assert.match(src, /^\/game\/clan-war\/v235\/(units|effects|terrain|ground)\/[^.]+.*\.png$/);
    assert(frame.pivot.every(Number.isFinite)); assert(frame.pivot[0] >= 0 && frame.pivot[0] <= frame.width); assert(frame.pivot[1] >= 0 && frame.pivot[1] <= frame.height);
    const bytes = await fs.readFile(path.join('public', src));
    assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16), frame.width); assert.equal(bytes.readUInt32BE(20), frame.height);
    hashes.add(createHash('sha256').update(bytes).digest('hex')); checked.add(src);
  }
  assert.equal(checked.size, 230); assert.equal(hashes.size, 230);
  for (const item of [...old.files, ...visual.files]) {
    assert.equal(item.sourcePixelsSha256, item.runtimePixelsSha256);
    assert.equal(item.pixelsUnchanged, true);
  }
});
