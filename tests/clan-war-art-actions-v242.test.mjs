import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235'; export * from './app/game/systems/clanWarArtGalleryPresentationV239';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const root = 'art-source/clan-war-v242';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');

test('tracking and trap work retain the role identity and cannot resolve as a weapon or the wrong support action', () => {
  for (const [unitId, semantic, family] of [['W3-U01', 'track-read', 'generated-v240'], ['W3-U16', 'trap-work', 'generated-v236']]) {
    for (const facing of ['left', 'right']) {
      const work = api.resolveCombatArtV235(unitId, facing, 'work', semantic);
      assert.equal(work.motion, 'work'); assert.equal(work.actionSemantic, semantic);
      assert.equal(work.identityFamily, family); assert.equal(work.provenance, 'generated-v242');
      assert.equal(work.frames.length, 4);
      assert.equal(api.combatFrameV235(work, .125), work.frames[1]);
      assert.equal(api.combatFrameV235(work, .5), work.frames[0]);
      assert.equal(api.resolveCombatArtV235(unitId, facing, 'work', 'field-stabilize').motion, 'idle');
      assert.notEqual(api.resolveCombatArtV235(unitId, facing, 'attack', semantic).motion, 'work');
      const walk = api.resolveCombatArtV235(unitId, facing, 'walk');
      assert.equal(walk.identityFamily ?? walk.provenance, family);
      if (unitId === 'W3-U01') assert(walk.frames.every(frame => frame.src.includes('/v240/')));
    }
  }
});

test('U16 unloaded walking and idle use empty-handed sources while trap carry stays a separate semantic', () => {
  for (const facing of ['left', 'right']) {
    const walk = api.resolveCombatArtV235('W3-U16', facing, 'walk');
    const idle = api.resolveCombatArtV235('W3-U16', facing, 'idle');
    const carry = api.resolveCombatArtV235('W3-U16', facing, 'carry', 'carry-trap');
    assert.equal(walk.actionSemantic, 'unladen-movement');
    assert(walk.frames.every(frame => frame.src.includes('/v242/')));
    assert.equal(idle.motion, 'idle'); assert.equal(idle.derivedStill, true);
    assert.deepEqual(idle.frames, [walk.frames[0]], 'idle reuses a true source frame instead of inventing another PNG');
    assert.equal(carry.actionSemantic, 'carry-trap'); assert.equal(carry.frames.length, 4);
    assert.equal(api.resolveCombatArtV235('W3-U16', facing, 'carry', 'carry-wounded').motion, 'idle');
    assert(api.CLAN_WAR_COMBAT_ART_V235.entries.some(entry => entry.unitId === 'W3-U16' && entry.facing === facing && entry.frames.some(frame => frame.src.includes('/v236/'))), 'historical source remains traceable');
  }
});

test('carried objects attach to recorded hand positions after geometric cropping', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  const records = audit.frames.filter(frame => frame.cargoAnchor);
  assert.equal(records.length, 8);
  for (const record of records) {
    const entry = api.resolveCombatArtV235('W3-U16', record.facing, 'carry', 'carry-trap');
    const frame = entry.frames[record.frameIndex];
    assert.deepEqual(frame.cargoAnchor, record.cargoAnchor);
    assert.deepEqual(frame.cargoAnchor.map((n, i) => n + record.sourceRect[i]), record.sourceCargoAnchor);
    assert(frame.cargoAnchor[0] > 0 && frame.cargoAnchor[0] < frame.width);
    assert(frame.cargoAnchor[1] > 0 && frame.cargoAnchor[1] < frame.pivot[1], 'hand contact is above grounded feet');
  }
});

test('crouched work keeps a standing-equivalent scale rather than inflating to standing height', async () => {
  const units = (await read('app/game/data/clanWarUnitArtV242.json')).entries;
  for (const entry of units.filter(item => item.motion === 'work')) {
    const presentation = api.gallerySequencePresentationV239(entry);
    assert(entry.frames.every(frame => frame.height / entry.referenceBodyHeight < .72));
    for (const [index, frame] of presentation.frames.entries()) {
      assert.equal(frame.scale, presentation.frames[0].scale);
      assert(Math.abs(frame.x + entry.frames[index].pivot[0] * frame.scale) < 1e-8);
      assert(Math.abs(frame.y + entry.frames[index].pivot[1] * frame.scale) < 1e-8);
    }
  }
});

