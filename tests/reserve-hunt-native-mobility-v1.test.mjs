import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveCaptureCampaignV2, playReserveCaptureV2 } from './helpers/reserve-capture-runtime-v2.mjs';
import { RESERVE_INTAKE_RULES_V1 } from './helpers/reserve-intake-campaign-v1.mjs';

const source = homeworldSceneSsrV78();
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const hybrid = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const mobility = source.load('app/game/systems/reserveHuntNativeMobilityV1.ts');
const catalogue = source.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const worlds = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const ecology = source.load('app/game/ecologyV8.ts');
const ecologyRuntime = source.load('app/game/ecologyEncounterV8.ts');
const historic = JSON.parse(fs.readFileSync('tests/fixtures/reserve-native-mobility-before-v5.json', 'utf8'));
const rules = { ...RESERVE_INTAKE_RULES_V1, deploymentRules: 'airdrop-v1', presentationRules: 'loadout-v1', mobilityRules: 'native-v1' };
const clone = value => structuredClone(value);
let serial = 0;
const make = () => reserveCaptureCampaignV2({ source, owner: historic.owner, key: 'native-mobility-' + (++serial) });
function fromHistoricalPreparation(definitionId) {
  const h = make(), fixture = historic.scenarios.find(row => row.definitionId === definitionId);
  const save = { ...h.game.save, ...clone(fixture.prepared) };
  h.game.storage.values.set(h.game.key, JSON.stringify(save));
  const reopened = h.saves.loadSaveWithStatus(h.game.storage, h.game.key);
  assert(reopened.loaded); h.game.save = reopened.save;
  return h;
}
function step(field, frames) {
  let next = field;
  for (const input of frames) {
    next = sim.stepReserveHuntField(next, input);
    assert(sim.reserveHuntFieldValidV1(next), 'physical snapshot remains valid at tick ' + next.tick);
  }
  return next;
}

test('saved shark and eagle fields without native-v1 retain their exact historical 600-tick replay', () => {
  for (const fixture of historic.scenarios) {
    assert.equal(fixture.initial.hybrid.nativeMobility, undefined);
    assert(sim.reserveHuntFieldValidV1(fixture.initial));
    const replay = step(clone(fixture.initial), Array.from({ length: fixture.steps }, () => ({})));
    assert.deepEqual(replay, fixture.expected, fixture.definitionId + ': no migration of an existing sortie');
    assert(sim.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(replay))));
  }
});

test('every new shark launch refuses all reserves before touching stasis or marks, even when mobilityRules is omitted', () => {
  const h = fromHistoricalPreparation('requin'), captiveId = h.game.save.reserveHuntV1.captives[0].id;
  for (const world of worlds.RESERVE_HUNT_WORLDS_V1) {
    const command = { type: 'configure', ownerCreatedAt: h.game.save.createdAt,
      expectedRevision: h.game.save.reserveHuntV1.revision, commandId: 'water-prepare-' + world.id,
      draft: { ...domain.getReserveHuntView(h.game.save).state.draft,
        source: 'stasis', worldId: world.id, dropZoneId: 'near', preyIds: [captiveId] } };
    const configured = domain.runReserveHuntCommand(h.game.save, command);
    assert(configured.ok, configured.message);
    h.commit({ system: 'reserve', command, candidate: { ...h.game.save, ...configured.update } });
    const before = clone(h.game.save), bytes = h.game.storage.getItem(h.game.key), view = domain.getReserveHuntView(before);
    assert(view.launchIssues.some(reason => /requin.*exclusivement aquatique/i.test(reason)));
    assert(view.launchIssues.some(reason => reason.includes(world.name) && reason.includes('reste en stase')));
    for (const contract of [{}, RESERVE_INTAKE_RULES_V1, rules]) {
      const command = { type: 'launch', ...contract, ownerCreatedAt: before.createdAt,
        expectedRevision: before.reserveHuntV1.revision, commandId: `blocked-water-${world.id}-${Object.keys(contract).length}` };
      const result = domain.runReserveHuntCommand(before, command);
      assert.equal(result.ok, false); assert.match(result.message, /exclusivement aquatique/);
      assert.deepEqual(before, h.game.save); assert.equal(h.game.storage.getItem(h.game.key), bytes);
      assert.equal(before.profile.clanMarks, h.game.save.profile.clanMarks);
      assert.equal(before.reserveHuntV1.captives[0].status, 'stasis'); assert.equal(before.reserveHuntV1.active, null);
    }
  }
});

