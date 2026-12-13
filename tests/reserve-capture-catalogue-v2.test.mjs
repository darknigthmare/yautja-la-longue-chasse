import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const catalogue = modules.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const ecology = modules.load('app/game/ecologyV8.ts');
const badlands = modules.load('app/game/badlandsFaunaV1.ts');
const legacy = modules.load('app/game/enemyRosterV7.ts');
const life = modules.load('app/game/systems/openWorldLifeV227.ts');
const nativeArt = modules.load('app/game/homeworldHuntAssetsV242.ts');
const profiles = catalogue.RESERVE_CAPTURE_PROFILES_V2;
const lookup = catalogue.reserveCaptureDefinitionV2;
const policy = catalogue.evaluateReserveCaptureOccurrenceV2;
const nativeEcology = [...ecology.ECOLOGY_V8_ENEMIES, ...ecology.EARTH_FAUNA_V1, ...badlands.BADLANDS_FAUNA_V1];
const nativeLife = [...life.LIFE_ENEMIES_V227, ...life.SPAWN_CAMPS_V229];

function occurrence(source = 'hunt-ecology-v8', definitionId = 'nivalis-k--rime-claw', location = 'nivalis-k') {
  return { source, definitionId, runtimeId: 'native-enemy-17', runId: 'played-run-42', generation: 0,
    sourceLocationId: location, origin: catalogue.reserveCaptureOriginV2(location), authoredRole: 'wild',
    repeatable: true, unique: false, questBlocking: false, mandatoryDeath: false,
    rescueSubject: false, noncombatant: false, allied: false, simulated: false, combatEvidence: 'not-required' };
}
/** These source tables are declarative literals. Read them without importing
 * the entire Homeworld UI/save graph; no engine operation is stubbed or run. */
function nativeLiteral(file, name) {
  const source = fs.readFileSync(file, 'utf8');
  const start = source.indexOf('export const ' + name);
  assert.ok(start >= 0, name + ' exists');
  const literalStart = source.indexOf('Object.freeze(', start) + 'Object.freeze('.length;
  const literalEnd = source.indexOf('\n});', literalStart) + 2;
  assert.ok(literalStart > start && literalEnd > literalStart);
  return JSON.parse(JSON.stringify(vm.runInNewContext('(' + source.slice(literalStart, literalEnd) + ')')));
}

test('all reviewed native families have unique, stable Reserve profile identities', () => {
  const counts = Object.fromEntries(catalogue.RESERVE_CAPTURE_SOURCES_V2.map(source =>
    [source, profiles.filter(profile => profile.source === source).length]));
  assert.deepEqual(counts, { 'hunt-ecology-v8': 207, 'hunt-legacy-v7': 30, 'hunt-base': 7,
    'homeworld-life-v229': 135, 'homeworld-hunt-v242': 40,
    'isles-fauna-v1': 162, 'isles-people-v1': 63, 'isles-verdant-v1': 10, 'isles-named-v1': 15,
    'war-unit-v6': 30, 'war-fauna-v239': 1, 'legacy-reserve-v66': 160, 'legacy-reserve-generic-v2': 4,
    'amengi-native-v1': 20 });
  assert.equal(profiles.length, 884);
  assert.deepEqual(Object.fromEntries(['eligible', 'requires-combat-proof', 'excluded'].map(eligibility =>
    [eligibility, profiles.filter(profile => profile.eligibility === eligibility).length])),
  { eligible: 601, 'requires-combat-proof': 6, excluded: 277 });
  const selectable = profiles.filter(profile => ['eligible', 'requires-combat-proof'].includes(profile.eligibility));
  assert.equal(selectable.length, 607);
  assert.deepEqual(Object.fromEntries(['animal', 'flora', 'human', 'synthetic', 'yautja', 'alien'].map(bodyKind =>
    [bodyKind, selectable.filter(profile => profile.bodyKind === bodyKind).length])),
  { animal: 413, flora: 56, human: 66, synthetic: 17, yautja: 49, alien: 6 });
  assert.equal(new Set(profiles.map(profile => profile.reserveDefinitionId)).size, profiles.length);
  for (const profile of profiles) {
    assert.match(profile.reserveDefinitionId, /^source-[a-z0-9-]+$/);
    assert.ok(profile.reserveDefinitionId.length <= 120);
    assert.equal(profile.id, profile.reserveDefinitionId);
    assert.equal(lookup(profile.source, profile.definitionId), profile);
    assert.equal(catalogue.reserveCapturedPreyDefinitionV2(profile.id), profile);
    assert.ok(Object.isFrozen(profile)); assert.ok(Object.isFrozen(profile.art));
    assert.ok(Object.isFrozen(profile.sourcePhysical));
    assert.equal(profile.price, 0);
    assert.notEqual(profile.eligibility, 'unclassified', profile.definitionId + ' requires a new audit');
  }
});

