import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const { defaultSave } = modules.load('app/game/save.ts');
const { reserveCaptureExpeditionReadoutV2 } = modules.load('app/game/systems/reserveCaptureExpeditionV2.ts');
const { RESERVE_CAPTURE_SOURCES_V2, RESERVE_CAPTURE_PROFILES_V2, reserveCaptureDefinitionV2 } = modules.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const PANEL = 'app/game/ReserveCaptureExpeditionPanelV2.tsx';
const save = defaultSave('2026-12-09T15:00:00.000Z');
const readout = reserveCaptureExpeditionReadoutV2(save);
const noAction = () => assert.fail('A static rendering must never start, settle or save an expedition.');

/** Render-only selection of real catalogue profiles. The campaign is the
 * ordinary default and lacks capture privileges; no acquisition is asserted.
 * No fabricated receipt, terminal session or persisted actor enters this test. */
function render(source, id) {
  const profiles = source ? readout.profiles.filter(row => row.source === source && row.definitionId === id) : readout.profiles;
  assert.ok(profiles.length);
  return modules.render(PANEL, { save, readout: { ...readout, profiles },
    onLaunch: noAction, onSettle: noAction, onRetry: noAction, onClose: noAction });
}
const launchTag = html => (html.match(/<button\b[^>]*>/g) ?? []).find(tag => tag.includes('data-capture-expedition-launch'));

test('capture panel exposes every reviewed source and the current catalogue without granting a default campaign access', () => {
  const html = render();
  assert.equal(readout.profiles.length, RESERVE_CAPTURE_PROFILES_V2.length);
  assert.deepEqual(new Set(readout.profiles.map(profile => profile.reserveDefinitionId)), new Set(RESERVE_CAPTURE_PROFILES_V2.map(profile => profile.reserveDefinitionId)));
  for (const source of RESERVE_CAPTURE_SOURCES_V2) assert.ok(html.includes('<option value="' + source + '">'), source);
  assert.ok(html.includes(readout.profiles.length + ' profils'));
  assert.ok(launchTag(html)?.includes('disabled=""'));
  assert.equal(readout.profiles.some(row => row.available), false);
});

test('native Amengi appear as conscious aliens with living capture while fauna keeps its own family', () => {
  const profile = reserveCaptureDefinitionV2('amengi-native-v1', 'AME-P01');
  assert.ok(profile, 'the native Amengi scout is a real audited profile');
  assert.equal(profile.bodyKind, 'alien');
  const html = render(profile.source, profile.definitionId);
  assert.ok(html.includes('<option value="alien">Aliens conscients</option>'));
  assert.ok(html.includes('<option value="animal">Faune</option>'));
  assert.ok(html.includes('<option value="amengi-native-v1">Rencontres Amengi</option>'));
  assert.ok(html.includes('<span>Aliens conscients · '));
  assert.ok(!html.includes('<span>Faune · ') && !html.includes('<span>Humains · '));
  assert.ok(html.includes('PRISE VIVANTE'));
  assert.ok(html.includes('Capturer et embarquer vivant'));
  assert.ok(launchTag(html)?.includes('disabled=""'), 'categorisation grants no capture privileges to a default campaign');
});

test('protected native profiles stay visibly unavailable instead of becoming a catalogue-only capture', () => {
  for (const [source, id] of [
    ['isles-people-v1', 'moreau'], ['isles-verdant-v1', 'villageois'],
    ['homeworld-life-v229', 'nomme-zhar-vos'],
  ]) {
    const profile = reserveCaptureDefinitionV2(source, id), html = render(source, id);
    assert.equal(profile.eligibility, 'excluded');
    assert.ok(html.includes('data-capture-profile="' + profile.reserveDefinitionId + '"'));
    assert.ok(html.includes('data-capture-profile-available="false"'));
    assert.ok(launchTag(html)?.includes('disabled=""'));
  }
});

test('selection crops native atlases and declares held model views while initially retaining the unloaded source fallback', () => {
  const badBlood = reserveCaptureDefinitionV2('homeworld-life-v229', 'ruines-badbloods');
  const cropped = render(badBlood.source, badBlood.definitionId);
  assert.ok(cropped.includes('data-reserve-native-frame="173:10:200:502"'));
  assert.ok(cropped.includes(badBlood.art.src));
  assert.ok(!cropped.includes('<img src="' + badBlood.art.src + '"'), 'the full native atlas must not be drawn as a body');
  const animal = reserveCaptureDefinitionV2('isles-fauna-v1', 'jaguar');
  assert.equal(animal.nativeModel.url, '/game/isles/models/jaguar.glb');
  const procedural = render(animal.source, animal.definitionId);
  assert.ok(procedural.includes('src="data:image/svg+xml,'));
  assert.ok(procedural.includes('data-reserve-art-fallback="native-isles-source-loading"'));
  assert.ok(procedural.includes(animal.artGap));
  assert.match(animal.artGap, /cycles.*encore à produire/i);
  assert.ok(!procedural.includes('src="' + animal.nativeModel.url + '"'));
  const pending = reserveCaptureDefinitionV2('isles-fauna-v1', 'puma');
  assert.ok(render(pending.source, pending.definitionId).includes('modèle GLB spécifique'),
    'A related species without an exact export keeps its existing artistic limitation.');
});

test('selection labels synthetic and flora capture as intact confinement while biological fauna stays living', () => {
  for (const [source, id] of [
    ['hunt-legacy-v7', 'weyland-synth'], ['hunt-ecology-v8', 'oseris-iv--carnivore-vine'],
  ]) {
    const html = render(source, id);
    assert.ok(html.includes('CAPTURE INTACTE'));
    assert.ok(html.includes('Neutraliser et embarquer intact'));
    assert.ok(!html.includes('PRISE VIVANTE'));
  }
  const harmless = render('isles-fauna-v1', 'mouton');
  assert.ok(harmless.includes('PRISE VIVANTE'));
  assert.ok(harmless.includes('Capturer et embarquer vivant'));
});
