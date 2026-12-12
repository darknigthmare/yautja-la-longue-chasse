import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1 } from './helpers/reserve-intake-campaign-v1.mjs';

const modules = homeworldSceneSsrV78();
const { defaultSave } = modules.load('app/game/save.ts');
const { reserveCaptureExpeditionReadoutV2 } = modules.load('app/game/systems/reserveCaptureExpeditionV2.ts');
const { reserveCaptureAvailabilityV3: describe, filterReserveCaptureCatalogueV3: filter } = modules.load('app/game/systems/reserveCaptureAvailabilityV3.ts');
const fresh = defaultSave('2026-12-10T09:00:00.000Z');
const blocked = reserveCaptureExpeditionReadoutV2(fresh);
const all = Object.freeze({ query: '', family: 'all', source: 'all', availability: 'all' });
const panel = 'app/game/ReserveCaptureExpeditionPanelV2.tsx';
const noAction = () => assert.fail('Presentation must never start or settle an expedition.');
const render = (save, readout) => modules.render(panel, { save, readout, onLaunch: noAction, onSettle: noAction, onRetry: noAction, onClose: noAction });
const launchTag = html => (html.match(/<button\b[^>]*>/g) ?? []).find(tag => tag.includes('data-capture-expedition-launch'));
let ready;
function readyReadout() {
  if (ready) return ready;
  // Existing declared progression fixture; clan and hull are obtained through
  // their real reducers. Net ownership is an explicit preparation prerequisite.
  // No capture, restraint, delivery or stasis receipt is created by these tests.
  const campaign = reserveIntakeCampaignV1(modules, { owner: '2026-12-10T09:01:00.000Z', key: 'reserve-availability-v3' });
  const save = campaign.game.save;
  const preparation = { ...save, inventory: { ...save.inventory,
    unlockedGearIds: [...new Set([...save.inventory.unlockedGearIds, 'netgun'])] } };
  ready = { save: preparation, readout: reserveCaptureExpeditionReadoutV2(preparation) };
  return ready;
}

test('a campaign access failure does not conceal why a unique, neutral, quest or memory profile is excluded', () => {
  assert.ok(blocked.issue);
  for (const [source, id] of [
    ['isles-people-v1', 'moreau'], ['isles-verdant-v1', 'villageois'],
    ['homeworld-life-v229', 'nomme-zhar-vos'], ['amengi-native-v1', 'AME-P08'], ['amengi-native-v1', 'AME-I01'],
  ]) {
    const row = blocked.profiles.find(profile => profile.source === source && profile.definitionId === id);
    assert.ok(row, id);
    assert.equal(row.reason, blocked.issue, 'the V2 readout really carries the shared access failure');
    const view = describe(row);
    assert.equal(view.status, 'excluded');
    assert.equal(view.reason, row.eligibilityReason);
    assert.notEqual(view.reason, blocked.issue);
    assert.equal(view.launchable, false);
    const html = render(fresh, { ...blocked, profiles: [row] });
    assert.ok(html.includes('data-capture-profile-status="excluded"'));
    assert.ok(html.includes('data-capture-selected-status="excluded"'));
    assert.ok(html.includes(view.reason.replaceAll('&', '&amp;').replaceAll("'", '&#x27;')));
    assert.ok(launchTag(html)?.includes('disabled=""'));
  }
});

test('the 755 current profiles form disjoint contextual counts without mutating their availability or campaign', () => {
  const before = JSON.stringify({ fresh, blocked });
  const result = filter(blocked.profiles, all);
  assert.equal(result.total, 755);
  assert.equal(result.profiles.length, 755);
  assert.deepEqual(result.counts, { available: 0, conditional: 0, blocked: 498, excluded: 257, unclassified: 0 });
  assert.equal(Object.values(result.counts).reduce((sum, count) => sum + count, 0), result.total);
  assert.equal(result.profiles[0], blocked.profiles[0], 'the view keeps original readout objects');
  for (const status of Object.keys(result.counts)) {
    const narrowed = filter(blocked.profiles, { ...all, availability: status });
    assert.equal(narrowed.profiles.length, result.counts[status]);
    assert.deepEqual(narrowed.counts, result.counts, 'state choices retain meaningful alternative counts');
  }
  assert.equal(JSON.stringify({ fresh, blocked }), before);
});