const nativeJson = name => JSON.parse(fs.readFileSync('app/game/data/' + name, 'utf8'));
test('all 162 Isles animal types (77 of the living world, 85 of the ecosystem) retain their native statistics, including harmless fleeing animals', () => {
  const livingWorld = nativeJson('islesLivingWorldV1.json'), ecosystem = nativeJson('islesEcosystemV1.json');
  const living = { ...livingWorld, species: { ...ecosystem.species, ...livingWorld.species } };
  assert.equal(Object.keys(living.species).length, 162);
  const nativeProfile = modules.load('app/game/isles/islesFaunaV1.ts').islesFaunaProfileV1;
  const entries = profiles.filter(row => row.source === 'isles-fauna-v1');
  assert.deepEqual(entries.map(row => row.definitionId).sort(), Object.keys(living.species).sort());
  let harmless = 0;
  for (const [id, native] of Object.entries(living.species)) {
    const profile = lookup('isles-fauna-v1', id);
    assert.equal(profile.name, native.label);
    assert.equal(profile.sourcePhysical.maxHealth, native.health);
    assert.equal(profile.sourcePhysical.damage, native.damage);
    assert.equal(profile.sourcePhysical.speed, native.speed);
    assert.equal(profile.sourcePhysical.behavior, native.temper);
    assert.equal(profile.sourcePhysical.speedUnit, 'metres-per-second');
    assert.equal(profile.sourcePhysical.projectionUnitsPerMetre, 60);
    const habitat = nativeProfile(id, native);
    for (const key of ['habitat', 'flies', 'swims', 'waterOnly']) assert.equal(profile.sourcePhysical[key], habitat[key]);
    assert.equal(profile.sourcePhysical.mobility, habitat.flies ? 'flying' : 'ground');
    assert.equal(profile.eligibility, 'eligible');
    assert.equal(profile.harmless, native.damage === 0);
    if (!native.damage) { harmless++; assert.equal(profile.damage, 0, id + ' must not acquire an attack in Reserve'); }
    const value = occurrence(profile.source, id, 'isles-archipelago');
    assert.equal(policy(value).admissible, true, id);
    assert.equal(policy({ ...value, unique: true }).admissible, false);
    assert.equal(policy({ ...value, mandatoryDeath: true }).admissible, false);
  }
  assert.equal(harmless, 80);
});

test('Isles civilian, named and quest actors stay closed while authored armed generics and fauna remain eligible', () => {
  const living = nativeJson('islesLivingWorldV1.json');
  assert.equal(Object.keys(living.people.types).length, 63);
  for (const [id, native] of Object.entries(living.people.types)) {
    const profile = lookup('isles-people-v1', id);
    assert.equal(profile.sourcePhysical.maxHealth, native.health);
    assert.equal(profile.sourcePhysical.damage, native.damage ?? 0);
    assert.equal(profile.sourcePhysical.speed, native.speed);
    const eligible = native.dog || native.armed && !['guide-vance', 'moreau', 'bad-blood'].includes(id);
    assert.equal(profile.eligibility, eligible ? 'eligible' : 'excluded', id);
    const value = { ...occurrence(profile.source, id, 'isles-archipelago'), authoredRole: native.dog ? 'wild' : 'hostile',
      combatEvidence: native.dog ? 'not-required' : 'authored-armed' };
    assert.equal(policy(value).admissible, !!eligible, id);
    assert.equal(policy({ ...value, rescueSubject: true }).admissible, false, id);
  }
  const free = nativeJson('islesFreeHuntV1.json');
  assert.deepEqual(profiles.filter(row => row.source === 'isles-verdant-v1').map(row => row.definitionId).sort(),
    [...Object.keys(free.humans), ...Object.keys(free.animals)].sort());
  for (const [id, native] of Object.entries({ ...free.humans, ...free.animals })) {
    const profile = lookup('isles-verdant-v1', id);
    assert.equal(profile.nativeOrigin, catalogue.reserveCaptureOriginV2('isles-verdant'));
    assert.equal(profile.sourcePhysical.maxHealth, native.health);
    assert.equal(profile.sourcePhysical.damage, native.damage ?? 0);
    assert.equal(profile.eligibility, Object.hasOwn(free.humans, id) && !native.armed ? 'excluded' : 'eligible');
  }
  const named = profiles.filter(row => row.source === 'isles-named-v1');
  assert.equal(named.length, 15);
  for (const profile of named) {
    assert.equal(profile.eligibility, 'excluded');
    assert.equal(policy({ ...occurrence(profile.source, profile.definitionId, 'isles-archipelago'),
      authoredRole: 'hostile', combatEvidence: 'authored-armed' }).admissible, false);
  }
});

