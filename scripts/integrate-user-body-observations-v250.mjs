/** Add only the three supplied-body exports; keep earlier catalogue records intact. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, access, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const production = 'production/user-body-observations-20261208/';
const names = ['spiked-tail', 'hornhead', 'bone-crown'];
const records = await Promise.all(names.map(async name => JSON.parse(await readFile(
  root + production + name + '/compiled/observations-' + name + '.json', 'utf8'))));
const read = async path => JSON.parse(await readFile(root + path, 'utf8'));
const bodyPath = 'app/game/data/userHunterVariants.json';
const arsenalPath = 'app/game/data/producedArsenal.json';
const [bodies, arsenal] = await Promise.all([read(bodyPath), read(arsenalPath)]);
const originalBodies = structuredClone(bodies), originalArsenal = structuredClone(arsenal);
assert.equal(bodies.schemaVersion, 1);
assert.equal(arsenal.schemaVersion, 1);
const bodyIds = new Set(names.map(name => 'observations-' + name));
const ownPart = item => [...bodyIds].some(id => item.id.startsWith(id + '-'));
const ownWeapon = item => item.id.startsWith('user-observations-bone-crown-weapon-');

function replaceOwned(old, additions, owns) {
  assert.ok(additions.every(owns), 'An export attempted to replace an unrelated identity');
  const result = [...old.filter(item => !owns(item)), ...additions];
  assert.equal(new Set(result.map(item => item.id)).size, result.length, 'Duplicate ID');
  assert.deepEqual(result.filter(item => !owns(item)), old.filter(item => !owns(item)));
  return result;
}
for (const [index, record] of records.entries()) {
  assert.equal(record.variant.id, 'observations-' + names[index]);
  assert.equal(record.verification.bodyPartCount, 15);
  assert.equal(record.verification.bodyReconstructionMaxRGBAError, 0);
  assert.ok(record.parts.every(part => part.variantId === record.variant.id));
  const urls = [record.variant.fullBodySrc, record.variant.referenceSrc,
    ...record.parts.map(part => part.src), ...record.weaponAssets.map(asset => asset.src)];
  for (const url of urls) {
    assert.ok(typeof url === 'string' && url.startsWith('/assets/') && !url.includes('..'), 'Invalid asset URL');
    await access(root + 'public' + url);
  }
}
bodies.variants = replaceOwned(bodies.variants, records.map(record => record.variant), item => bodyIds.has(item.id));
bodies.parts = replaceOwned(bodies.parts, records.flatMap(record => record.parts), ownPart);
arsenal.entries = replaceOwned(arsenal.entries, records.flatMap(record => record.weapons), ownWeapon);
arsenal.assets = replaceOwned(arsenal.assets, records.flatMap(record => record.weaponAssets), ownWeapon);
for (const record of records) for (const weaponId of record.variant.weaponEntryIds) {
  assert.ok(arsenal.entries.some(entry => entry.id === weaponId), 'Missing linked arsenal entry: ' + weaponId);
}
const stableHash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const historicalBodies = { ...bodies, variants: bodies.variants.filter(item => !bodyIds.has(item.id)),
  parts: bodies.parts.filter(item => !ownPart(item)) };
const historicalArsenal = { ...arsenal, entries: arsenal.entries.filter(item => !ownWeapon(item)),
  assets: arsenal.assets.filter(item => !ownWeapon(item)) };
const report = {
  variantCount: bodies.variants.length, partCount: bodies.parts.length,
  arsenalEntryCount: arsenal.entries.length, arsenalAssetCount: arsenal.assets.length,
  addedVariantIds: [...bodyIds], addedParts: records.reduce((sum, record) => sum + record.parts.length, 0),
  addedArsenalChoices: records.reduce((sum, record) => sum + record.weapons.length, 0),
  preservedBodyRecords: historicalBodies.variants.length,
  preservedPartRecords: historicalBodies.parts.length,
  previousBodiesSha256: stableHash(historicalBodies), previousArsenalSha256: stableHash(historicalArsenal),
  mutatesSaveOrInventory: false,
};
if (process.argv.includes('--check')) {
  assert.deepEqual(bodies, originalBodies, 'Body catalogue is out of sync with compiled records');
  assert.deepEqual(arsenal, originalArsenal, 'Arsenal catalogue is out of sync with compiled records');
} else {
  await writeFile(root + bodyPath, JSON.stringify(bodies, null, 2) + '\n');
  await writeFile(root + arsenalPath, JSON.stringify(arsenal, null, 2) + '\n');
  await mkdir(root + production + 'integration', { recursive: true });
  await writeFile(root + production + 'integration/catalogue.json', JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify(report, null, 2));
