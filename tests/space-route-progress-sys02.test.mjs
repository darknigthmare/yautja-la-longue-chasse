import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const saves = qa.load('app/game/save.ts');
const { shipReceiptV161 } = qa.load('app/game/systems/shipReceiptV161.ts');
const key = saves.SAVE_STORAGE_KEY;

function blooded(owner) {
  const save = saves.defaultSave(owner);
  save.profile.rankId = 'blooded';
  save.profile.honor = 250;
  return save;
}

const campaign = playShipAcquisitionV161(qa, blooded('2026-12-08T11:00:00.000Z'));
const context = save => ({ ownerCreatedAt: save.createdAt, ship: routes.spacePersonalShipV159(save) });
const ctx = context(campaign);
const engage = routeId => ({ kind: 'engage', routeId });
const advance = { kind: 'advance' };
const choiceA = { kind: 'choose', option: 0 };

function step(state, action) {
  const result = routes.actSpaceRoutesV159(state, action, ctx);
  assert.equal(result.accepted, true, result.message);
  assert.equal(routes.inspectSpaceRoutesV159(result.state, campaign.createdAt).status, 'valid');
  return result.state;
}

function refused(state, action, authority = ctx) {
  const before = structuredClone(state);
  const result = routes.actSpaceRoutesV159(state, action, authority);
  assert.equal(result.accepted, false, action.kind);
  assert.equal(result.changed, false);
  assert.deepEqual(state, before);
  return result.state;
}

// A real first trip with a nonzero delay on choice A.
function pending() {
  const state = step(step(null, engage('route-oseris-kaail')), advance);
  assert.equal(routes.pendingSpaceIncidentV159(state)?.id, 'SPACE-E08');
  return state;
}

function storage() {
  const entries = new Map();
  return {
    get length() { return entries.size; },
    key: index => [...entries.keys()][index] ?? null,
    getItem: name => entries.get(name) ?? null,
    setItem: (name, value) => entries.set(name, String(value)),
    removeItem: name => entries.delete(name),
    snapshot: () => [...entries],
  };
}

test('SYS02-R1-QA-001 · Les droits remis au chantier ne permettent pas encore un départ', () => {
  const local = routes.spaceRoutesFromV159('system-oseris');
  assert.ok(local.length > 0);
  for (const [stop, status] of [['report', 'in-progress'], ['rights', 'rights-issued']]) {
    const visible = playShipAcquisitionV161(qa, blooded(campaign.createdAt), stop);
    assert.equal(shipReceiptV161(visible).status, status);
    assert.equal(shipReceiptV161(visible).receipt, null);
    for (const route of local) assert.equal(refused(null, engage(route.id), context(visible)), null);
  }
  assert.equal(ctx.ship.owned, true);
  for (const route of local) assert.equal(step(null, engage(route.id)).trip.manifest.shipId, ctx.ship.shipId);
});

test('SYS02-R1-QA-011 · Pour atteindre Tempest, chaque liaison doit être réellement parcourue', () => {
  let state = routes.createSpaceRoutesV159(campaign.createdAt);
  const itinerary = routes.planSpaceRouteV159(state.currentSystemId, 'system-tempest');
  assert.equal(itinerary.legs, 10);
  assert.equal(itinerary.segments.length, 3);
  const lastRoute = itinerary.segments.at(-1).route.id;
  assert.deepEqual(refused(state, engage(lastRoute)), state);

  for (const { route, fromSystemId, toSystemId } of itinerary.segments) {
    assert.equal(state.currentSystemId, fromSystemId);
    assert.ok(routes.spaceRoutesFromV159(fromSystemId).some(link => link.id === route.id));
    state = step(state, engage(route.id));
    const { tripId } = state.trip;
    let expectedLegs = route.legs;
    // One possible delay and one confirmation if the incident occurs at the last step.
    for (let i = 0; i < route.legs + 2 && state.trip; i++) {
      const travelled = state.trip.legsDone;
      state = step(state, advance);
      if (state.trip) {
        assert.equal(state.currentSystemId, fromSystemId);
        assert.equal(state.trip.legsDone, travelled + 1);
        const incident = routes.pendingSpaceIncidentV159(state);
        if (incident) {
          state = step(state, choiceA);
          expectedLegs += routes.PROPOSED_INCIDENT_PROFILE_V159[incident.id].delayLegs[0];
        }
      } else {
        assert.ok(travelled + 1 >= expectedLegs);
      }
    }
    assert.equal(state.trip, null);
    assert.equal(state.currentSystemId, toSystemId);
    assert.deepEqual(state.arrivals.at(-1), { tripId, routeId: route.id, fromSystemId, toSystemId, legs: expectedLegs });
  }
  assert.equal(state.currentSystemId, 'system-tempest');
  assert.equal(state.arrivals.length, 3);
  assert.equal(state.arrivalClockV8.arrivalsSinceMigration, 3);
});