test('Isles model provenance and exact native or procedural projections never substitute another species', () => {
  const living = nativeJson('islesLivingWorldV1.json'), models = nativeJson('islesModelsV1.json').models;
  const nativeViews = new Set(['ours-brun', 'loup', 'cerf', 'sanglier', 'jaguar', 'crocodile', 'lion', 'buffle']);
  for (const profile of profiles.filter(row => row.source === 'isles-fauna-v1')) {
    const modelId = living.speciesModels.models[profile.definitionId];
    if (modelId && models[modelId]) {
      const { modelId: actual, ...native } = profile.nativeModel;
      assert.equal(actual, modelId);
      assert.deepEqual(native, { ...models[modelId], ...(living.speciesModels.tints[profile.definitionId]
        ? { tint: living.speciesModels.tints[profile.definitionId] } : {}) });
      assert.ok(Object.isFrozen(profile.nativeModel));
    } else assert.equal(profile.nativeModel, undefined);
    if (nativeViews.has(profile.definitionId)) {
      assert.equal(profile.nativeVisual, 'native-isles-model');
      assert.equal(profile.art.src, `/game/assets/reserve-isles-v9/${profile.definitionId}-side.png`);
      assert.equal(profile.art.nativeProjection.identity, `isles-fauna-v1/${profile.definitionId}`);
      assert.match(profile.art.nativeProjection.fallback.src, /^data:image\/svg\+xml,/);
      assert.match(profile.artGap, /cycles.*encore à produire/i);
    } else {
      assert.equal(profile.nativeVisual, 'native-isles-volume');
      assert.ok(profile.artGap.includes('GLB'));
      assert.match(profile.art.src, /^data:image\/svg\+xml,/);
    }
  }
  const decode = kind => decodeURIComponent(catalogue.reserveNativeIslesArtV2(kind).src.split(',')[1]);
  assert.match(decode('animal'), /x="-65" y="-85" width="130" height="60"/);
  assert.match(decode('animal'), /x="60" y="-81" width="50" height="42"/);
  assert.match(decode('human'), /x="-25" y="-143" width="50" height="62"/);
  assert.match(decode('human'), /x="-13" y="-171" width="26" height="26"/);
  for (const kind of ['animal', 'human']) {
    const svg = decodeURIComponent(catalogue.reserveNativeIslesArtV2(kind, '\"/><script>bad()</script>').src.split(',')[1]);
    assert.ok(!/<script|<image|href=/.test(svg));
    assert.ok(svg.length < 1000);
  }
});

test('RTS profiles represent one native member with the actual frame, never a whole squad or a captured quest operator', () => {
  const source = JSON.parse(fs.readFileSync('app/game/clanWarBibleV6Source.json', 'utf8'));
  const nativeUnits = source.entries.filter(row => row.sheet === 'Unités de guerre');
  const combatArt = modules.load('app/game/systems/clanWarCombatArtV235.ts');
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  assert.equal(nativeUnits.length, 30);
  for (const row of nativeUnits) {
    const fields = Object.fromEntries(row.fields.map(field => [field.column, field.value]));
    const profile = lookup('war-unit-v6', row.id), count = clamp(Math.floor(fields.D), 1, 100);
    assert.equal(profile.name, row.title);
    assert.equal(profile.sourcePhysical.maxHealth, clamp(14 + fields.J / 2, 16, 34));
    assert.equal(profile.sourcePhysical.damage, clamp(Math.ceil(fields.I / Math.max(2, count)), 2, 8));
    assert.equal(profile.sourcePhysical.range, clamp(fields.K, 1, 5) * 52);
    assert.equal(profile.sourcePhysical.speed, clamp(43 + fields.L * 5, 48, 85));
    assert.equal(profile.sourcePhysical.squadSize, count);
    const frame = combatArt.resolveCombatArtV235(row.id, 'right', 'idle').frames[0];
    assert.equal(profile.art.src, frame.src);
    assert.deepEqual(profile.art.nativeFrame, { sourceWidth: frame.width, sourceHeight: frame.height, rect: frame.rect });
    assert.ok(Object.isFrozen(profile.art.nativeFrame) && Object.isFrozen(profile.art.nativeFrame.rect));
    const value = { ...occurrence('war-unit-v6', row.id, 'war-clans-frontier'), authoredRole: 'hostile', combatEvidence: 'authored-armed' };
    assert.equal(policy(value).admissible, true);
    assert.equal(policy({ ...value, rescueSubject: true }).admissible, false);
    assert.equal(policy({ ...value, questBlocking: true }).admissible, false);
    assert.equal(policy({ ...value, allied: true }).admissible, false);
  }
  const fauna = lookup('war-fauna-v239', 'understory-prey');
  const native = combatArt.resolveClanWarFaunaV239('understory-prey', 'right').frames[0];
  assert.equal(fauna.art.src, native.src);
  assert.deepEqual(fauna.art.nativeFrame.rect, native.rect);
  assert.equal(fauna.sourcePhysical.damage, 2);
  assert.equal(fauna.sourcePhysical.speed, 90);
});

