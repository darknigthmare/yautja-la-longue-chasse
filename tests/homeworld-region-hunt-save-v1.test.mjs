// Save ledger of the homeworld regional hunts (V1): `save.homeworld.regionHuntsV1`.
// Rules: app/game/systems/homeworldRegionHuntLedgerV1.ts (best outcome kept,
// trophy never downgraded, attempts counted, dishonour summed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const progress = qa.load('app/game/systems/homeworld.ts');
const ledgerApi = qa.load('app/game/systems/homeworldRegionHuntLedgerV1.ts');
const hunt = qa.load('app/game/systems/homeworldRegionHuntV1.ts');

const OWNER = '2026-12-06T08:00:00.000Z';
const AT = '2026-12-06T09:30:00.000Z';
const IDS = progress.HOMEWORLD_REGIONS.map(region => region.id);
const REGION = 'cold-crown';
const TROPHY = hunt.homeworldRegionHuntOutcomeV1({ outcome: 'success', honorEvents: [] }, REGION).trophyId;

const entry = (patch = {}) => ({
  outcome: 'trophy-taken', lastOutcome: 'trophy-taken', trophyId: TROPHY, dishonour: 1,
  seed: 123456, attempts: 2, lastPlayedAt: AT, ...patch,
});
const roundTrip = save => {
  const parsed = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(parsed.save, parsed.failure);
  return parsed.save;
};
const withLedger = ledger => {
  const save = saves.defaultSave(OWNER);
  save.homeworld = { ...save.homeworld, regionHuntsV1: ledger };
  return save;
};

test('an old save without the ledger loads unchanged and gains no field', () => {
  const save = saves.defaultSave(OWNER);
  assert.equal('regionHuntsV1' in save.homeworld, false);
  const loaded = roundTrip(save);
  assert.equal('regionHuntsV1' in loaded.homeworld, false);
  assert.deepEqual(loaded.homeworld, saves.normalizeSave ? saves.normalizeSave(save).homeworld : loaded.homeworld);
  assert.equal(loaded.homeworldPassageV67, null);
  assert.equal(loaded.homeworldRegionV68, null);
  assert.deepEqual(loaded.homeworld.expeditions, { 'ash-marches': null, 'glass-desert': null });
});

test('a valid entry round-trips through export and import', () => {
  const ledger = { [REGION]: entry(), 'ash-marches': entry({ outcome: 'withdrawn', lastOutcome: 'fallen', trophyId: null, attempts: 3 }) };
  const loaded = roundTrip(withLedger(ledger));
  assert.deepEqual(loaded.homeworld.regionHuntsV1, ledger);
  assert.equal(loaded.homeworldPassageV67, null, 'V67 passages are untouched');
  assert.equal(loaded.homeworldRegionV68, null, 'V68 villages are untouched');
});

test('invalid entries are dropped, valid neighbours kept', () => {
  const bad = [
    null, 'trophy', [], {},
    entry({ outcome: 'won' }),
    entry({ lastOutcome: 'trophy-taken', outcome: 'withdrawn', trophyId: null }),
    entry({ outcome: 'withdrawn', lastOutcome: 'withdrawn' }), // trophy without trophy-taken
    entry({ trophyId: null }),
    entry({ trophyId: 'x'.repeat(81) }),
    entry({ trophyId: 'Skull <b>' }),
    entry({ attempts: 0 }), entry({ attempts: 1.5 }), entry({ attempts: 10000 }),
    entry({ dishonour: -1 }), entry({ dishonour: 10000 }),
    entry({ seed: -1 }), entry({ seed: 2 ** 32 }), entry({ seed: Number.NaN }),
    entry({ lastPlayedAt: 'hier' }), entry({ lastPlayedAt: '2026-12-06T09:30:00.000Z'.padEnd(41, 'Z') }),
  ];
  for (const value of bad) {
    assert.equal(ledgerApi.normalizeHomeworldRegionHuntEntryV1(value), null, JSON.stringify(value));
    const loaded = roundTrip(withLedger({ [REGION]: value, 'glass-desert': entry({ outcome: 'fallen', lastOutcome: 'fallen', trophyId: null }) }));
    assert.deepEqual(Object.keys(loaded.homeworld.regionHuntsV1), ['glass-desert'], JSON.stringify(value));
  }
  const empty = roundTrip(withLedger({ [REGION]: entry({ attempts: -4 }) }));
  assert.equal('regionHuntsV1' in empty.homeworld, false, 'an all-invalid ledger is omitted');
  assert.equal('regionHuntsV1' in roundTrip(withLedger('cold-crown')).homeworld, false);
});