test('V8 swimming/surface proxies stay distinct from native wings using their actual authored descriptions', () => {
  const cases = [
    ['naraka-delta--sludge-eel', /mare entière.*serpente/],
    ['pelagos-m--leviathan-spawn', /plateformes depuis dessous.*inonde/],
    ['pelagos-m--wavefin', /Surfe dans l’écume/],
    ['pelagos-m--storm-eel', /surfaces mouillées/],
    ['pelagos-m--razor-shark', /pontons fragilisés/],
    ['pelagos-m--tide-octopus', /Imite coffres et rochers/],
    ['pelagos-m--deep-lantern', /point d’extraction.*gueule circulaire/],
    ['pelagos-m--swimmer-xeno', /sous les pontons.*gouvernail/],
    ['cinder-12--lava-skimmer', /Glisse sur les coulées/],
  ];
  for (const [id, evidence] of cases) {
    const native = ecology.ECOLOGY_V8_ENEMY_BY_ID[id];
    assert(native); assert.match(native.behavior, evidence);
    assert.equal(ecologyRuntime.ecologyV8RuntimeProfile(native).mobility, 'flying', 'the source really uses an air-controller proxy');
    const profile = catalogue.reserveCaptureDefinitionV2('hunt-ecology-v8', id);
    assert.equal(profile.sourcePhysical.mobility, 'flying', 'historical source metadata remains untouched');
    const reason = mobility.reserveHuntNativeMobilityIssuesV1('vharuun', [{ id: 'existing-individual', definitionId: profile.id }])[0];
    assert(reason?.includes(profile.name)); assert.match(reason, /parcours .* continu.*reste en stase/);
  }
  for (const id of ['pelagos-m--reef-stalker', 'pelagos-m--hunter-manta', 'nivalis-k--frost-manta']) {
    const profile = catalogue.reserveCaptureDefinitionV2('hunt-ecology-v8', id);
    assert.deepEqual(mobility.reserveHuntNativeMobilityIssuesV1('vharuun', [{ id, definitionId: profile.id }]), [], 'explicit amphibians and gliders stay available');
  }
  const hydra = worlds.reserveEndgamePreyIdV2('mire-hydra-young');
  assert(hydra); assert(worlds.reservePreyV1(hydra));
  assert.deepEqual(mobility.reserveHuntNativeMobilityIssuesV1('vharuun', [{ id: 'hydra', definitionId: hydra }]), [], 'the actual native young mire hydra never receives a guessed waterOnly restriction');
});

test('eligible native flyers freeze their identities and keep actual altitude after deployment', () => {
  let checked = 0;
  for (const profile of catalogue.RESERVE_CAPTURE_PROFILES_V2.filter(row => row.eligibility === 'eligible' && row.sourcePhysical.mobility === 'flying')) {
    const prey = [{ id: 'mobility-probe', definitionId: profile.id, source: 'stasis' }];
    if (mobility.reserveHuntNativeMobilityIssuesV1('vharuun', prey).length) continue;
    // Isolated physics fixture, using the same actual constructors as launch.
    const base = sim.createReserveHuntFieldV1({ runId: 'native-flight-probe', shipId: 'classic-predator-spaceship',
      draft: { ...domain.createReserveHuntV1('probe').draft, headStartSeconds: 0 },
      loadout: historic.scenarios[0].initial.loadout, paidCost: 64, launchRevision: 1, prey, supports: [] });
    const field = mobility.enableReserveHuntNativeMobilityV1(tactics.enableReserveHuntTacticsV1(hybrid.upgradeReserveHuntFieldV2(base)));
    assert.deepEqual(field.hybrid.nativeMobility, { version: 1, flyerIds: ['mobility-probe'] });
    const after = step(field, Array.from({ length: 150 }, () => ({}))), motion = after.hybrid.actors['mobility-probe'];
    assert.equal(after.prey[0].status, 'active'); assert.equal(motion.grounded, false);
    assert(motion.z > 0 && motion.z <= mobility.RESERVE_NATIVE_FLIGHT_V1.maxZ, profile.id);
    assert.equal(motion.vz, 0); checked++;
  }
  assert(checked > 25, 'multiple native families use the actual flight controller');
});