test('160 legacy scenario identities remain closed with their native data and four newly authored generics are distinct', () => {
  const v66 = modules.load('app/game/systems/gameReserveV66.ts');
  const v107 = modules.load('app/game/systems/gameReserveExpeditionV107.ts');
  const v108 = modules.load('app/game/systems/gameReserveExpeditionV108.ts');
  const v109 = modules.load('app/game/systems/gameReserveExpeditionV109.ts');
  const grand = modules.load('app/game/systems/gameReserveGrandHunt.ts');
  const people = [...v66.GAME_RESERVE_V66_PEOPLE, ...v107.GAME_RESERVE_EXPEDITION_V107_PEOPLE,
    ...v108.GAME_RESERVE_EXPEDITION_V108_PEOPLE, ...v109.GAME_RESERVE_CATALOGUE_V109.flatMap(row => row.people),
    ...grand.GAME_RESERVE_GRAND_CATALOGUE.flatMap(row => row.people)];
  assert.equal(people.length, 160);
  const artIds = { raider: 'frontier-raider', marine: 'colonial-marine', sniper: 'colonial-sniper' };
  for (const native of people) {
    const profile = lookup('legacy-reserve-v66', native.id);
    assert.ok(profile, native.id);
    assert.equal(profile.name, native.name); assert.equal(profile.role, native.role);
    assert.equal(profile.art.src, '/game/sprites/v7/enemies/humanoid-badblood/' + artIds[native.art] + '-sheet.png');
    assert.equal(profile.sourcePhysical.speed, (native.tactics?.speed ?? (native.role === 'veteran' ? .8 : .95)) * 60, native.id);
    assert.equal(profile.eligibility, 'excluded');
    assert.equal(profile.eligibilityReason, 'Identité de scénario, répétabilité non établie.');
  }
  const generics = profiles.filter(row => row.source === 'legacy-reserve-generic-v2');
  assert.deepEqual(generics.map(row => row.definitionId).sort(), ['leader', 'marksman', 'technician', 'veteran']);
  for (const profile of generics) {
    assert.equal(profile.eligibility, 'eligible');
    assert.ok(!people.some(row => row.id === profile.definitionId || row.name === profile.name));
    assert.equal(profile.nativeOrigin, catalogue.reserveCaptureOriginV2('legacy-reserve-approach'));
    assert.equal(profile.sourcePhysical.maxHealth, 70); assert.equal(profile.sourcePhysical.damage, 8);
    const value = { ...occurrence(profile.source, profile.definitionId, 'legacy-reserve-approach'), authoredRole: 'hostile', combatEvidence: 'authored-armed' };
    assert.equal(policy(value).admissible, true);
    assert.equal(policy({ ...value, unique: true }).admissible, false);
  }
});

test('reviewed ID inventories exactly cover the current catalogues without automatic opt-in for new rows', () => {
  const sorted = rows => [...rows].sort();
  assert.deepEqual(sorted(catalogue.RESERVE_CAPTURE_AUDITED_ECOLOGY_IDS_V2), sorted(nativeEcology.map(row => row.id)));
  assert.deepEqual(sorted(catalogue.RESERVE_CAPTURE_AUDITED_V7_IDS_V2), sorted(legacy.ENEMY_V7_DEFINITIONS.map(row => row.id)));
  assert.deepEqual(sorted(catalogue.RESERVE_CAPTURE_AUDITED_LIFE_IDS_V2), sorted([...nativeLife.map(row => row.id), 'pillard-bad-blood']));
  for (const source of catalogue.RESERVE_CAPTURE_SOURCES_V2) {
    assert.equal(lookup(source, 'unknown-scientist-with-a-gun'), null);
    assert.equal(lookup(source, '__proto__'), null);
  }
  assert.equal(lookup('unknown-source', 'nivalis-k--rime-claw'), null);
  assert.equal(lookup('endgame-capture', 'cryostalker'), null, 'Endgame mapping has its own owner');
});

test('V8, Earth, Badlands and V7 keep their exact native assets and dimensions', () => {
  for (const row of nativeEcology) {
    const profile = lookup('hunt-ecology-v8', row.id);
    assert.equal(profile.art.src, row.sheetPath);
    assert.equal(profile.art.kind, row.singleSpriteV1 ? 'image' : 'sheet');
    if (row.singleSpriteV1) {
      assert.equal(profile.sourcePhysical.width, row.singleSpriteV1.width);
      assert.equal(profile.sourcePhysical.height, row.singleSpriteV1.height);
    } else assert.deepEqual([profile.art.columns, profile.art.rows, profile.art.frame], [6, 1, 0]);
    assert.equal(profile.artGap, null);
  }
  for (const row of legacy.ENEMY_V7_DEFINITIONS) {
    const profile = lookup('hunt-legacy-v7', row.id);
    assert.equal(profile.art.src, row.sheetPath);
    assert.equal(profile.sourcePhysical.width, row.width);
    assert.equal(profile.sourcePhysical.height, row.height);
  }
  const hound = lookup('hunt-base', 'razor-hound');
  assert.equal(hound.nativeVisual, 'shared-native-image');
  assert.equal(hound.art.src, '/game/sprites/v4/cryostalker-runner.png', 'preserve the actual historical shared image honestly');
});

