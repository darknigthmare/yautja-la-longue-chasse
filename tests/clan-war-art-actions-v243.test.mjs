import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const root = 'art-source/clan-war-v243';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');

test('ice probing, bracing and true watch use distinct support semantics on the existing identities', () => {
  for (const facing of ['left', 'right']) {
    for (const [unitId, motion, semantic] of [['W3-U24', 'work', 'ice-probe'], ['W3-U24', 'idle', 'polar-watch'], ['W3-U19', 'work', 'ice-brace']]) {
      const art = api.resolveCombatArtV235(unitId, facing, motion, semantic);
      assert.equal(art.motion, motion); assert.equal(art.actionSemantic, semantic);
      assert.equal(art.provenance, 'generated-v243'); assert.equal(art.identityFamily, 'generated-v236');
      assert.equal(art.frames.length, 4); assert.equal(art.derivedStill, undefined);
      assert.equal(api.combatFrameV235(art, 1 / art.fps), art.frames[1]);
      assert.equal(api.combatFrameV235(art, 4 / art.fps), art.frames[0]);
      assert.equal(api.resolveCombatArtV235(unitId, facing, 'work', 'field-stabilize').motion, 'idle');
      assert.equal(api.resolveCombatArtV235(unitId, facing, 'walk').provenance, 'generated-v236');
      assert.notEqual(api.resolveCombatArtV235(unitId, facing, 'attack', semantic).motion, 'work');
    }
    const brace = api.resolveCombatArtV235('W3-U19', facing, 'work', 'ice-brace');
    assert(brace.frames.every(frame => frame.height / brace.referenceBodyHeight < .8), 'kneeling body does not expand to standing height');
  }
});

test('single U17 carrier uses one separate identified U19 patient and preserves the old team semantic', () => {
  assert.equal(api.CLAN_WAR_CASUALTY_ART_V243.length, 4);
  assert.equal(new Set(api.CLAN_WAR_COMBAT_ART_V235.entries.map(entry => entry.unitId)).size, 30, 'patient does not create a recruit');
  const paths = new Set();
  for (const facing of ['left', 'right']) {
    const carrier = api.resolveCombatArtV235('W3-U17', facing, 'carry', 'carry-patient');
    const team = api.resolveCombatArtV235('W3-U17', facing, 'carry', 'carry-wounded');
    assert.equal(carrier.actionSemantic, 'carry-patient'); assert.equal(carrier.frames.length, 4);
    assert(carrier.frames.every(frame => frame.src.includes('/v243/') && frame.passengerAnchor));
    assert.equal(team.actionSemantic, 'carry-wounded'); assert(team.frames.every(frame => frame.src.includes('/v238/')));
    const carried = api.resolveClanWarCasualtyArtV243('W3-U19', facing, 'carried');
    const grounded = api.resolveClanWarCasualtyArtV243('W3-U19', facing, 'ground');
    assert.equal(carried.renderLayer, 'behind-carrier'); assert.equal(grounded.renderLayer, 'ground');
    assert(carried.supportAnchor); assert.equal(grounded.supportAnchor, undefined);
    for (const patient of [carried, grounded]) {
      assert.equal(patient.unitId, 'W3-U19'); assert.equal(patient.identityFamily, 'generated-v236');
      assert(patient.referenceBodyHeight > patient.frame.height * 1.4, 'bent body keeps an adult standing-equivalent scale');
      assert(!paths.has(patient.frame.src)); paths.add(patient.frame.src);
    }
  }
  assert.equal(paths.size, 4);
  assert.equal(api.resolveClanWarCasualtyArtV243('W3-U17', 'left', 'carried'), null);
});

test('passenger and shoulder anchor coordinates survive cropping and one common adult scale produces each rig', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  const rig = await read(`${root}/qa/composition-geometry.json`);
  assert.equal(rig.carrierPatient.length, 8);
  assert.equal(audit.frames.filter(frame => frame.passengerAnchor).length, 8);
  assert.equal(audit.frames.filter(frame => frame.supportAnchor).length, 2);
  for (const record of audit.frames) for (const name of ['Passenger', 'Support']) {
    const key = name[0].toLowerCase() + name.slice(1) + 'Anchor';
    if (!record[key]) continue;
    assert.deepEqual(record[key].map((n, i) => n + record.sourceRect[i]), record[`source${name}Anchor`]);
    assert(record[key][0] > 0 && record[key][0] < record.width);
    assert(record[key][1] > 0 && record[key][1] < record.height);
  }
  for (const record of rig.carrierPatient) {
    const carrier = api.resolveCombatArtV235('W3-U17', record.facing, 'carry', 'carry-patient');
    const patient = api.resolveClanWarCasualtyArtV243('W3-U19', record.facing, 'carried');
    assert.equal(record.carrierScale * carrier.referenceBodyHeight, record.bodyHeight);
    assert.equal(record.patientScale * patient.referenceBodyHeight, record.bodyHeight);
    assert.equal(record.patientSource, patient.frame.src);
  }
});