test('unknown region ids are rejected', () => {
  const loaded = roundTrip(withLedger({ [REGION]: entry(), 'moon-of-earth': entry(), constructor: entry(), __proto__: entry() }));
  assert.deepEqual(Object.keys(loaded.homeworld.regionHuntsV1), [REGION]);
  assert.equal(ledgerApi.recordHomeworldRegionHuntV1(undefined,
    { regionId: 'moon-of-earth', outcome: 'withdrawn', trophyId: null, dishonour: 0 }, { seed: 1, at: AT }, IDS), null);
});

test('a taken trophy is never downgraded; attempts count and dishonour sums', () => {
  const taken = hunt.homeworldRegionHuntOutcomeV1({ outcome: 'success', honorEvents: [{ kind: 'violation', id: 'a' }] }, REGION);
  const withdrawn = hunt.homeworldRegionHuntOutcomeV1({ outcome: 'abandoned', honorEvents: [] }, REGION);
  const fallen = hunt.homeworldRegionHuntOutcomeV1({ outcome: 'failure', honorEvents: [] }, REGION);
  assert.equal(withdrawn.outcome, 'withdrawn');
  let ledger = ledgerApi.recordHomeworldRegionHuntV1(undefined, withdrawn, { seed: 11, at: AT }, IDS);
  assert.deepEqual(ledger[REGION], { outcome: 'withdrawn', lastOutcome: 'withdrawn', trophyId: null, dishonour: 0, seed: 11, attempts: 1, lastPlayedAt: AT });
  ledger = ledgerApi.recordHomeworldRegionHuntV1(ledger, fallen, { seed: 12, at: AT }, IDS);
  assert.equal(ledger[REGION].outcome, 'withdrawn', 'a fall does not erase a withdrawal');
  ledger = ledgerApi.recordHomeworldRegionHuntV1(ledger, taken, { seed: 13, at: AT }, IDS);
  assert.equal(ledger[REGION].outcome, 'trophy-taken');
  assert.equal(ledger[REGION].trophyId, TROPHY);
  const before = structuredClone(ledger);
  const later = '2026-12-07T10:00:00.000Z';
  ledger = ledgerApi.recordHomeworldRegionHuntV1(ledger, withdrawn, { seed: 14, at: later }, IDS);
  assert.deepEqual(before, ledgerApi.normalizeHomeworldRegionHuntsV1(before, IDS), 'input is not mutated');
  assert.deepEqual(ledger[REGION], {
    outcome: 'trophy-taken', lastOutcome: 'withdrawn', trophyId: TROPHY,
    dishonour: taken.dishonour, seed: 14, attempts: 4, lastPlayedAt: later,
  });
  ledger = ledgerApi.recordHomeworldRegionHuntV1(ledger, fallen, { seed: 15, at: later }, IDS);
  assert.equal(ledger[REGION].trophyId, TROPHY);
  assert.equal(ledger[REGION].attempts, 5);
  assert.deepEqual(roundTrip(withLedger(ledger)).homeworld.regionHuntsV1, ledger, 'the folded ledger is a valid save');
  assert.equal(ledgerApi.homeworldRegionHuntAttemptsV1(ledger, REGION, IDS), 5);
  assert.equal(ledgerApi.homeworldRegionHuntAttemptsV1(ledger, 'storm-chain', IDS), 0);
});

