import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readdirSync, readFileSync} from 'node:fs';
import {join, sep} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {openBaseA03} from '../app/game/spee/adapters/base/readOnlyA03.ts';

const consumer = 'yautja-la-longue-chasse', collection = 'long-hunters';
const key = local_id => ({consumer, collection, local_id});
const film = 'yautja-film-jungle-hunter', phg = 'yautja-game-phg-class-jungle-hunter-87';
const comic = 'yautja-print-broken-tusk', novel = 'yautja-print-dachande';
const header = {schema: 'yautja-base/snapshot-v1', version: '0.1.0', as_of: '2026-11-06', dataset_sha256: 'a'.repeat(64)};
const options = {consumer, include_fan: false, verified_only: false};
const origin = {repository: 'fixture/game', path: 'hunters.ts', commit: 'b'.repeat(40)};

// A small, synthetic graph. No producer, published file, lock, or real profile required.
function fixture() {
  const source = {...origin, visibility: 'public'};
  const entity = (id, continuity, verification = 'partial') => ({id, name: id, kind: 'character', aliases: [],
    origin: 'licensed', continuity, work_ids: [`work-${continuity}`], source_ids: ['src'], verification,
    summary: 'fiction', notes: '', visual_notes: [], visual_fidelity_verified: false,
    traits: [{label: 'test', value: 1, verification: 'verified', source_ids: ['src']}]});
  const binding = (local, target, target_verification = 'partial') => ({...key(local), id: `binding-${target}`,
    entity_id: target, target_verification, relationship: 'documentary_reference', source, visual_fidelity_verified: false});
  const edge = (from_id, to_id, relationship) => ({id: `edge-${from_id}`, from_id, to_id, relationship,
    verification: 'partial', source_ids: ['src'], note: 'test'});
  return {
    ...header,
    policy: {...options, scope: 'documentary-reference', canon_universality_asserted: false,
      visual_fidelity_verified: false, gameplay_balance_included: false, imports_are_not_runtime_installation: true},
    sources: [{id: 'src', title: 'Fixture', publisher: 'Test', source_type: 'project',
      supports: 'Test', checked_at: header.as_of, url: 'https://fixture.invalid/'}],
    works: ['film', 'game', 'comic', 'novel'].map(medium => ({id: `work-${medium}`, medium, title: medium,
      year: null, continuity: medium, origin: 'licensed', verification: 'verified_metadata', source_ids: ['src'], notes: ''})),
    entities: [entity(film, 'film'), entity(phg, 'game'), entity(comic, 'comic', 'verified'), entity(novel, 'novel')],
    bindings: [binding('jungle-hunter', film), binding('broken-tusk', comic, 'verified'), binding('broken-tusk', novel)],
    relations: [edge(phg, film, 'game_variant_of'), edge(novel, comic, 'adaptation_counterpart')],
    coverage: [{id: 'coverage', work_id: 'work-film', area: 'test', status: 'partial', remaining: []}],
    external_identities: [{id: 'external', namespace: 'alien_base', external_id: 'other', entity_id: film, source}],
  };
}

// Like Base, the double silently drops missing targets and allows collection-less lookups.
function registry({entities, bindings, relations}) {
  return {
    resolveLocal(owner, localId, scope) {
      const rows = bindings.filter(b => b.consumer === owner && b.local_id === localId && (!scope || b.collection === scope));
      return rows.map(b => entities.find(e => e.id === b.entity_id)).filter(Boolean);
    },
    relations(id) { return relations.filter(r => r.from_id === id || r.to_id === id); },
  };
}