test('SYS02-R1-QA-017 · Le tirage initial, même absent, survit à un export et une reprise', () => {
  const draws = [];
  for (const { id } of routes.spaceRoutesFromV159('system-oseris')) {
    const state = step(null, engage(id));
    const serialized = saves.exportSave({ ...campaign, spaceRoutesV159: state });
    const imported = saves.parseSaveImport(serialized);
    assert.ok(imported.save, imported.failure);
    const { trip } = imported.save.spaceRoutesV159;
    assert.deepEqual(trip, state.trip);
    const draw = routes.drawSpaceIncidentV159(trip.tripId, trip.routeId);
    assert.deepEqual(trip.incident, draw && { ...draw, option: null });
    draws.push(draw);
  }
  assert.ok(draws.includes(null));
  assert.ok(draws.some(Boolean));
});

test('SYS02-R1-QA-018 · Incident en attente, progression et repli bloqués dans le modèle et le panneau', () => {
  const state = pending();
  for (const action of [advance, { kind: 'begin-return' }, { kind: 'cancel-before-movement' }]) {
    assert.deepEqual(refused(state, action), state);
  }
  const render = current => qa.render('app/game/SpaceRoutesPanelV159.tsx', {
    ...ctx, state: current, onAction: assert.fail,
  });
  const panel = render(state);
  assert.match(panel, /data-incident-id="SPACE-E08"/);
  assert.match(panel, /data-choice="0"/);
  assert.match(panel, /data-choice="1"/);
  assert.doesNotMatch(panel, /data-route-withdraw-options|Achever le trajet|Parcourir l’étape suivante/);
  const resumed = render(step(state, choiceA));
  assert.match(resumed, /data-route-withdraw-options/);
  assert.doesNotMatch(resumed, /data-choice="/);
});

test('SYS02-R1-QA-019 · Deux commandes A et une reprise ne produisent qu’un retard et un reçu', () => {
  const db = storage();
  const state = pending();
  const persist = current => {
    const write = saves.writeSaveWithStatus({ ...campaign, spaceRoutesV159: current }, db, key);
    assert.equal(write.persisted, true, write.failure);
  };
  persist(state);
  const chosen = step(state, choiceA);
  assert.deepEqual(refused(chosen, choiceA), chosen);
  persist(chosen);
  const loaded = saves.loadSaveWithStatus(db, key);
  assert.equal(loaded.source, 'primary');
  const resumed = loaded.save.spaceRoutesV159;
  assert.equal(resumed.trip.legsTotal, state.trip.legsTotal + 1);
  assert.deepEqual(resumed.incidentLog, [
    { tripId: state.trip.tripId, incidentId: 'SPACE-E08', option: 0, delayLegs: 1 },
  ]);
  assert.deepEqual(refused(resumed, choiceA), resumed);
  const lastLeg = step(resumed, advance);
  assert.equal(lastLeg.trip.legsDone, 2);
  persist(lastLeg);
  const arrived = step(lastLeg, advance);
  persist(arrived);
  assert.deepEqual(saves.loadSaveWithStatus(db, key).save.spaceRoutesV159, arrived);
  assert.equal(arrived.currentSystemId, 'system-kaail');
  assert.equal(arrived.arrivals[0].legs, 3);
  assert.deepEqual(arrived.incidentLog, resumed.incidentLog);
});

test('SYS02-R1-QA-035 · Un carnet futur bloque le repli sur la copie de secours et la réécriture', () => {
  const db = storage();
  const future = { ...pending(), version: routes.SPACE_ROUTES_V159_VERSION + 1, unknown: ['retain'] };
  const raw = JSON.stringify({ ...campaign, spaceRoutesV159: future });
  db.setItem(key, raw);
  db.setItem(key + '.backup', JSON.stringify(campaign));
  const before = db.snapshot();
  assert.equal(saves.loadSaveWithStatus(db, key).failure, 'future-version');
  assert.equal(refused(future, advance), null);
  const attempted = saves.writeSaveWithStatus(campaign, db, key);
  assert.equal(attempted.persisted, false);
  assert.equal(attempted.failure, 'protected-save');
  assert.deepEqual(db.snapshot(), before);
});

test('SYS02-R1-QA-036 · Une autre campagne propriétaire du même modèle ne peut reprendre le voyage', () => {
  const other = playShipAcquisitionV161(qa, blooded('2026-12-09T11:00:00.000Z'));
  const foreign = context(other);
  assert.equal(foreign.ship.shipId, ctx.ship.shipId);
  assert.notEqual(foreign.ship.instanceId, ctx.ship.instanceId);
  const state = pending();
  assert.equal(refused(state, choiceA, foreign), null);
  const db = storage();
  assert.equal(saves.writeSaveWithStatus(other, db, key).persisted, true);
  const before = db.snapshot();
  const imported = saves.importSaveWithStatus(JSON.stringify({ ...other, spaceRoutesV159: state }), db, key);
  assert.equal(imported.persisted, false);
  assert.equal(imported.failure, 'invalid-save');
  assert.deepEqual(db.snapshot(), before);
  assert.equal(routes.pendingSpaceIncidentV159(state).id, 'SPACE-E08');
});