test('V242 profiles retain native role statistics, original labels and shared atlas bindings', () => {
  const file = 'app/game/systems/homeworldHuntsV242.ts';
  const stats = nativeLiteral(file, 'HUNT_ROLE_STATS_V242');
  const quarry = nativeLiteral(file, 'HUNT_REGIONAL_QUARRY_V242');
  for (const [region, names] of Object.entries(quarry)) for (const role of ['guard', 'boss', 'giant', 'world-boss']) {
    const profile = lookup('homeworld-hunt-v242', region + '-' + role);
    assert.equal(profile.name, names[role === 'world-boss' ? 'worldBoss' : role]);
    assert.equal(profile.art.src, nativeArt.HUNT_CREATURE_ART_V242[region][role].src);
    assert.equal(profile.sourcePhysical.maxHealth, stats[role].hp);
    assert.equal(profile.sourcePhysical.eliteMaxHealth, stats[role].eliteHp);
    assert.equal(profile.sourcePhysical.radius, stats[role].radius);
    assert.equal(profile.sourcePhysical.damage, stats[role].damage);
    assert.equal(profile.sourcePhysical.speed, stats[role].speed);
  }
});

test('V229 keeps all authored bodies, explicitly closes unique animals and environmental surges', () => {
  for (const row of nativeLife) {
    const profile = lookup('homeworld-life-v229', row.id);
    assert.equal(profile.name, row.label);
    assert.equal(profile.sourcePhysical.maxHealth, row.hp);
    assert.equal(profile.sourcePhysical.damage, row.damage);
    assert.equal(profile.sourcePhysical.speed, row.speed);
    if (row.tier === 'nommé' || row.behavior === 'surge') assert.equal(profile.eligibility, 'excluded', row.id);
    else assert.equal(profile.eligibility, 'eligible', row.id);
  }
  assert.equal(lookup('homeworld-life-v229', 'ruines-badbloods').species, 'yautja');
  assert.equal(lookup('homeworld-life-v229', 'ruines-badbloods').eligibility, 'eligible', 'new user scope includes hostile generic Yautja');
  assert.equal(lookup('homeworld-life-v229', 'pillard-bad-blood').sourcePhysical.maxHealth, 110);
  assert.equal(profiles.filter(row => row.source === 'homeworld-life-v229' && row.definitionId.startsWith('nomme-')).length, 10);
});

test('native procedural portraits retain the source fallback geometry and identify their artistic gap', () => {
  const fauna = catalogue.reserveNativeArtV2('fauna');
  const svg = decodeURIComponent(fauna.src.split(',')[1]);
  assert.match(svg, /<ellipse cx="0" cy="-9" rx="19" ry="11"/);
  assert.match(svg, /stroke="#e18a65" stroke-width="2"/);
  assert.ok(!svg.includes('<image') && !svg.includes('<script') && !svg.includes('href='));
  const yautja = decodeURIComponent(catalogue.reserveNativeArtV2('yautja').src.split(',')[1]);
  assert.match(yautja, /<circle cx="0" cy="-14" r="12"/);
  const outlines = profiles.filter(row => row.nativeVisual === 'native-fauna-outline' || row.nativeVisual === 'native-yautja');
  assert.ok(outlines.length > 0);
  for (const row of outlines) { assert.ok(row.artGap); assert.match(row.art.src, /^data:image\/svg\+xml/); }
  const native = modules.load('app/game/systems/homeworldYouthMotionV74.ts').homeworldYouthFrameV74({ seconds: 0, moving: false, lastDirection: 'e' });
  for (const id of ['ruines-badbloods', 'pillard-bad-blood']) {
    const profile = lookup('homeworld-life-v229', id);
    assert.equal(profile.nativeVisual, 'shared-native-frame');
    assert.equal(profile.art.src, native.source.src);
    assert.deepEqual(profile.art.nativeFrame.rect, native.frame.rect);
    assert.equal(profile.art.nativeFrame.sourceWidth, native.source.sourceWidth);
    assert.equal(profile.art.nativeFrame.sourceHeight, native.source.sourceHeight);
  }
});

