import assert from 'node:assert/strict';
import { apprenticeTrialFixtureV5 } from './apprentice-trial-v5-fixture.mjs';
import { withApprenticeSpawnSeedV7 } from './apprentice-twenty-v7.mjs';

export const LIFE_MEMORY_MODULES_V8 = [
  'app/game/systems/apprenticeLifeReadoutV8.ts', 'app/game/systems/lifePathsV1.ts',
  'app/game/systems/successionV6.ts', 'app/game/systems/companionDeathV4.ts',
  'app/game/LifePathsPanelV1.tsx', 'app/game/LifeMemoryV2.tsx',
];
const clone = value => JSON.parse(JSON.stringify(value));

/** CPU-generated campaign snapshots shared by the behavioral and browser
 * recipes. The browser presents the saved observations; it does not play this
 * combat or the admitted later casualty. Each admission is exported below. */
export function createLifeMemoryCasesV8(qa) {
  const { load } = qa, fixture = apprenticeTrialFixtureV5(qa, { id: 'apprentice-narek' }), f = fixture;
  const saves = load('app/game/save.ts'), residence = load('app/game/systems/companionResidence.ts');
  const triad = load('app/game/systems/planetInsertion.ts'), insertion = load('app/game/systems/huntInsertion.ts');
  const death = load('app/game/systems/companionDeathV4.ts'), arrival = load('app/game/systems/planetArrival.ts');
  const prepared = f.prepared();
  const returned = withApprenticeSpawnSeedV7(() => f.returned(prepared)).after;
  const ready = f.heal(returned);
  const assembled = f.teach(ready, { type: 'trial-assemble', id: f.id, host: f.host, observation: f.context(ready).observation });
  const blooded = f.teach(assembled, { type: 'trial-recognize', id: f.id, kind: 'quiet', host: f.host, observation: f.context(assembled).observation });

  const world = load('app/game/systems/worldBlueprints.ts').worldBlueprintFor('volcano-bad-blood');
  const missionId = world.missionId, encounterRun = blooded.missionProgress[missionId].attempts;
  const runId = 'life-memory-v8-later-casualty';
  const binding = { ownerCreatedAt: f.owner, missionId, encounterRun, shipId: f.shipId, insertion: f.plan };
  const bound = residence.bindCompanionResidenceMission(blooded, binding);
  assert.equal(bound.accepted, true, bound.message);
  const state = insertion.createHuntInsertion(f.plan, runId, world), actor = state.companions.find(row => row.id === f.id);
  const lava = world.hazards.find(row => row.kind === 'lava');
  // An admitted initial position and wound; exposure, death and the receipt
  // subsequently belong to the unchanged native companion runtime.
  Object.assign(actor, { x: lava.x + 100, y: world.floorY - actor.height, order: 'hold' });
  insertion.hurtHuntCompanion(actor, actor.maxHealth + 1);
  state.mortalityV4 = death.createCompanionMortalityV4(runId, missionId, encounterRun);
  const player = { x: 950, y: world.floorY - 112, width: 64, height: 112, facing: 1, grounded: true, medicomps: 4 };
  for (let frame = 0; frame < 120; frame++) insertion.stepHuntCompanions(state, {
    delta: .1, elapsed: 2 + (frame + 1) / 10, world, player, enemies: [], extracting: false,
  });
  assert.equal(actor.status, 'dead'); assert.equal(state.mortalityV4.deaths.length, 1);
  const roster = triad.recordExpeditionDeathsV4(blooded.expeditionRoster, f.owner, runId, f.plan, f.shipId, state.mortalityV4.deaths);
  assert.ok(roster);
  const survivor = state.companions.find(row => row.id !== f.id);
  survivor.x = world.extraction.x - survivor.width / 2; survivor.grounded = true;
  assert.equal(insertion.beginHuntCompanionBoarding(state, world), true);
  insertion.completeHuntCompanionBoarding(state);
  const outcome = insertion.huntInsertionOutcome(state, runId);
  const settledRoster = triad.settleExpeditionOutcome(roster, f.owner, runId, f.plan, f.shipId, outcome);
  assert.ok(settledRoster);
  const landing = arrival.completePlanetArrivalHandoff(arrival.requestPlanetArrivalHandoff(arrival.createPlanetArrival({
    ...binding, runId, personalShipId: f.shipId, hunterPresetId: blooded.appearance.presetId,
  })));
  const current = { ...blooded, companionResidence: bound.state, expeditionRoster: roster, planetArrival: landing };
  const result = f.rawResult(missionId, { insertionOutcome: outcome });
  const progressed = { ...saves.applyMissionResult(current, result), expeditionRoster: settledRoster, planetArrival: null, planetArrivalRun: null };
  const settled = residence.settleCompanionResidenceMission(current, progressed, result,
    { ownerSaveCreatedAt: f.owner, missionId, encounterRun, runId });
  assert.equal(settled.accepted, true, settled.message);
  const finalSave = { ...progressed, companionResidence: settled.state };
  const imported = saves.parseSaveImport(saves.exportSave(finalSave)); assert.ok(imported.save, imported.failure);
  const deceased = imported.save;

  const futureRoster = clone(blooded); futureRoster.expeditionRoster.version = 999;
  const invalidRoster = clone(blooded); invalidRoster.expeditionRoster.ownerCreatedAt = 'foreign-campaign';
  const legacy = apprenticeTrialFixtureV5(qa, { id: 'cadet-sable' }).trained(); delete legacy.apprenticeMentorshipV2;
  function entry(id, label, save, personalRite, availability, warning = false, apprenticeId = f.id) {
    return { id, label, save, expected: { apprenticeId, personalRite,
      witness: ['awaiting-ceremony', 'blooded'].includes(personalRite) ? 'Ka’rhek' : null,
      availability, warning } };
  }
  const nativeAvailability = save => {
    const member = residence.inspectCompanionResidence(save.companionResidence, save.createdAt).state.members.find(row => row.id === f.id);
    return ({ ready: 'Disponible au dernier relevé', recovering: 'Soins au dernier relevé', missing: 'Disparu au dernier relevé',
      suspended: 'Accord suspendu au dernier relevé', dead: 'Mort consignée' })[residence.companionResidenceAvailability(save, member)];
  };
  const cases = [
    entry('prepared', 'Épreuve proposée', prepared, 'prepared', nativeAvailability(prepared)),
    entry('returned', 'Retour avant reconnaissance', returned, 'awaiting-ceremony', nativeAvailability(returned)),
    entry('blooded', 'Reconnaissance personnelle', blooded, 'blooded', nativeAvailability(blooded)),
    entry('deceased', 'Mort après le rite acquis', deceased, 'blooded', 'Mort consignée'),
    entry('future-roster', 'Registre de terrain plus récent', futureRoster, 'blooded', 'État du compagnon à vérifier', true),
    entry('invalid-roster', 'Registre de terrain étranger', invalidRoster, 'blooded', 'État du compagnon à vérifier', true),
    entry('legacy-cadet', 'Cadet de bord antérieur au rite personnel', legacy, 'none', 'Disponible au dernier relevé', false, 'cadet-sable'),
  ];
  return { cases, fixture, returned, ready, blooded, deceased,
    admissions: {
      combat: 'One real native V5 bounded fight and paired extraction with V7 seed 0x20261210. Prior training/recruitment, clear arena, assisted prey where required and mission objectives at extraction retain the declared V5 admissions.',
      ceremony: 'The two actual archive decisions assemble and recognize the returning apprentice.',
      casualty: 'A later ally starts wounded in native volcano lava. The unchanged runtime produces twelve exposure seconds and its death receipt. Survivor placement at extraction and mission objectives are admitted for the real boarding and settlement reducers.',
      legacy: 'The old cadet case preserves actual training/recruitment records while admitting a save without the later mentorship register.',
      protected: 'Future and foreign roster variants are deliberate invalid-read cases, not valid playable saves.',
      presentation: 'CPU snapshots for production React components; rendering these cases is not a browser-played combat, complete map or artistic certification.',
    } };
}