test('malformed results or hunt metadata are refused, never persisted', () => {
  const ok = { regionId: REGION, outcome: 'withdrawn', trophyId: null, dishonour: 0 };
  assert.equal(ledgerApi.recordHomeworldRegionHuntV1(undefined, null, { seed: 1, at: AT }, IDS), null);
  assert.equal(ledgerApi.recordHomeworldRegionHuntV1(undefined, { ...ok, outcome: 'won' }, { seed: 1, at: AT }, IDS), null);
  assert.equal(ledgerApi.recordHomeworldRegionHuntV1(undefined, { ...ok, trophyId: TROPHY }, { seed: 1, at: AT }, IDS), null);
  assert.equal(ledgerApi.recordHomeworldRegionHuntV1(undefined, { ...ok, outcome: 'trophy-taken' }, { seed: 1, at: AT }, IDS), null);
  assert.equal(ledgerApi.recordHomeworldRegionHuntV1(undefined, ok, { seed: -1, at: AT }, IDS), null);
  assert.equal(ledgerApi.recordHomeworldRegionHuntV1(undefined, ok, { seed: 1, at: 'jamais' }, IDS), null);
  const capped = ledgerApi.recordHomeworldRegionHuntV1({ [REGION]: entry({ attempts: 9999, dishonour: 9998 }) },
    { ...ok, dishonour: 7 }, { seed: 1, at: AT }, IDS);
  assert.equal(capped[REGION].attempts, 9999);
  assert.equal(capped[REGION].dishonour, 9999);
});

test('every hunt-authored region is a known save region', () => {
  for (const id of hunt.homeworldRegionHuntRegionIdsV1()) assert.ok(IDS.includes(id), id);
});

test('SYS-01 R5A an unfinished regional hunt revisits the exact original terrain seed', () => {
  const first=ledgerApi.chooseHomeworldRegionTrailR5A(undefined, REGION, IDS, 321);
  assert.deepEqual(first,{seed:321,priorAttempts:0,reusedTerrain:false,reason:'unvisited'});
  const withdrawn = { regionId:REGION, outcome:'withdrawn', trophyId:null, dishonour:0 };
  const fallen = { regionId:REGION, outcome:'fallen', trophyId:null, dishonour:0 };
  let ledger=ledgerApi.recordHomeworldRegionHuntV1(undefined,withdrawn,{seed:first.seed,at:AT},IDS);
  const again=ledgerApi.chooseHomeworldRegionTrailR5A(ledger,REGION,IDS,999);
  assert.deepEqual(again,{seed:321,priorAttempts:1,reusedTerrain:true,reason:'unfinished-route'});
  ledger=ledgerApi.recordHomeworldRegionHuntV1(ledger,fallen,{seed:again.seed,at:'2026-12-07T09:00:00.000Z'},IDS);
  assert.equal(ledger[REGION].attempts,2);
  assert.equal(ledgerApi.chooseHomeworldRegionTrailR5A(ledger,REGION,IDS,444).seed,321);
  assert.equal(ledgerApi.chooseHomeworldRegionTrailR5A(ledger,'glass-desert',IDS,777).seed,777,
    'one region cannot inherit an entirely different regions terrain');
  assert.equal(ledgerApi.chooseHomeworldRegionTrailR5A(ledger,'unknown',IDS,222),null);
  assert.equal(ledgerApi.chooseHomeworldRegionTrailR5A(ledger,REGION,IDS,-1),null);
  assert.equal(ledgerApi.chooseHomeworldRegionTrailR5A(ledger,REGION,IDS,2**32),null);
  assert.deepEqual(roundTrip(withLedger(ledger)).homeworld.regionHuntsV1,ledger,
    'revisiting changes no historical ledger field or save migration');
});

test('SYS-01 R5A a truly taken region trophy opens a fresh valid trail without resetting the best record', () => {
  const taken = {regionId:REGION,outcome:'trophy-taken',trophyId:TROPHY,dishonour:0};
  const withdrawn = {regionId:REGION,outcome:'withdrawn',trophyId:null,dishonour:0};
  let ledger=ledgerApi.recordHomeworldRegionHuntV1(undefined,taken,{seed:77,at:AT},IDS);
  assert.deepEqual(ledgerApi.chooseHomeworldRegionTrailR5A(ledger,REGION,IDS,88),
    {seed:88,priorAttempts:1,reusedTerrain:false,reason:'new-after-trophy'});
  ledger=ledgerApi.recordHomeworldRegionHuntV1(ledger,withdrawn,{seed:88,at:'2026-12-07T09:00:00.000Z'},IDS);
  assert.equal(ledger[REGION].outcome,'trophy-taken');
  assert.equal(ledger[REGION].trophyId,TROPHY);
  assert.deepEqual(ledgerApi.chooseHomeworldRegionTrailR5A(ledger,REGION,IDS,99),
    {seed:99,priorAttempts:2,reusedTerrain:false,reason:'new-after-trophy'});
});