let flown;
function flyingCampaign() {
  if (flown) return flown;
  const h = make(), capture = playReserveCaptureV2(h, { source: 'isles-fauna-v1', definitionId: 'aigle' });
  capture.settle(); const receipt = clone(h.game.save.reserveCaptureIntakeV2.pending[0]);
  h.commit(h.admissionProposal());
  const equipped = { ...h.game.save, loadout: { ...h.game.save.loadout, gearIds: ['netgun', 'medicomp'] } };
  const written = h.saves.writeSaveWithStatus(equipped, h.game.storage, h.game.key);
  assert(written.persisted, written.failure); h.game.save = written.save;
  h.launch(receipt.captureId, 'vharuun', rules);
  const initial = clone(h.game.save.reserveHuntV1.active);
  h.reserve({ type: 'deployment-skip' });
  return flown = { h, receipt, initial };
}

test('real capture/admission/deployment flies across authored portals, reloads exactly and never gains ground tracks', () => {
  const { h, receipt, initial } = flyingCampaign();
  assert.deepEqual(h.game.save.reserveHuntV1.active.hybrid.nativeMobility.flyerIds, [receipt.captureId]);
  const start = clone(h.game.save.reserveHuntV1.active), startScene = initial.hybrid.actors[receipt.captureId].sceneId;
  h.advance(() => ({}), field => field.hybrid.actors[receipt.captureId].sceneId !== startScene, 4000);
  const field = h.game.save.reserveHuntV1.active, at = field.hybrid.actors[receipt.captureId];
  assert(at.lastPortalTick > 0); assert(at.z > 0); assert.equal(at.grounded, false);
  assert(field.tick >= start.tick); assert.equal(field.hybrid.tracks.filter(track => track.actorId === receipt.captureId).length, 0);
  const bytes = h.game.storage.getItem(h.game.key), restored = h.saves.loadSaveWithStatus(h.game.storage, h.game.key);
  assert(restored.loaded); assert.deepEqual(restored.save.reserveHuntV1.active, field);
  assert.equal(h.game.storage.getItem(h.game.key), bytes, 'reading a parked/paused field does not advance flight');
  const frames = Array.from({ length: 90 }, () => ({}));
  assert.deepEqual(step(clone(field), frames), step(clone(restored.save.reserveHuntV1.active), frames), 'same replay after pause/reload');
  for (const mutate of [
    f => f.hybrid.nativeMobility.version = 2,
    f => f.hybrid.nativeMobility.flyerIds.push(receipt.captureId),
    f => f.hybrid.nativeMobility.flyerIds[0] = 'invented-body',
    f => f.hybrid.actors[receipt.captureId].z = mobility.RESERVE_NATIVE_FLIGHT_V1.maxZ + 1,
    f => f.hybrid.actors[receipt.captureId].grounded = true,
  ]) {
    const invalid = clone(field); mutate(invalid); assert.equal(sim.reserveHuntFieldValidV1(invalid), false);
  }
});

test('ordinary net inputs stun a flying bird, gravity brings it down, and capture/return preserves its original receipt', () => {
  const { h, receipt } = flyingCampaign();
  let airborne = false, falling = false, landedStunned = false;
  h.advance(field => {
    const prey = field.prey[0], at = field.hybrid.actors[prey.id];
    airborne ||= prey.status === 'active' && !at.grounded && at.z > 25;
    falling ||= prey.status === 'stunned' && at.z > 0 && at.vz < 0;
    landedStunned ||= prey.status === 'stunned' && at.grounded && at.z === 0;
    return at.sceneId !== field.hybrid.sceneId ? h.pilot.travel(field, at.sceneId)
      : { ...h.pilot.toward(field, prey), attack: 'stun', capture: true };
  }, field => field.prey[0].status === 'captured');
  assert(airborne); assert(falling, 'the actual stun hands the airborne body to gravity'); assert(landedStunned);
  assert.equal(h.game.save.reserveHuntV1.active.hybrid.actors[receipt.captureId].z, 0);
  h.returnToShip();
  const captive = h.game.save.reserveHuntV1.captives.find(row => row.id === receipt.captureId);
  assert.equal(captive.status, 'stasis'); assert.equal(captive.recaptures, 1);
  assert.deepEqual(captive.provenance.receipt, receipt);
  assert.deepEqual(h.saves.loadSaveWithStatus(h.game.storage, h.game.key).save.reserveHuntV1.captives.find(row => row.id === receipt.captureId), captive);
});