test('two civilian identities have independent left/right cycles outside every combat role', () => {
  assert.equal(api.CLAN_WAR_TRAVELER_ART_V242.length, 4);
  const roles = new Set(api.CLAN_WAR_COMBAT_ART_V235.entries.map(entry => entry.unitId));
  assert.equal(roles.size, 30);
  const paths = new Set();
  for (const id of ['human-traveler-a', 'human-traveler-b']) for (const facing of ['left', 'right']) {
    const art = api.resolveClanWarTravelerV242(id, facing);
    assert(art); assert(!roles.has(id)); assert.equal(api.resolveCombatArtV235(id, facing, 'walk'), null);
    assert.equal(art.semantic, 'independent-travel'); assert.equal(art.frames.length, 4);
    assert.equal(api.clanWarTravelerFrameV242(art, 0), art.frames[0]);
    assert.equal(api.clanWarTravelerFrameV242(art, Number.NaN), art.frames[0]);
    assert.equal(api.clanWarTravelerFrameV242(art, .125), art.frames[1]);
    assert.equal(api.clanWarTravelerFrameV242(art, .5), art.frames[0]);
    for (const frame of art.frames) { assert(!paths.has(frame.src)); paths.add(frame.src); }
  }
  assert.equal(paths.size, 16); assert.equal(api.resolveClanWarTravelerV242('unknown', 'right'), null);
});

test('trap states share scale and pivot while extended inner prongs visibly alter the armed state', async () => {
  const folded = api.getClanWarTerrainV235('mission-trap-folded'), armed = api.getClanWarTerrainV235('mission-trap-set');
  assert(folded && armed); assert.equal(folded.referenceHeight, armed.referenceHeight);
  const audit = await read(`${root}/art-extraction-audit.json`);
  const a = audit.frames.find(frame => frame.id === folded.id), b = audit.frames.find(frame => frame.id === armed.id);
  assert.deepEqual(a.sourcePivot, b.sourcePivot); assert.notEqual(a.rawPixelSha256, b.rawPixelSha256);
  const occupancy = async file => {
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let occupied = 0;
    for (let y = 350; y < 620; y++) for (let x = 600; x < 900; x++) if (data[(y * info.width + x) * 4 + 3] > 16) occupied++;
    return occupied;
  };
  assert(await occupancy(b.source) > await occupancy(a.source) + 8000, 'armed prongs physically occupy the former central opening');
  assert(api.getClanWarTerrainV235('mission-human-tracks'));
  assert(api.getClanWarTerrainV235('mission-prey-tracks'));
});

test('all 52 independent runtime PNGs are exact RGBA crops with real transparency and preserved rejected provenance', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  assert.equal(audit.runtimeFrames, 52); assert.equal(audit.unitFrames, 32); assert.equal(audit.travelerFrames, 16); assert.equal(audit.missionProps, 4);
  assert.equal(audit.retainedOriginals, 16); assert.equal(audit.rejectedGenerations.length, 1);
  assert.equal(audit.rejectedGenerations[0].id, 'u16-carry-left');
  assert.equal(audit.pixelMismatches, 0); assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false);
  assert.equal(audit.mirrored, false);
  const sources = new Map(), hashes = new Set();
  for (const record of audit.frames) {
    const bytes = await readFile(record.file); assert.equal(hash(bytes), record.sha256);
    if (!sources.has(record.source)) sources.set(record.source, await readFile(record.source));
    const [left, top, width, height] = record.sourceRect;
    const crop = await sharp(sources.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, width); assert.equal(info.height, height); assert(data.equals(crop), record.file);
    assert.equal(hash(data), record.rawPixelSha256); assert(!hashes.has(record.rawPixelSha256)); hashes.add(record.rawPixelSha256);
    let transparent = 0, border = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (!alpha) transparent++;
      if (!x || !y || x === width - 1 || y === height - 1) border = Math.max(border, alpha);
    }
    assert(transparent > 0); assert.equal(transparent, record.fullyTransparentPixels); assert.equal(border, record.borderMaxAlpha); assert(border <= 2);
  }
  for (const source of audit.sources) {
    assert.equal(hash(await readFile(source.file)), source.sha256);
    for (const reference of source.references) assert.equal(hash(await readFile(reference.path)), reference.sha256);
  }
  const inventory = await read(`${root}/runtime-inventory.json`);
  assert.equal(inventory.runtimePngCount, 647); assert.equal(inventory.addedRuntimePngCount, 52);
  assert.equal(inventory.walkingRolesBothDirections, 30); assert.equal(inventory.total.travelerFrames, 16);
  assert.equal(inventory.sourcePngCountThisWave, 17);
});