const encode = data => Buffer.from(JSON.stringify(data));
function pin(bytes) {
  return {...header, options: {...options}, collection,
    file: {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')}};
}
function open(data = fixture()) {
  const bytes = encode(data);
  return openBaseA03(bytes, pin(bytes), registry);
}
function unexpectedRegistry() { assert.fail('registry constructed before validation'); }

test('temple-guard keeps its local ID and has no substitute', async () => {
  const reader = await open();
  const local = key('temple-guard');
  assert.deepEqual(reader.resolve(local), {...local, status: 'unmapped', candidates: [], relations: []});
});

test('jungle-hunter has one partial film binding; PHG 87 is only an incoming relation', async () => {
  const reader = await open();
  const local = key('jungle-hunter');
  assert.deepEqual(reader.resolve(local), {...local, status: 'unique',
    candidates: [{id: film, verification: 'partial', origin: 'licensed', continuity: 'film', work_ids: ['work-film'],
      source_ids: ['src'], binding_id: `binding-${film}`, source: origin}],
    relations: [{id: `edge-${phg}`, from_id: phg, to_id: film, relationship: 'game_variant_of',
      verification: 'partial', source_ids: ['src']}],
  });
});

test('broken-tusk stays ambiguous in both orders, with two continuities and one shared edge', async () => {
  const data = fixture();
  const local = key('broken-tusk');
  const result = (await open(data)).resolve(local);
  data.bindings.reverse();
  assert.deepEqual((await open(data)).resolve(local), result);
  assert.equal(result.status, 'ambiguous');
  assert.equal(result.local_id, 'broken-tusk');
  assert.deepEqual(result.candidates.map(c => [c.id, c.continuity, c.verification]),
    [[comic, 'comic', 'verified'], [novel, 'novel', 'partial']]);
  assert.deepEqual(result.relations.map(r => [r.from_id, r.to_id, r.relationship]), [[novel, comic, 'adaptation_counterpart']]);
});

test('the reader does not mutate or lend out its inputs, provenance or relation arrays', async () => {
  const bytes = encode(fixture()), lock = pin(bytes);
  let snapshot;
  const reader = await openBaseA03(bytes, lock, data => { snapshot = data; return registry(data); });
  const local = Object.freeze(key('jungle-hunter'));
  const result = reader.resolve(local), original = structuredClone(result);
  result.candidates[0].source_ids.pop();
  result.candidates[0].work_ids.length = 0;
  result.candidates[0].source.path = 'changed';
  result.relations[0].source_ids.push('changed');
  assert.deepEqual(reader.resolve(local), original);
  assert.deepEqual(snapshot, fixture());
  assert.deepEqual(bytes, encode(fixture()));
  assert.deepEqual(lock, pin(bytes));
});

test('an in-flight verification is independent of subsequent changes to the input buffers and lock', async () => {
  const bytes = encode(fixture()), lock = pin(bytes);
  const pending = openBaseA03(bytes, lock, registry);
  bytes.fill(0);
  lock.options.consumer = 'other';
  lock.file.sha256 = '0'.repeat(64);
  assert.equal((await pending).resolve(key('jungle-hunter')).status, 'unique');
});

test('a wrong or omitted scope is not a wildcard, and local IDs are never normalized', async () => {
  const reader = await open();
  const local = key('jungle-hunter');
  for (const change of [{consumer: 'other'}, {collection: 'other'}, {collection: undefined}, {local_id: ''}]) {
    assert.throws(() => reader.resolve({...local, ...change}), /query/);
  }
  const other = key('JUNGLE-HUNTER');
  assert.deepEqual(reader.resolve(other), {...other, status: 'unmapped', candidates: [], relations: []});
});

test('unknown ID is unmapped; even one unrelated orphan invalidates the entire next batch', async () => {
  const reader = await open();
  assert.equal(reader.resolve(key('unknown')).status, 'unmapped');
  const data = fixture();
  data.bindings.at(-1).entity_id = 'missing';
  const bad = encode(data);
  await assert.rejects(openBaseA03(bad, pin(bad), unexpectedRegistry), /orphan .* -> missing/);
  assert.equal(reader.resolve(key('jungle-hunter')).status, 'unique');
});

test('truncated or malformed JSON is rejected before registry construction', async () => {
  const bytes = encode(fixture()), truncated = bytes.subarray(0, -1);
  await assert.rejects(openBaseA03(truncated, pin(bytes), unexpectedRegistry), /file\.bytes/);
  await assert.rejects(openBaseA03(truncated, pin(truncated), unexpectedRegistry), SyntaxError);
});

test('changing valid JSON without changing its header or length fails the raw SHA-256', async () => {
  const bytes = encode(fixture());
  const altered = Buffer.from(bytes.toString().replace('fiction', 'FICTION'));
  assert.equal(altered.length, bytes.length);
  assert.equal(JSON.parse(altered).dataset_sha256, header.dataset_sha256);
  await assert.rejects(openBaseA03(altered, pin(bytes), unexpectedRegistry), /file\.sha256/);
});

// Pin the bytes of each malformed sample so these tests actually reach structural validation.
for (const [name, change, error] of [
  ['schema', d => { d.schema = 'other'; }, /schema/],
  ['version', d => { d.version = '0.2.0'; }, /version/],
  ['dataset digest', d => { d.dataset_sha256 = 'f'.repeat(64); }, /dataset_sha256/],
  ['profile consumer', d => { d.policy.consumer = 'other'; }, /consumer/],
  ['fan option', d => { d.policy.include_fan = true; }, /options/],
  ['verified-only option', d => { d.policy.verified_only = true; }, /options/],
  ['gameplay policy', d => { d.policy.gameplay_balance_included = true; }, /policy/],
  ['missing table', d => { delete d.relations; }, /relations/],
  ['duplicate ID', d => { d.entities.push({...d.entities[0]}); }, /duplicate ID/],
  ['duplicate binding under a new ID', d => { d.bindings.push({...d.bindings[0], id: 'another'}); }, /duplicate binding/],
  ['duplicate relation under a new ID', d => { d.relations.push({...d.relations[0], id: 'another'}); }, /duplicate relation/],
  ['foreign binding', d => { d.bindings[0].consumer = 'other'; }, /consumer/],
  ['foreign collection', d => { d.bindings[0].collection = 'other'; }, /collection/],
  ['stale verification', d => { d.bindings[0].target_verification = 'verified'; }, /target_verification/],
  ['unpinned provenance', d => { d.bindings[0].source.commit = 'main'; }, /source/],
  ['orphan relation', d => { d.relations[0].from_id = 'missing'; }, /orphan/],
  ['orphan work', d => { d.entities[1].work_ids = ['src']; }, /orphan/],
  ['orphan parent', d => { d.works[0].parent_work_id = 'missing'; }, /orphan/],
  ['orphan source', d => { d.entities[0].source_ids = ['missing']; }, /orphan/],
  ['orphan trait', d => { d.entities[0].traits[0].source_ids = ['missing']; }, /orphan/],
  ['orphan external identity', d => { d.external_identities[0].entity_id = 'missing'; }, /orphan/],
  ['orphan coverage', d => { d.coverage[0].work_id = 'missing'; }, /orphan/],
]) {
  test(`reject the whole file before createRegistry: ${name}`, async () => {
    const data = fixture();
    change(data);
    const bytes = encode(data);
    await assert.rejects(openBaseA03(bytes, pin(bytes), unexpectedRegistry), error);
  });
}

test('missing publishers must match the explicit source-ID inventory exactly', async () => {
  const data = fixture();
  delete data.sources[0].publisher;
  const bytes = encode(data);
  await assert.rejects(openBaseA03(bytes, pin(bytes), unexpectedRegistry), /publisher/);
  await openBaseA03(bytes, {...pin(bytes), source_ids_without_publisher: ['src']}, registry);
  await assert.rejects(openBaseA03(bytes, {...pin(bytes), source_ids_without_publisher: ['src', 'extra']},
    unexpectedRegistry), /source_ids_without_publisher/);
});

test('QA without YAUTJA_BASE_DIR exits nonzero with a JSON diagnostic and does not need Base', () => {
  const env = {...process.env};
  delete env.YAUTJA_BASE_DIR;
  const script = fileURLToPath(new URL('../scripts/qa-spee-base-a03.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script], {env, encoding: 'utf8'});
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, false);
  assert.match(report.error, /YAUTJA_BASE_DIR/);
});

test('no app code outside spee/adapters imports, requires or re-exports readOnlyA03', () => {
  const app = fileURLToPath(new URL('../app', import.meta.url));
  const adapters = join(app, 'game', 'spee', 'adapters') + sep;
  const violations = [];
  for (const entry of readdirSync(app, {recursive: true, withFileTypes: true})) {
    if (!entry.isFile() || !/\.[cm]?[jt]sx?$/.test(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    if (file.startsWith(adapters)) continue;
    const source = readFileSync(file, 'utf8');
    if (!/readOnlyA03/i.test(source)) continue;
    for (const {fileName} of ts.preProcessFile(source, true, true).importedFiles) {
      if (/(^|[/\\])readOnlyA03(?:\.[cm]?[jt]sx?)?($|[?#])/i.test(fileName)) violations.push([file, fileName]);
    }
  }
  assert.deepEqual(violations, []);
});