test('synthetic enemies and offensive flora use explicit categories, intact-confinement labels and no biological substitution', () => {
  for (const [source, id, body] of [
    ['hunt-ecology-v8', 'acheron-sigma--ancient-guardian', 'synthetic'],
    ['hunt-legacy-v7', 'weyland-synth', 'synthetic'],
    ['hunt-legacy-v7', 'ancient-guardian', 'synthetic'],
    ['hunt-ecology-v8', 'mycora-v--hive-avatar', 'flora'],
    ['hunt-ecology-v8', 'oseris-iv--carnivore-vine', 'flora'],
    ['homeworld-hunt-v242', 'first-city-ruins-giant', 'synthetic'],
    ['homeworld-hunt-v242', 'pillar-jungle-giant', 'flora'],
  ]) {
    const profile = lookup(source, id);
    assert.equal(profile.bodyKind, body); assert.equal(profile.species, body);
    assert.equal(profile.eligibility, source === 'homeworld-hunt-v242' ? 'excluded' : 'eligible');
    assert.equal(profile.captureLabel, 'Neutraliser et embarquer intact');
  }
  assert.equal(lookup('hunt-ecology-v8', 'oseris-iv--carnivore-vine').speed, 0, 'stationary native flora does not acquire a walking body');
});

test('every occurrence exclusion is mandatory and unknown values stay closed', () => {
  const valid = occurrence(); assert.equal(policy(valid).admissible, true);
  for (const flag of ['unique', 'questBlocking', 'mandatoryDeath', 'rescueSubject', 'noncombatant', 'allied', 'simulated']) {
    assert.equal(policy({ ...valid, [flag]: true }).admissible, false, flag);
    const missing = { ...valid }; delete missing[flag];
    assert.equal(policy(missing).admissible, false, 'missing ' + flag);
    assert.equal(policy({ ...valid, [flag]: 0 }).admissible, false, 'not a boolean ' + flag);
  }
  for (const field of ['runtimeId', 'runId', 'generation', 'sourceLocationId', 'origin', 'authoredRole', 'repeatable', 'combatEvidence']) {
    const missing = { ...valid }; delete missing[field]; assert.equal(policy(missing).admissible, false, field);
  }
  for (const value of [null, {}, false, { ...valid, repeatable: false }, { ...valid, generation: -1 },
    { ...valid, generation: 1_000_001 }, { ...valid, generation: 0.1 }, { ...valid, authoredRole: 'boss' }]) {
    assert.equal(policy(value).admissible, false);
  }
});

test('actual origin is canonical and independent from the nominal ecology label', () => {
  const earth = { ...occurrence('hunt-ecology-v8', 'naraka-delta--marsh-poacher', 'earth'),
    authoredRole: 'hostile', combatEvidence: 'authored-armed' };
  assert.equal(policy(earth).admissible, true);
  assert.equal(policy(earth).profile.nativeOrigin, 'Naraka-Delta');
  assert.equal(earth.origin, 'Terre');
  assert.equal(policy({ ...earth, origin: 'Naraka-Delta' }).admissible, false);
  assert.equal(policy({ ...earth, sourceLocationId: 'unwritten-world' }).admissible, false);
  const local = occurrence('homeworld-life-v229', 'verre-fouisseur-1', 'homeworld-glass-desert');
  assert.equal(policy(local).admissible, true);
  assert.equal(policy({ ...local, sourceLocationId: 'homeworld-cold-crown', origin: catalogue.reserveCaptureOriginV2('homeworld-cold-crown') }).admissible, false);
});

test('ambiguous human occupations require a real hostile witness tied to the same runtime actor', () => {
  const ambiguous = profiles.filter(row => row.eligibility === 'requires-combat-proof');
  assert.equal(ambiguous.length, 6);
  for (const profile of ambiguous) {
    const value = { ...occurrence(profile.source, profile.definitionId), authoredRole: 'hostile', combatEvidence: 'authored-armed' };
    assert.equal(policy(value).admissible, false, profile.definitionId);
    const witnessed = { ...value, combatEvidence: 'witnessed-hostility',
      hostilityWitness: { actorId: value.runtimeId, target: 'player', tick: 125 } };
    assert.equal(policy(witnessed).admissible, true, profile.definitionId);
    for (const witness of [undefined, { actorId: 'other-actor', target: 'player', tick: 125 },
      { actorId: value.runtimeId, target: 'civilian', tick: 125 }, { actorId: value.runtimeId, target: 'player', tick: -1 }]) {
      assert.equal(policy({ ...witnessed, hostilityWitness: witness }).admissible, false);
    }
    assert.equal(policy({ ...witnessed, noncombatant: true }).admissible, false);
  }
});