test('V241 hauling pixels are reused unchanged with actual occupied hand coordinates and one sled hitch', async () => {
  const original = (await read('app/game/data/clanWarUnitArtV241.json')).entries;
  const audit = await read(`${root}/art-extraction-audit.json`);
  assert.equal(audit.reusedHaulFrames.length, 8);
  for (const facing of ['left', 'right']) {
    const old = original.find(entry => entry.unitId === 'W3-U19' && entry.facing === facing && entry.motion === 'work');
    const haul = api.resolveCombatArtV235('W3-U19', facing, 'work', 'cargo-haul');
    assert.equal(haul.provenance, 'generated-v241'); assert.equal(haul.identityFamily, 'generated-v236');
    assert.equal(api.resolveCombatArtV235('W3-U19', facing, 'work').actionSemantic, 'cargo-haul');
    for (const [i, frame] of haul.frames.entries()) {
      const { ropeAnchor, ...unannotated } = frame;
      assert.deepEqual(unannotated, old.frames[i], 'V241 source metadata and pixels remain intact');
      const bytes = await readFile('public' + frame.src), proof = audit.reusedHaulFrames.find(record => record.file === 'public' + frame.src);
      assert.equal(hash(bytes), proof.sha256);
      const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      assert(data[(ropeAnchor[1] * info.width + ropeAnchor[0]) * 4 + 3] > 128, 'rope begins on a real hand pixel');
    }
    const sled = api.getClanWarTerrainV235(`mission-convoy-sled-${facing}`);
    assert(sled.hitchAnchor); assert(sled.hitchAnchor[1] < sled.pivot[1]);
    assert(facing === 'left' ? sled.hitchAnchor[0] < sled.width * .1 : sled.hitchAnchor[0] > sled.width * .9);
  }
  assert.equal(api.getClanWarTerrainV235('mission-convoy-sled-left').referenceHeight, api.getClanWarTerrainV235('mission-convoy-sled-right').referenceHeight);
});

test('ice states and valve positions retain their physical scale and registered canvas anchor', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  for (const ids of [['mission-ice-sound', 'mission-ice-cracked', 'mission-ice-broken', 'mission-ice-support-braced'], ['mission-arsenal-feed-open', 'mission-arsenal-feed-closed']]) {
    const states = ids.map(id => api.getClanWarTerrainV235(id));
    assert(states.every(Boolean)); assert.equal(new Set(states.map(state => state.referenceHeight)).size, 1);
    const records = ids.map(id => audit.frames.find(frame => frame.id === id));
    assert.equal(new Set(records.map(record => record.rawPixelSha256)).size, ids.length);
    for (const record of records) assert.deepEqual(record.sourcePivot, records[0].sourcePivot);
  }
  const count = async id => {
    const file = audit.frames.find(record => record.id === id).source;
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let opaque = 0;
    for (let y = 410; y < 610; y++) for (let x = 520; x < 1050; x++) if (data[(y * info.width + x) * 4 + 3] > 16) opaque++;
    return opaque;
  };
  assert(await count('mission-ice-sound') - await count('mission-ice-broken') > 25000, 'the central break removes substantial ice pixels instead of painting a dark crack');
  for (const id of ['ice-sound', 'ice-broken']) {
    const { data, info } = await sharp(`${root}/sources/${id}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const [x, y] of [[650, 460], [750, 500], [850, 540], [950, 580]]) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      assert(id === 'ice-broken' ? alpha === 0 : alpha > 128, 'interior gap is truly transparent and previously held solid ice');
    }
  }
  assert(api.getClanWarTerrainV235('mission-false-trail'));
  assert(api.getClanWarTerrainV235('mission-arsenal-rack-closed'));
});

test('all 46 PNGs are exact independent RGBA crops; visual and service rejections remain explicit', async () => {
  const audit = await read(`${root}/art-extraction-audit.json`);
  assert.equal(audit.runtimeFrames, 46); assert.equal(audit.unitFrames, 32); assert.equal(audit.casualtyFrames, 4); assert.equal(audit.missionProps, 10);
  assert.equal(audit.retainedOriginals, 22); assert.equal(audit.rejectedGenerations.length, 3); assert.equal(audit.failedGenerations.length, 3);
  assert.equal(audit.pixelMismatches, 0); assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false); assert.equal(audit.mirrored, false);
  const sources = new Map(), hashes = new Set();
  for (const record of audit.frames) {
    const bytes = await readFile(record.file); assert.equal(hash(bytes), record.sha256);
    if (!sources.has(record.source)) sources.set(record.source, await readFile(record.source));
    const [left, top, width, height] = record.sourceRect;
    const expected = await sharp(sources.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, width); assert.equal(info.height, height); assert(data.equals(expected), record.file);
    assert.equal(hash(data), record.rawPixelSha256); assert(!hashes.has(record.rawPixelSha256)); hashes.add(record.rawPixelSha256);
    let empty = 0, border = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (!alpha) empty++;
      if (!x || !y || x === width - 1 || y === height - 1) border = Math.max(border, alpha);
    }
    assert(empty > 0); assert.equal(empty, record.fullyTransparentPixels); assert.equal(border, record.borderMaxAlpha); assert(border <= 2);
  }
  for (const source of audit.sources) {
    assert.equal(hash(await readFile(source.file)), source.sha256);
    for (const reference of source.references) assert.equal(hash(await readFile(reference.path)), reference.sha256);
  }
  for (const rejected of audit.rejectedGenerations) {
    assert.equal(hash(await readFile(rejected.source)), rejected.sha256);
    assert(!audit.frames.some(frame => frame.source === rejected.source));
  }
  for (const failure of audit.failedGenerations) assert.equal(failure.status, 'tool-rejected-no-image');
  const inventory = await read(`${root}/runtime-inventory.json`);
  assert.equal(inventory.runtimePngCount, 693); assert.equal(inventory.previousWaveRuntimePngCount, 647); assert.equal(inventory.addedRuntimePngCount, 46);
  assert.equal(inventory.walkingRolesBothDirections, 30); assert.equal(inventory.total.casualtyPoses, 4); assert.equal(inventory.sourcePngCountThisWave, 25);
});