test('actual unlocked preparation separates 492 ordinary approaches and six requiring observed hostility', () => {
  const { save, readout } = readyReadout(), before = JSON.stringify(save);
  assert.equal(readout.issue, null);
  const result = filter(readout.profiles, all);
  assert.deepEqual(result.counts, { available: 492, conditional: 6, blocked: 0, excluded: 257, unclassified: 0 });
  const conditional = filter(readout.profiles, { ...all, availability: 'conditional' });
  for (const row of conditional.profiles) {
    assert.equal(row.eligibility, 'requires-combat-proof');
    assert.equal(describe(row).launchable, true, 'only a departure is selectable, not a capture award');
    assert.match(describe(row).reason, /hostilité réelle/);
  }
  assert.equal(JSON.stringify(save), before, 'opening filters never issues a captive or advances progression');
});

test('text, family, source and status compose, including accent-insensitive exclusion searches', () => {
  const { readout } = readyReadout();
  const narrow = { query: '  MÉMOIRE   ancestrale  ', family: 'alien', source: 'amengi-native-v1', availability: 'excluded' };
  const result = filter(readout.profiles, narrow);
  assert.equal(result.total, 10);
  assert.equal(result.profiles.length, 10);
  assert.deepEqual(result.profiles.map(row => row.definitionId), Array.from({ length: 10 }, (_, index) => `AME-I${String(index + 1).padStart(2, '0')}`));
  assert.deepEqual(filter(readout.profiles, { ...narrow, query: 'memoire ancestrale' }), result);
  assert.equal(filter(readout.profiles, { ...narrow, family: 'human' }).total, 0);
  assert.equal(filter(readout.profiles, { ...narrow, source: 'isles-fauna-v1' }).total, 0);
  const unavailableState = filter(readout.profiles, { ...narrow, availability: 'available' });
  assert.equal(unavailableState.total, 10);
  assert.equal(unavailableState.profiles.length, 0);
  assert.equal(unavailableState.counts.excluded, 10);
});

test('blocked conditional profiles retain both the real departure failure and the required hostility', () => {
  const rows = blocked.profiles.filter(row => row.eligibility === 'requires-combat-proof');
  assert.equal(rows.length, 6);
  for (const row of rows) {
    const view = describe(row);
    assert.equal(view.status, 'blocked');
    assert.equal(view.launchable, false);
    assert.equal(view.reason, blocked.issue);
    assert.match(view.condition, /hostilité réelle/);
    const html = render(fresh, { ...blocked, profiles: [row] });
    assert.ok(html.includes(view.condition));
    assert.ok(launchTag(html)?.includes('disabled=""'));
  }
});

test('presentation remains closed when a contradictory row marks a protected or unclassified profile available', () => {
  const excluded = blocked.profiles.find(row => row.eligibility === 'excluded');
  // Malformed view fixtures only; neither value is written to the game.
  for (const row of [{ ...excluded, available: true }, { ...excluded, eligibility: 'unclassified', available: true },
    { ...excluded, eligibility: 'future-unreviewed-value', available: true }]) {
    assert.equal(describe(row).launchable, false);
    assert.equal(filter([row], { ...all, availability: 'available' }).profiles.length, 0);
  }
});

test('the rendered picker labels its state filter, exposes result changes and keeps capture protections visible', () => {
  const html = render(fresh, blocked);
  assert.ok(html.includes('État de la piste'));
  assert.ok(html.includes('data-capture-availability-filter="true"'));
  assert.ok(html.includes('Captures exclues (257)'));
  assert.ok(html.includes('Départs indisponibles (498)'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('aria-describedby='));
  assert.ok(html.includes('une quête bloquante ou à une mort imposée'));
  assert.ok(html.includes('Une approche disponible ouvre une sortie'));
  assert.ok(launchTag(html)?.includes('disabled=""'));
});