test('a known eligible species never releases its mandatory-death or rescue occurrence', () => {
  for (const [id, location] of [['badlands--prime-serpent', 'badlands-prime-coast'],
    ['naraka-delta--delta-hydra-juvenile', 'naraka-delta'], ['earth--black-maned-lion', 'earth']]) {
    assert.equal(lookup('hunt-ecology-v8', id).eligibility, 'eligible');
    const value = occurrence('hunt-ecology-v8', id, location);
    assert.equal(policy({ ...value, mandatoryDeath: true }).admissible, false);
    assert.equal(policy({ ...value, unique: true }).admissible, false);
    assert.equal(policy({ ...value, rescueSubject: true }).admissible, false);
  }
  assert.equal(policy(occurrence('homeworld-life-v229', 'nomme-zhar-vos', 'homeworld-forbidden-reserve')).admissible, false);
  assert.equal(policy(occurrence('homeworld-life-v229', 'rivage-houle', 'homeworld-leviathan-coast')).admissible, false);
});

let nativeAmengiHunts;
function amengiHunts() {
  if (!nativeAmengiHunts) {
    const native = modules.load('app/game/systems/amengiNativeHuntV1.ts');
    const campaign = modules.load('app/game/systems/amengiCampaignV1.ts');
    nativeAmengiHunts = new Map(campaign.AMENGI_CAMPAIGN_MISSIONS_V1.map(entry => {
      const hunt = native.createAmengiNativeHuntV1(entry.id);
      assert.deepEqual(hunt.errors, [], entry.id + ' native factory');
      return [entry.id, hunt];
    }));
  }
  return nativeAmengiHunts;
}

test('all twenty Amengi roles keep the actual native actor statistics, origin and calibrated WebP bounds', () => {
  const manifest = JSON.parse(fs.readFileSync('public/game/amengi-v1/runtime/manifest.json', 'utf8'));
  const entries = profiles.filter(profile => profile.source === 'amengi-native-v1');
  assert.deepEqual(entries.map(profile => profile.definitionId).sort(), manifest.assets.map(asset => asset.id).sort());
  const representatives = {
    'AME-P01': 'AME-P-M01', 'AME-P02': 'AME-P-M01', 'AME-P03': 'AME-P-M02', 'AME-P04': 'AME-P-M03',
    'AME-P05': 'AME-P-M03', 'AME-P06': 'AME-P-M03', 'AME-P07': 'AME-P-M03', 'AME-P08': 'AME-P-M05',
    'AME-P09': 'AME-P-M06', 'AME-P10': 'AME-P-M10',
    'AME-I01': 'AME-A-M01', 'AME-I02': 'AME-A-M01', 'AME-I03': 'AME-A-M03', 'AME-I04': 'AME-A-M02',
    'AME-I05': 'AME-A-M01', 'AME-I06': 'AME-A-M04', 'AME-I07': 'AME-A-M03', 'AME-I08': 'AME-A-M08',
    'AME-I09': 'AME-A-M02', 'AME-I10': 'AME-A-M09',
  };
  for (const profile of entries) {
    const hunt = amengiHunts().get(representatives[profile.definitionId]);
    const actor = hunt.level.authoredScene.actors.find(actor => actor.rosterId === profile.definitionId);
    assert.ok(actor, profile.definitionId);
    assert.equal(profile.name, actor.label);
    assert.equal(profile.bodyKind, 'alien'); assert.equal(profile.species, 'alien');
    assert.equal(profile.nativeOrigin, hunt.mission.planetName);
    assert.equal(profile.sourcePhysical.maxHealth, actor.health ?? 1, profile.definitionId);
    assert.equal(profile.sourcePhysical.damage, actor.damage ?? 0, profile.definitionId);
    assert.equal(profile.sourcePhysical.speed, actor.moveSpeed ?? 0, profile.definitionId);
    assert.equal(profile.sourcePhysical.width, actor.width);
    assert.equal(profile.sourcePhysical.height, actor.height);
    assert.equal(profile.sourcePhysical.speedUnit, 'world-per-second');
    assert.equal(profile.sourcePhysical.combatArchetype, actor.combatArchetype);
    if (actor.combatArchetype) {
      const ranged = actor.combatArchetype === 'rifle-soldier';
      assert.equal(profile.sourcePhysical.runtimeKind, ranged ? 'human' : 'yautja');
      assert.equal(profile.sourcePhysical.attackStyle, ranged ? 'ranged' : 'melee');
    } else {
      assert.equal(actor.disposition, 'neutral');
      assert.equal(profile.sourcePhysical.runtimeKind, undefined);
      assert.equal(profile.damage, 0); assert.equal(profile.speed, 0);
    }
    assert.equal(profile.art.src, actor.sprite.src);
    assert.equal(profile.art.kind, 'image'); assert.equal(profile.nativeVisual, 'distinct-image');
    const bounds = actor.sprite.bounds;
    assert.deepEqual(profile.art.nativeFrame, { sourceWidth: actor.sprite.width, sourceHeight: actor.sprite.height,
      rect: [bounds.x, bounds.y, bounds.width, bounds.height] });
    assert.ok(Object.isFrozen(profile.art.nativeFrame) && Object.isFrozen(profile.art.nativeFrame.rect));
    assert.ok(!profile.nativeModel, '2D native art is not advertised as a model');
  }
  assert.equal(lookup('amengi-native-v1', 'AME-P11'), null, 'a new unreviewed Amengi role stays unknown');
});

test('six repeated present Amengi roles require a new armed non-quest occurrence at their real origin', () => {
  const generic = ['AME-P01', 'AME-P02', 'AME-P03', 'AME-P04', 'AME-P05', 'AME-P06'];
  const transports = ['pod', 'pod', 'pod', 'parachute', 'heavy', 'parachute'];
  const eligible = profiles.filter(profile => profile.source === 'amengi-native-v1' && profile.eligibility === 'eligible');
  assert.deepEqual(eligible.map(profile => profile.definitionId), generic);
  for (const [index, id] of generic.entries()) {
    const profile = lookup('amengi-native-v1', id);
    const repeated = [...amengiHunts().values()].find(hunt => hunt.level.authoredScene.extractionMode === 'ship'
      && hunt.level.authoredScene.actors.filter(actor => actor.rosterId === id).length >= 2);
    assert.ok(repeated, id + ' is instantiated more than once in a native present mission');
    const actors = repeated.level.authoredScene.actors.filter(actor => actor.rosterId === id);
    assert.equal(new Set(actors.map(actor => actor.id)).size, actors.length);
    assert.ok(actors.every(actor => actor.disposition === 'hostile' && !actor.boss));
    assert.equal(profile.transport, transports[index]);
    assert.match(profile.captureLabel, /vivant/);
    assert.equal(profile.range > 200, profile.sourcePhysical.attackStyle === 'ranged');
    const value = { ...occurrence('amengi-native-v1', id, 'amengi-strata-coast'),
      authoredRole: 'hostile', combatEvidence: 'authored-armed' };
    assert.equal(policy(value).admissible, true, id + ' profile policy is not proof of acquisition');
    assert.equal(policy({ ...value, combatEvidence: 'not-required' }).admissible, false);
    for (const flag of ['unique', 'questBlocking', 'mandatoryDeath', 'rescueSubject', 'noncombatant', 'allied', 'simulated']) {
      assert.equal(policy({ ...value, [flag]: true }).admissible, false, id + '/' + flag);
      const unknown = { ...value }; delete unknown[flag];
      assert.equal(policy(unknown).admissible, false, id + '/missing ' + flag);
    }
    for (const sourceLocationId of ['earth', 'amengi-reliquary-memory']) {
      assert.equal(policy({ ...value, sourceLocationId, origin: catalogue.reserveCaptureOriginV2(sourceLocationId) }).admissible, false);
    }
    assert.equal(policy({ ...value, repeatable: false }).admissible, false);
  }
});

test('Amengi interlocutors, named defeat bosses and all ancestral-memory roles stay closed even with permissive occurrence flags', () => {
  const closed = profiles.filter(profile => profile.source === 'amengi-native-v1' && profile.eligibility === 'excluded');
  assert.equal(closed.length, 14);
  for (const profile of closed) {
    const value = { ...occurrence(profile.source, profile.definitionId, 'amengi-strata-coast'),
      authoredRole: 'hostile', combatEvidence: 'authored-armed' };
    assert.equal(policy(value).admissible, false, profile.definitionId);
    if (profile.definitionId.startsWith('AME-I')) {
      assert.match(profile.eligibilityReason, /reconstitution ancestrale.*extraction mémoire/);
      for (const hunt of amengiHunts().values()) if (hunt.level.authoredScene.actors.some(actor => actor.rosterId === profile.definitionId)) {
        assert.equal(hunt.level.authoredScene.extractionMode, 'memory');
      }
    } else if (['AME-P07', 'AME-P09'].includes(profile.definitionId)) {
      assert.match(profile.eligibilityReason, /neutre.*non-combattant/);
      for (const hunt of amengiHunts().values()) for (const actor of hunt.level.authoredScene.actors.filter(actor => actor.rosterId === profile.definitionId)) {
        assert.equal(actor.disposition, 'neutral');
        assert.equal(actor.combatArchetype, undefined);
        assert.equal(actor.damage, undefined);
      }
    } else {
      assert.match(profile.eligibilityReason, /Boss nommé.*défaite/);
      const hunt = amengiHunts().get(profile.definitionId === 'AME-P08' ? 'AME-P-M05' : 'AME-P-M10');
      const actor = hunt.level.authoredScene.actors.find(actor => actor.rosterId === profile.definitionId);
      assert.equal(actor.boss, true);
      assert.ok(hunt.level.authoredScene.objectives.some(objective => objective.action === 'defeat' && objective.targetActorIds.includes(actor.id)));
    }
  }
});
