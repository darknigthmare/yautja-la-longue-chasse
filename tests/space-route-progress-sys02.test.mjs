import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { nativeLifeCallbackV5 } from './helpers/game-client-life-v5.mjs';
import {
  CHRONOLOGY_HERO_V8, chronologyCampaignApiV8, chronologyCampaignInitialV8,
  chronologyCampaignSessionV8, chronologyNextRouteV8, chronologyActV8, chronologySailV8,
} from './helpers/chronology-campaign-v8.mjs';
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

// Prévol V85/V87. La coque et les rites viennent des systèmes du jeu.
// Seul le propriétaire externe du registre et du stock est simulé. Chaque
// commande ouvre une nouvelle transaction à partir du dernier JSON validé.
const chronicle = qa.load('app/game/systems/clanChronicle.ts');
const { evaluateShipDepartureV85 } = qa.load('app/game/systems/shipOperationsV85.ts');
const { createShipCampaignTransactionV87 } = qa.load('app/game/systems/shipCampaignOperationsV87.ts');

function departureRites() {
  let state = chronicle.createClanChronicle();
  function prove(ids) {
    for (const id of ids) {
      const { sourceId } = chronicle.CHRONICLE_EVIDENCE.find(item => item.id === id);
      state = chronicle.recordChronicleEvidence(state, { id, sourceId }).state;
    }
  }
  prove(['intro-begun']);
  for (const rite of chronicle.CHRONICLE_RITES) {
    if (!rite.grantsRankId) continue;
    prove(rite.requiredEvidenceIds);
    state = chronicle.performChronicleRite(state, { id: rite.id, sourceId: rite.sourceId }).state;
    if (rite.grantsRankId === 'blooded') return state;
  }
  assert.fail('Le rite requis pour le départ manque dans la chronique.');
}

function preflight({ fuel = 5, extraGuest = false, secured = true } = {}) {
  const ownerSaveCreatedAt = campaign.createdAt;
  const { shipId, instanceId } = shipReceiptV161(campaign).receipt;
  const route = { originId: 'SPACE-BASE-01', relayId: 'route-relay-one', destinationId: 'SPACE-BASE-02' };
  const people = extraGuest ? ['hunter', 'medic', 'guest'] : ['hunter', 'medic'];
  const manifest = {
    id: 'sys02-departure', ownerSaveCreatedAt, shipId, kind: 'spatial',
    originId: route.originId, destinationId: route.destinationId,
    originBranchId: 'present', destinationBranchId: 'present',
    travellers: people.map(role => ({ id: role, name: role, role, condition: 'fit', branchId: 'present' })),
    cargo: [{ id: 'loan-kit', name: 'Kit prêté', units: 1, ownerId: 'lender', purpose: 'loan', branchId: 'present' }],
    outwardFuel: 2, returnFuelReserve: 3,
  };
  const departureContext = {
    ownerSaveCreatedAt, chronicle: departureRites(), availableShipId: shipId,
    capacity: { persons: 2, medicalPlaces: 0, cargoUnits: 1 },
    availablePersonIds: people, availableCargoIds: ['loan-kit'], availableFuel: fuel,
    routeConfirmed: true, destinationApproved: true, warpModuleInstalled: false, returnAnchorId: null,
  };
  const facts = {
    ownerSaveCreatedAt, active: true, focused: true, suspended: false, manifest, route,
    hullProof: { ownerSaveCreatedAt, shipId, kind: 'acquisition-receipt', sourceId: instanceId },
    physicalPost: { operationId: manifest.id, stationId: 'galaxy-map', reachedByWalking: true },
    boardedPersonIds: people, consentingPersonIds: people, securedCargoIds: secured ? ['loan-kit'] : [],
    observedReturn: null,
  };
  let saved = JSON.stringify({ fuel });
  const read = () => JSON.parse(saved);
  const debits = [];
  function dispatch(type, action) {
    const availableFuel = read().fuel;
    return createShipCampaignTransactionV87({
      read: () => read().ledger,
      context: () => ({ ...facts, availableFuel, departureContext: { ...departureContext, availableFuel } }),
      commit({ expectedRevision, ledger, fuelDelta }) {
        const previous = read();
        if (expectedRevision !== (previous.ledger?.revision ?? 0) || previous.fuel < fuelDelta) {
          return { persisted: false };
        }
        saved = JSON.stringify({ ledger, fuel: previous.fuel - fuelDelta });
        debits.push(fuelDelta);
        return { persisted: true };
      },
    })(type === 'flight' ? { type, action } : { type });
  }
  return { manifest, departureContext, facts, read, debits, dispatch };
}

function refuseReservation(flight) {
  const before = flight.read();
  const result = flight.dispatch('reserve');
  assert.equal(result.ok, false);
  assert.equal(result.changed, false);
  assert.deepEqual(result.ledger.operations, []);
  assert.deepEqual(flight.read(), before);
  assert.deepEqual(flight.debits, []);
  return result.message;
}

test('SYS02-R1-QA-004 · Trois voyageurs présents et consentants dépassent les deux places du bord', () => {
  const flight = preflight({ extraGuest: true });
  const result = evaluateShipDepartureV85(flight.manifest, flight.departureContext);
  assert.equal(result.people, 3);
  assert.deepEqual(result.missing, ['Dépassement des places de voyage : 3 pour 2.']);
  refuseReservation(flight);
  flight.departureContext.capacity.persons = 3;
  assert.equal(flight.dispatch('reserve').ok, true);
  assert.deepEqual(flight.read().ledger.operations[0].departure.manifest.travellers, flight.manifest.travellers);
});

test('SYS02-R1-QA-006 · Le fret prêté reste au prêteur avant et après confirmation de l’arrimage', () => {
  const flight = preflight({ secured: false });
  const cargo = structuredClone(flight.manifest.cargo);
  assert.equal(evaluateShipDepartureV85(flight.manifest, flight.departureContext).allowed, true);
  assert.match(refuseReservation(flight), /objets arrimés/);
  assert.deepEqual(flight.manifest.cargo, cargo);
  flight.facts.securedCargoIds = ['loan-kit'];
  assert.equal(flight.dispatch('reserve').ok, true);
  assert.deepEqual(flight.read().ledger.operations[0].departure.manifest.cargo, cargo);
});

test('SYS02-R1-QA-007 · Le plein de l’aller seul ne garantit pas la réserve du retour', () => {
  for (const fuel of [2, 4]) {
    const flight = preflight({ fuel });
    assert.deepEqual(evaluateShipDepartureV85(flight.manifest, flight.departureContext).missing,
      ['Le carburant disponible ne couvre pas l’aller et la réserve de retour.']);
    refuseReservation(flight);
  }
  const exact = preflight({ fuel: 5 });
  assert.equal(exact.dispatch('reserve').ok, true);
  assert.deepEqual(exact.debits, [5]);
  assert.equal(exact.read().fuel, 0);
  assert.equal(exact.read().ledger.operations[0].flight.revision, 0);
});

test('SYS02-R1-QA-008 · Une annulation relue avant mouvement rend le débit exact une seule fois', () => {
  const flight = preflight({ fuel: 7 });
  assert.equal(flight.dispatch('reserve').ok, true);
  const reserved = flight.read();
  assert.equal(reserved.fuel, 2);
  assert.equal(reserved.ledger.operations[0].phase, 'reserved');
  assert.equal(flight.dispatch('reserve').changed, false);
  assert.deepEqual(flight.read(), reserved);
  assert.equal(flight.dispatch('cancel-before-movement').ok, true);
  const cancelled = flight.read();
  assert.equal(cancelled.fuel, 7);
  const [receipt] = cancelled.ledger.operations;
  assert.equal(receipt.phase, 'cancelled');
  assert.equal(receipt.fuelReturned, receipt.reservedFuel);
  assert.equal(flight.dispatch('cancel-before-movement').changed, false);
  assert.deepEqual(flight.read(), cancelled);
  assert.deepEqual(flight.debits, [5, -5]);
});

function checkpoint(save, db = storage()) {
  const write = saves.writeSaveWithStatus(save, db, key);
  assert.equal(write.persisted, true, write.failure);
  const loaded = saves.loadSaveWithStatus(db, key);
  assert.equal(loaded.source, 'primary');
  return loaded.save;
}

test('SYS02-R1-QA-012 · La route interdite signale son risque et exige son propre accord W3-S18', () => {
  const { withW3S18RoutePost } = qa.load('app/game/systems/w3S18RoutePost.ts');
  const routeId = 'route-pelagos-tempest';
  let atDock = routes.createSpaceRoutesV159(campaign.createdAt);
  for (const { route } of routes.planSpaceRouteV159(atDock.currentSystemId, 'system-pelagos').segments) {
    atDock = step(atDock, engage(route.id));
    for (let leg = 0; leg < route.legs + 2 && atDock.trip; leg++) {
      atDock = step(atDock, advance);
      if (routes.pendingSpaceIncidentV159(atDock)) atDock = step(atDock, choiceA);
    }
    assert.equal(atDock.trip, null);
  }
  assert.equal(atDock.currentSystemId, 'system-pelagos');
  const panel = qa.render('app/game/SpaceRoutesPanelV159.tsx', { ...ctx, state: atDock, onAction: assert.fail });
  const row = panel.split('data-route-id="route-pelagos-tempest"')[1]?.split('</li>')[0];
  assert.ok(row);
  assert.match(row, /data-route-type="interdite"/);
  assert.match(row, /Route interdite · risque très élevé/);
  const atPost = command => withW3S18RoutePost('a'.repeat(64), 2, command);
  atPost(post => refused(atDock, { kind: 'w3-engage', routeId, post }));
  const other = atPost(post => step(atDock, { kind: 'w3-authorize', routeId: 'route-cinder-pelagos', post }));
  atPost(post => refused(other, { kind: 'w3-engage', routeId, post }));
  const agreed = atPost(post => step(other, { kind: 'w3-authorize', routeId, post }));
  const state = checkpoint({ ...campaign, spaceRoutesV159: agreed }).spaceRoutesV159;
  assert.deepEqual(state.w3S18Passage, agreed.w3S18Passage);
  for (const local of routes.spaceRoutesFromV159(state.currentSystemId)) {
    if (local.id !== routeId) atPost(post => refused(state, { kind: 'w3-engage', routeId: local.id, post }));
  }
  assert.equal(state.trip, null);
  assert.equal(state.tripSequence, atDock.tripSequence);
  const travelling = atPost(post => step(state, { kind: 'w3-engage', routeId, post }));
  assert.deepEqual(travelling.trip.manifest.w3S18Passage, agreed.w3S18Passage);
  assert.equal(travelling.w3S18Passage, undefined);
});

const battle = qa.load('app/game/systems/spaceRouteIncidentBattleV1.ts');
const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
const supplies = qa.load('app/game/systems/spaceHullSupplyR1D.ts');
const dock = qa.load('app/game/systems/spaceHullDockServiceR1D.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');

function combatInTransit() {
  const initial = routes.createSpaceRoutesV159(campaign.createdAt);
  for (let sequence = 1; sequence <= 170; sequence++) {
    for (const route of routes.spaceRoutesFromV159(initial.currentSystemId)) {
      const incident = routes.drawSpaceIncidentV159(routes.spaceTripIdV159(sequence), route.id);
      if (!incident || !battle.spaceRouteIncidentBattleProfileV1(incident.incidentId)) continue;
      let state = step({ ...initial, tripSequence: sequence - 1 }, engage(route.id));
      for (let leg = 0; leg < incident.atLeg; leg++) state = step(state, advance);
      return state;
    }
  }
  assert.fail('Aucun incident de combat sur les routes de départ.');
}


function losePropulsion() {
  const state = combatInTransit();
  const pilot = battle.pendingSpaceRouteIncidentPilotV1(state, ctx.ship);
  assert.ok(pilot);
  const report = battle.spaceRouteIncidentBattleReportV1(
    { outcome: 'victory', dishonour: 0, hullLeft: 0 }, null, { observeHull: true });
  const result = battle.resolveSpaceRouteIncidentBattleV1(state,
    { incidentId: pilot.incidentId, tripId: pilot.tripId, report }, ctx);
  assert.equal(result.accepted, true, result.message);
  return { state, pilot, broken: result.state };
}

test('SYS02-R1-QA-024 · À propulsion nulle, la balise survit à la reprise sans arrivée automatique', () => {
  const { state: pendingBattle, pilot, broken } = losePropulsion();
  const signal = step(broken, { kind: 'send-distress' });
  const resumed = checkpoint({ ...campaign, spaceRoutesV159: signal }).spaceRoutesV159;
  assert.equal(routes.spaceHullForPersonalShipV159(resumed, ctx.ship).integrityPercent, 0);
  assert.equal(resumed.trip.tripId, pilot.tripId);
  assert.equal(resumed.trip.legsDone, pendingBattle.trip.legsDone);
  assert.deepEqual(resumed.location, pendingBattle.location);
  assert.deepEqual(resumed.arrivals, []);
  assert.equal(resumed.trip.distressR1C.hullInstanceId, ctx.ship.instanceId);
  assert.deepEqual(resumed.distressLogR1C.map(call => call.status), ['sent-unacknowledged']);
  for (const action of [advance, { kind: 'begin-return' }, { kind: 'send-distress' }]) refused(resumed, action);
});

function damagedHangar() {
  const owner = campaign.createdAt;
  const { instanceId, shipId } = ctx.ship;
  const damage = hull.recordSpaceRouteBattleHullR1C(undefined, {
    ownerCreatedAt: owner, hullInstanceId: instanceId, shipId,
    tripId: routes.spaceTripIdV159(1), incidentId: 'SPACE-E05', hullLeft: 45,
  });
  return {
    ...campaign, profile: { ...campaign.profile, clanMarks: 600 },
    clanShipDocking: { ...docking.createClanShipDockingState(owner, shipId), status: 'aboard', roomId: 'hangar' },
    spaceRoutesV159: { ...routes.createSpaceRoutesV159(owner), tripSequence: 1, hullConditionsR1C: damage },
  };
}

const kitPrice = supplies.SPACE_HULL_KIT_PRICE_R1D;
const buyKit = { kind: 'buy-kit', expectedPurchaseSerial: 0, expectedPriceMarks: kitPrice };
const diagnose = { kind: 'diagnose-hull' };
const install = { kind: 'install-kit' };
const stock = save => supplies.hullKitStockR1D(save.spaceRoutesV159.shipHullSuppliesR1D);
const health = save => routes.spaceHullForPersonalShipV159(save.spaceRoutesV159, ctx.ship).integrityPercent;

function service(save, action) {
  const result = dock.actSpaceHullDockServiceR1D(save, action);
  assert.equal(result.accepted, true, result.message);
  return { ...save, spaceRoutesV159: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
}

test('SYS02-R1-QA-026 · Même diagnostiquée, la coque ne se répare pas avec un casier vide', () => {
  const save = checkpoint(service(damagedHangar(), diagnose));
  const before = structuredClone(save);
  assert.equal(stock(save), 0);
  const result = dock.actSpaceHullDockServiceR1D(save, install);
  assert.equal(result.accepted, false);
  assert.equal(result.clanMarks, 600);
  assert.deepEqual(result.state, before.spaceRoutesV159);
  assert.deepEqual(save, before);
  assert.equal(health(save), 45);
  assert.equal(health(service(service(save, buyKit), install)), 70);
});

test('SYS02-R1-QA-027 · Après chaque reprise, une seule réparation et un seul débit pour la coque', () => {
  const db = storage();
  let save = checkpoint(damagedHangar(), db);
  for (const action of [buyKit, diagnose, install]) {
    save = checkpoint(service(save, action), db);
    assert.equal(save.profile.clanMarks, 600 - kitPrice);
    assert.equal(stock(save), action === install ? 0 : 1);
    assert.equal(health(save), action === install ? 70 : 45);
  }
  const ledger = save.spaceRoutesV159.shipHullSuppliesR1D;
  assert.equal(ledger.purchases.length, 1);
  assert.equal(ledger.uses.length, 1);
  assert.equal(ledger.uses[0].purchaseId, ledger.purchases[0].id);
  for (const stale of [buyKit, install]) {
    assert.equal(dock.actSpaceHullDockServiceR1D(save, stale).accepted, false);
  }
  const reread = saves.loadSaveWithStatus(db, key).save;
  assert.deepEqual(save.spaceRoutesV159, reread.spaceRoutesV159);
  assert.equal(save.profile.clanMarks, reread.profile.clanMarks);
});

test('SYS02-R1-QA-034 · Une écriture refusée ne valide ni choix en transit ni débit au hangar', () => {
  for (const [initial, apply] of [
    [{ ...campaign, spaceRoutesV159: pending() }, save => ({ ...save, spaceRoutesV159: step(save.spaceRoutesV159, choiceA) })],
    [damagedHangar(), save => service(save, buyKit)],
  ]) {
    const db = storage();
    const before = checkpoint(initial, db);
    const original = db.snapshot();
    const next = apply(before);
    const write = db.setItem;
    db.setItem = (name, value) => {
      if (name === key) throw new Error('Quota atteint');
      write(name, value);
    };
    const rejected = saves.writeSaveWithStatus(next, db, key);
    assert.equal(rejected.persisted, false);
    assert.equal(rejected.failure, 'write-failed');
    assert.deepEqual(db.snapshot(), original);
    db.setItem = write;
    const resumed = saves.loadSaveWithStatus(db, key).save;
    assert.deepEqual(resumed.spaceRoutesV159, before.spaceRoutesV159);
    assert.equal(resumed.profile.clanMarks, before.profile.clanMarks);
    const committed = checkpoint(apply(resumed), db);
    assert.notDeepEqual(committed.spaceRoutesV159, before.spaceRoutesV159);
    assert.deepEqual(committed.spaceRoutesV159, next.spaceRoutesV159);
    assert.equal(committed.profile.clanMarks, next.profile.clanMarks);
  }
});

function approachDock() {
  const operation = preflight({ fuel: 7 });
  assert.equal(operation.dispatch('reserve').ok, true);
  const read = () => operation.read().ledger.operations[0].flight;
  function act(action) {
    const result = operation.dispatch('flight', action);
    assert.equal(result.ok, true, result.message);
    assert.equal(result.changed, true, result.message);
  }
  for (let tick = 0; tick < 40 && read().phase !== 'locks'; tick++) {
    const { phase, lateral, speed } = read();
    if (phase === 'alignment') act(lateral ? { type: 'lateral', direction: lateral > 0 ? -1 : 1 } : { type: 'align' });
    else act(speed > 1 ? { type: 'speed', direction: -1 } : { type: 'advance' });
  }
  assert.equal(read().phase, 'locks');
  return { operation, read, act };
}

test('SYS02-R1-QA-009 · Après mouvement, ni une panne ni une reprise ne recréent la réserve', () => {
  // The V87 fuel book and the V159 campaign route are distinct systems. Do
  // not manufacture a shared fuel field or inject a receipt into the save.
  const { operation } = approachDock();
  const before = operation.read();
  for (let i = 0; i < 2; i++) {
    assert.equal(operation.dispatch('cancel-before-movement').ok, false);
    assert.deepEqual(operation.read(), before);
  }
  assert.deepEqual(operation.debits.filter(Boolean), [5]);
  assert.equal(before.fuel, 2);
  assert.equal(before.ledger.operations[0].fuelReturned, 0);
  const { state, broken } = losePropulsion();
  const db = storage();
  const saved = checkpoint({ ...campaign, spaceRoutesV159: broken }, db);
  assert.ok(state.trip.legsDone > 0);
  assert.equal(health(saved), 0);
  assert.equal(saved.spaceRoutesV159.trip.tripId, state.trip.tripId);
  assert.equal(saved.spaceRoutesV159.trip.legsDone, state.trip.legsDone);
  const bytes = db.snapshot();
  assert.deepEqual(refused(saved.spaceRoutesV159, { kind: 'cancel-before-movement' }), saved.spaceRoutesV159);
  assert.deepEqual(db.snapshot(), bytes);
  const reload = saves.loadSaveWithStatus(db, key).save;
  assert.deepEqual(reload.spaceRoutesV159, saved.spaceRoutesV159);
  assert.equal(reload.profile.clanMarks, campaign.profile.clanMarks);
  assert.deepEqual(reload.inventory, saved.inventory);
});

test('SYS02-R1-QA-013 · Une ou deux attaches engagées interdisent le mouvement au poste de manœuvre', () => {
  const { operation, read, act } = approachDock();
  for (const index of [0, 1]) {
    act({ type: 'lock', index });
    const snapshot = operation.read();
    const html = qa.render('app/game/ShipFlightDrillV87.tsx', {
      ownerSaveCreatedAt: campaign.createdAt, shipId: ctx.ship.shipId,
      controlled: { state: read(), route: operation.facts.route, onAction: assert.fail },
    });
    assert.match(html, /Attache gauche/);
    assert.match(html, /Attache droite/);
    assert.ok(html.includes('Attaches ' + (index + 1) + ' sur 2'));
    assert.doesNotMatch(html, /Freiner d’un cran|Préparer la route de retour/);
    for (const action of [{ type: 'advance' }, { type: 'retreat' }, { type: 'return-route' }]) {
      assert.equal(operation.dispatch('flight', action).ok, false);
      assert.deepEqual(operation.read(), snapshot);
    }
  }
  for (const action of [{ type: 'ring', direction: 1 }, { type: 'ring', direction: 1 }, { type: 'berth' }]) act(action);
  assert.equal(read().phase, 'berthed');
  const berth = read();
  assert.deepEqual(berth.locks, [true, true]);
  assert.equal(operation.dispatch('flight', { type: 'advance' }).ok, false);
  assert.deepEqual(read(), berth);
});

test('SYS02-R1-QA-016 · Les géantes gazeuses restent en orbite, sans faux terrain ni option de départ', () => {
  const api = qa.load('app/game/systems/planetaryCampaignV1.ts');
  const { PLANETARY_DESTINATIONS_V1 } = qa.load('app/game/systems/planetaryDestinationsV1.ts');
  const { beginPlanetaryExpeditionV2 } = qa.load('app/game/systems/planetaryExpeditionV2.ts');
  const { PlanetaryDestinationDossierV1 } = qa.load('app/game/PlanetaryExpeditionV1.tsx');
  const byId = new Map(qa.load('app/game/galaxyRegistry.ts').GALAXY_SYSTEM_REGISTRY
    .flatMap(system => system.bodies.map(body => [body.id, body])));
  const giants = PLANETARY_DESTINATIONS_V1.filter(d => d.bodyType === 'gas-giant');
  assert.ok(giants.length >= 4);
  for (const body of [...giants, PLANETARY_DESTINATIONS_V1.find(d => d.access === 'survey-expedition')]) {
    const entry = byId.get(body.bodyId);
    assert.ok(entry);
    const approach = { position: entry.position, selectedShipId: ctx.ship.shipId, aspect: 1, displayedSystemId: body.systemId };
    const html = renderToStaticMarkup(createElement(PlanetaryDestinationDossierV1, {
      body: entry, save: campaign, approach, elapsedGameMs: 0, suspended: false, onBegin: assert.fail,
    }));
    if (body.access === 'survey-expedition') {
      assert.match(html, /data-planetary-route-v1="low"/);
      continue;
    }
    assert.equal(body.access, 'orbital-only');
    assert.ok(!body.surface && !body.missionId);
    assert.match(api.planetaryExpeditionAccessV1(campaign, body.bodyId, approach, 0).reason, /site de reconnaissance/);
    assert.equal(html, '');
    for (const routeId of ['low', 'high']) {
      const result = beginPlanetaryExpeditionV2(undefined, campaign.createdAt, {
        bodyId: body.bodyId, regionId: body.bodyId + '-region-1', routeId,
      });
      assert.equal(result.accepted, false);
      assert.equal(result.state.active, null);
    }
  }
});

// Travel to Serekh with real route orders. The orbital proximity samples
// below are fixture inputs, not a free-flight or a distress diversion.
const campaignApi = chronologyCampaignApiV8(qa);
const pilgrim = 'station-pilgrim-relay';
const relay = qa.load('app/game/systems/spaceStationOpsV3.ts');
const relayPort = qa.load('app/game/systems/spaceStationPortV6.ts').stationPortSpecV6(pilgrim);
const { stationRoomDoorsV7 } = qa.load('app/game/systems/stationInteriorTraversalV7.ts');

function visitRelay() {
  const { station, systemId } = relay.stationLocationV3(pilgrim, 0);
  const flightHull = ctx.ship.shipId, aspect = 16 / 9;
  let state = routes.createSpaceRoutesV159(campaign.createdAt);
  for (const { route } of routes.planSpaceRouteV159(state.currentSystemId, systemId).segments) {
    state = step(state, engage(route.id));
    for (let i = 0; state.trip && i < route.legs + 2; i++) {
      state = step(state, advance);
      if (routes.pendingSpaceIncidentV159(state)) state = step(state, choiceA);
    }
    assert.equal(state.trip, null);
  }
  assert.equal(state.currentSystemId, systemId);
  assert.ok(state.arrivals.length);
  const save = { ...campaign, spaceRoutesV159: state, profile: { ...campaign.profile, clanMarks: 150 } };
  const session = chronologyCampaignSessionV8(campaignApi, save);
  const request = { kind: 'station-dock', stationId: pilgrim, flightHull, position: station.position, aspect };
  const before = session.bytes();
  assert.equal(session.act(request).accepted, false);
  assert.equal(session.bytes(), before);
  for (const { order, position } of relay.stationReconStepsV3(pilgrim, 0)) {
    chronologyActV8(session, { kind: order, stationId: pilgrim, flightHull, position, systemId, aspect });
  }
  return { session, request };
}

test('SYS02-R1-QA-025 · Au relais neutre du Pèlerin, le sas et le prix de l’escale survivent au rechargement', () => {
  const { session, request } = visitRelay();
  const receipts = structuredClone(session.save.spaceRoutesV159.arrivals);
  chronologyActV8(session, request);
  const walk = (pilot, roomId) => {
    const current = pilot.save.spaceRoutesV159.stationPortV6.active.roomId;
    const room = relayPort.rooms.find(r => r.id === current);
    const { x, y } = stationRoomDoorsV7(room, relayPort.rooms).find(d => d.target === roomId);
    chronologyActV8(pilot, { kind: 'station-move', roomId, flightHull: request.flightHull, position: { x, y } });
  };
  walk(session, 'concourse');
  walk(session, 'market');
  const order = { kind: 'station-purchase', gearId: 'motion-sensor', flightHull: request.flightHull, position: { x: 360, y: 261 } };
  const price = chronologyActV8(session, order).stationPurchaseV6;
  assert.equal(price.cost, 150);
  const resumed = chronologyCampaignSessionV8(campaignApi, null, { storage: session.storage, resume: true });
  assert.equal(resumed.save.profile.clanMarks, 0);
  assert.equal(resumed.save.inventory.gearUpgrades[order.gearId], 1);
  const paid = resumed.bytes();
  assert.equal(resumed.act(order).accepted, false);
  assert.equal(resumed.bytes(), paid);
  walk(resumed, 'concourse');
  walk(resumed, 'airlock');
  chronologyActV8(resumed, { kind: 'station-undock', flightHull: request.flightHull });
  const final = saves.loadSaveWithStatus(resumed.storage, resumed.key).save;
  assert.equal(final.spaceRoutesV159.stationPortV6.active, null);
  assert.deepEqual(final.spaceRoutesV159.stationPortV6.receipts.map(row => row.cost), [150]);
  assert.deepEqual(final.spaceRoutesV159.arrivals, receipts);
  assert.equal(final.profile.clanMarks, 0);
});

// Reuse production campaign callbacks. Only the contact and berth are
// supplied by the historical fixture. Trips, date changes and saves are real.
function lastVoyageBefore1987() {
  const initial = chronologyCampaignInitialV8(qa, campaignApi);
  const session = chronologyCampaignSessionV8(campaignApi, initial);
  for (let count = 0; count < 3; count++) {
    chronologyActV8(session, chronologyNextRouteV8(session));
    chronologySailV8(session);
  }
  assert.equal(campaignApi.confirmedMainlineYearV1(session.save), 1986);
  return session;
}

test('SYS02-R1-QA-031 · Avertissement de loyauté avant validation du voyage, sans divulguer le dénouement', () => {
  const pilot = lastVoyageBefore1987(), before = pilot.bytes();
  assert.equal(pilot.act(chronologyNextRouteV8(pilot)).accepted, false);
  const { warning, trigger } = pilot.scope.pendingTemporalRouteRefV1.current;
  const hero = warning.companions.find(p => p.id === CHRONOLOGY_HERO_V8);
  assert.ok(hero.loyaltyTotal > hero.loyaltyCompleted);
  const html = qa.render('app/game/TemporalDepartureDialogV1.tsx', {
    warning, trigger, onCancel: assert.fail, onConfirm: assert.fail,
  });
  assert.match(html, /role="alertdialog"/);
  assert.ok(html.includes('data-temporal-loyalty-progress="' + hero.id + '"'));
  assert.match(html, /Les chapitres restants ne pourront plus être joués/);
  assert.doesNotMatch(html, /meurt|trouve la mort|est tué|mort du chasseur/i);
  assert.ok(html.indexOf('data-temporal-cancel') < html.indexOf('data-temporal-confirm'));
  pilot.scope.cancelTemporalDepartureV1();
  assert.equal(pilot.bytes(), before);
});

test('SYS02-R1-QA-033 · Après quatre arrivées, le mémorial ouvre une identité distincte sans ressusciter le porteur', () => {
  const historic = qa.load('app/game/systems/historicalYoungBloodsV1.ts');
  const heirs = qa.load('app/game/systems/knownYoungBloodCompanionsV1.ts');
  const hero = CHRONOLOGY_HERO_V8, heir = campaignApi.historicalFilmFateV1(hero).successorId;
  const successor = heirs.knownYoungBloodProfileV1(heir);
  assert.notEqual(successor.id, hero);
  assert.ok(successor.sourceStatus.startsWith('original-memorial'));
  const pilot = lastVoyageBefore1987();
  assert.match(heirs.knownYoungBloodGateV1(pilot.save, heir), /encore vivant/);
  assert.equal(pilot.act(chronologyNextRouteV8(pilot)).accepted, false);
  pilot.scope.confirmTemporalDepartureV1();
  assert.match(heirs.knownYoungBloodGateV1(pilot.save, heir), /encore vivant/);
  chronologySailV8(pilot);
  const after = saves.loadSaveWithStatus(pilot.storage, pilot.key).save;
  assert.equal(campaignApi.confirmedMainlineYearV1(after), 1987);
  assert.match(historic.historicalYoungBloodGateV1(after, hero), /est parti/);
  assert.doesNotMatch(heirs.knownYoungBloodGateV1(after, heir) || '', /encore vivant/);
  assert.deepEqual(after.companionResidence.members.filter(m => m.id === hero).map(m => m.relation), ['suspended']);
  assert.ok(!after.companionResidence.members.some(m => m.id === heir));
  assert.ok(!after.expeditionRoster.members.some(m => [hero, heir].includes(m.id)));
});

// No currently authored rank ceremony advances the year. This is a
// prospective integration check of the rank-or-mission confirmation gate.
test('SYS02-R1-QA-032 · Une projection de rang avec saut d’époque précise quel recrutement expirera', () => {
  const pilot = lastVoyageBefore1987();
  const source = structuredClone(pilot.save);
  const contact = source.companionResidence.contacts.find(c => c.id === CHRONOLOGY_HERO_V8);
  Object.assign(contact, { stage: 'accepted', step: 0, proof: null });
  source.companionResidence.members = [];
  delete source.expeditionRoster;
  const reviewed = chronologyCampaignSessionV8(campaignApi, source);
  const base = reviewed.bytes();
  assert.equal(pilot.act(chronologyNextRouteV8(pilot)).accepted, false);
  pilot.scope.confirmTemporalDepartureV1();
  chronologySailV8(pilot);
  const future = { ...source.profile, rankId: 'elder' };
  assert.equal(reviewed.scope.persistSocialProgress({
    profile: future, spaceRoutesV159: pilot.save.spaceRoutesV159,
  }), false);
  assert.equal(reviewed.bytes(), base);
  const { warning } = reviewed.scope.pendingTemporalProgressionRefV1.current;
  assert.deepEqual(warning.contacts.map(c => c.id), [CHRONOLOGY_HERO_V8]);
  assert.deepEqual(warning.companions, []);
  const html = qa.render('app/game/TemporalDepartureDialogV1.tsx', {
    warning, trigger: 'rank-or-mission', onCancel: assert.fail, onConfirm: assert.fail,
  });
  assert.ok(html.includes('data-temporal-expiring-id="' + CHRONOLOGY_HERO_V8 + '"'));
  assert.match(html, /appel personnel inachevé expirera/);
  reviewed.scope.cancelTemporalDepartureV1();
  assert.equal(reviewed.scope.pendingTemporalProgressionRefV1.current, null);
  assert.equal(reviewed.bytes(), base);
});

const arrival = qa.load('app/game/systems/planetArrival.ts');
function landing() {
  const { captureHuntGauntletV142 } = qa.load('app/game/systems/huntGauntletIdentityV142.ts');
  const { normalizeHuntAccessibilityV112 } = qa.load('app/game/systems/huntAccessibilityV112.ts');
  const { createdAt, inventory, loadout, appearance, settings, profile } = campaign;
  const missionId = 'jungle-vey';
  const state = arrival.createPlanetArrival({
    ownerCreatedAt: createdAt, runId: 'sys02-arrival-replay', missionId,
    encounterRun: campaign.missionProgress[missionId].attempts,
    personalShipId: ctx.ship.shipId, hunterPresetId: appearance.presetId,
  });
  const run = { version: 1, ownerCreatedAt: createdAt, runId: state.runId, startedAt: createdAt,
    difficultyId: settings.difficultyId,
    configuration: structuredClone({ inventory, loadout, appearance, elapsedSeconds: 0,
      gauntletVariantId: captureHuntGauntletV142(undefined, profile.rankId, campaign.gauntletV134?.claimedStudies ?? []),
      visualOptions: { screenShake: settings.screenShake, reducedGore: settings.reducedGore,
        highContrastVision: settings.highContrastVision,
        huntAccessibility: normalizeHuntAccessibilityV112(settings.huntAccessibility) },
    }),
  };
  return { state, run };
}

function naturalEnding(state) {
  let active = arrival.startPlanetArrival(state);
  for (let ms = 0; ms < arrival.PLANET_ARRIVAL_DURATION_MS; ms += 100) active = arrival.advancePlanetArrival(active, 100);
  assert.equal(active.status, 'handoff-pending');
  assert.equal(active.completedBy, 'natural');
  return active;
}

function arrivalTransfer(state, run, pending) {
  const pilot = chronologyCampaignSessionV8(campaignApi, {
    ...campaign, spaceRoutesV159: damagedHangar().spaceRoutesV159, planetArrival: state, planetArrivalRun: run,
  });
  const history = [];
  // Real GameClient callback and save writer, observed at the Canvas boundary.
  const scope = Object.assign(pilot.scope, arrival, qa.load('app/game/systems/planetArrivalRun.ts'), {
    screen: 'planet-arrival',
    loadActiveHuntSave: () => ({ save: null, failure: null }),
    mountArrivalHunt(completed, frozen) {
      history.push({ completed, frozen });
      return true;
    },
  });
  const finish = nativeLifeCallbackV5('finishPlanetArrival', scope);
  assert.equal(finish(pending), true, pilot.trace.toast);
  assert.equal(history.length, 1);
  const loaded = saves.loadSaveWithStatus(pilot.storage, pilot.key).save;
  assert.equal(loaded.planetArrival.status, 'complete');
  assert.deepEqual(history[0].frozen, loaded.planetArrivalRun);
  return { pilot, finish, history, loaded };
}

test('SYS02-R1-QA-038 · La deuxième lecture du même transfert ne crédite ni prime ni deuxième coût', () => {
  const { state, run } = landing();
  const pending = naturalEnding(state);
  const { pilot, finish, history, loaded } = arrivalTransfer(state, run, pending);
  assert.equal(arrival.startPlanetArrival(loaded.planetArrival).status, 'complete');
  assert.equal(arrival.requestPlanetArrivalHandoff(loaded.planetArrival).status, 'complete');
  const bytes = pilot.bytes();
  // The first real hunt save, when present, owns the session.
  pilot.scope.loadActiveHuntSave = () => ({ save: { runId: state.runId }, failure: null });
  assert.equal(finish(pending), false);
  assert.equal(history.length, 1);
  assert.equal(pilot.bytes(), bytes);
  const after = saves.loadSaveWithStatus(pilot.storage, pilot.key).save;
  assert.equal(after.profile.clanMarks, campaign.profile.clanMarks);
  assert.equal(after.profile.honor, campaign.profile.honor);
  assert.deepEqual(after.missionProgress, loaded.missionProgress);
  assert.deepEqual(after.inventory, loaded.inventory);
  assert.deepEqual(after.trophies, loaded.trophies);
});

// Run QA_SYS02_BROWSER=1 node --test tests/space-route-progress-sys02.test.mjs
// after installing the Playwright Chromium build. No browser is downloaded
// or launched by the standard Node suite. Each scene gets a fresh context.
if (process.env.QA_SYS02_BROWSER === '1') {
  const { build } = await import('esbuild');
  const { chromium } = await import('playwright-core');
  const { resolve } = await import('node:path');

  async function scene(payload, contents, exercise) {
    const output = await build({
      bundle: true, write: false, jsx: 'automatic', platform: 'browser',
      format: 'iife', outdir: 'out', external: ['/game/*', '/assets/*'],
      define: { 'process.env.NODE_ENV': '"production"' },
      stdin: { loader: 'tsx', resolveDir: resolve('app/game'), contents: `
        import { createRoot } from 'react-dom/client';
        const root = createRoot(document.querySelector('main'));
        const input = window.payload;
        ${contents}
      ` },
    });
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 1100, height: 820 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(8000);
      // Media is deliberately offline. No game response, trigger or save is mocked.
      await page.route('**/*', route => route.request().isNavigationRequest()
        ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><main></main>' })
        : route.abort());
      await page.goto('http://space.test/');
      await page.evaluate(payload => { window.payload = payload; }, payload);
      const style = output.outputFiles.find(f => f.path.endsWith('.css'));
      if (style) await page.addStyleTag({ content: style.text });
      await page.addScriptTag({ content: output.outputFiles.find(f => f.path.endsWith('.js')).text });
      await exercise(page);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }

  test('SYS02-R1-QA-003 · Le manifeste signé ne transporte pas le compagnon absent du sas', async () => {
    const flight = preflight();
    const { manifest, departureContext } = flight;
    // Consent and availability remain true throughout. Only the external
    // presence observation changes between the two browser confirmations.
    flight.facts.boardedPersonIds = ['hunter'];
    await scene({ save: campaign, manifest, context: departureContext }, `
      import Manifest from './ShipOperationsPanelV85';
      const operation = { manifest: input.manifest, context: input.context,
        onPrepared: departure => { window.prepared = departure; } };
      root.render(<Manifest save={input.save} shipId={input.manifest.shipId} operation={operation} />);
    `, async page => {
      const confirm = page.getByRole('button', { name: 'Confirmer ce manifeste', exact: true });
      async function reserve() {
        await page.evaluate(() => { window.prepared = null; });
        await confirm.click();
        const departure = await page.evaluate(() => window.prepared);
        assert.deepEqual(departure.manifest, manifest);
        flight.facts.manifest = departure.manifest;
        return flight.dispatch('reserve');
      }
      const before = flight.read();
      const rejected = await reserve();
      assert.equal(rejected.ok, false);
      assert.equal(rejected.changed, false);
      assert.deepEqual(flight.read(), before);
      assert.deepEqual(flight.debits, []);
      flight.facts.boardedPersonIds = ['hunter', 'medic'];
      assert.equal((await reserve()).ok, true);
      assert.deepEqual(flight.debits, [5]);
      assert.deepEqual(flight.read().ledger.operations[0].departure.manifest.travellers.map(t => t.id), ['hunter', 'medic']);
    });
  });

  test('SYS02-R1-QA-015 · La station ouvre un sas et se désamarre sans atterrissage terrestre', async () => {
    const { session, request } = visitRelay();
    await scene({ routes: session.save.spaceRoutesV159, shipId: request.flightHull,
      aspect: request.aspect, flightPosition: request.position, displayedSystemId: session.save.spaceRoutesV159.currentSystemId,
      elapsedGameMs: 0, marks: session.save.profile.clanMarks, confirmedYear: 1986, disabled: false,
      gearUpgrades: session.save.inventory.gearUpgrades, unlockedGearIds: session.save.inventory.unlockedGearIds,
    }, `
      import Port from './SpaceStationPortV6';
      // Queue the real control's order for the host campaign callback. Only
      // its persisted state is ever returned to the React component.
      window.renderPort = routes => root.render(<Port {...input} routes={routes}
        onAction={action => { window.stationOrder = action; return { message: '' }; }} />);
      window.renderPort(input.routes);
    `, async page => {
      async function command(button, type) {
        await button.click();
        const action = await page.evaluate(() => window.stationOrder);
        assert.equal(action.kind, type);
        chronologyActV8(session, action);
        assert.ok(!session.save.planetArrival && !session.save.planetaryExpeditionsV1?.active);
        await page.evaluate(state => window.renderPort(state), session.save.spaceRoutesV159);
      }
      await command(page.locator('[data-dock-station="' + pilgrim + '"]'), 'station-dock');
      const inside = page.locator('[data-station-port-v6="interior"]');
      assert.match(await inside.innerText(), /Sas de transbordement/i);
      assert.equal(session.save.spaceRoutesV159.stationPortV6.active.roomId, 'airlock');
      await command(inside.getByRole('button', { name: 'Désamarrer' }), 'station-undock');
      await page.locator('[data-station-port-v6="approach"]').waitFor();
      assert.equal(session.save.spaceRoutesV159.stationPortV6.active, null);
    });
  });

  test('SYS02-R1-QA-030 · Dix minutes masquées ne font pas avancer l’horloge orbitale', async () => {
    await scene({ owner: campaign.createdAt }, `
      import { flushSync } from 'react-dom';
      import { usePlanetaryClockV1 } from './usePlanetaryClockV1';
      let visible = true, serial = 0;
      const queue = new Map(), clockRef = { current: null };
      window.requestAnimationFrame = fn => { queue.set(++serial, fn); return serial; };
      window.cancelAnimationFrame = id => queue.delete(id);
      Object.defineProperty(document, 'visibilityState', { get: () => visible ? 'visible' : 'hidden' });
      Object.defineProperty(document, 'hasFocus', { value: () => true });
      function Clock() {
        const time = usePlanetaryClockV1({
          ownerCreatedAt: input.owner, clockRef, enabled: true, paused: false, onCheckpoint: () => true,
        });
        return <output>{time}</output>;
      }
      window.setVisible = flag => { visible = flag; document.dispatchEvent(new Event('visibilitychange')); };
      window.step = now => {
        const batch = [...queue.values()];
        queue.clear();
        flushSync(() => batch.forEach(fn => fn(now)));
        return clockRef.current.elapsedGameMs;
      };
      flushSync(() => root.render(<Clock />));
    `, async page => {
      const observed = await page.evaluate(() => {
        window.step(100);
        const active = window.step(1100);
        window.setVisible(false);
        const hidden = [];
        // Many short frames prevent the long-gap safeguard masking a broken visibility guard.
        for (let second = 1; second <= 600; second++) hidden.push(window.step(1100 + 1000 * second));
        window.setVisible(true);
        return [active, Math.min(...hidden), Math.max(...hidden), window.step(601200), window.step(602200)];
      });
      assert.deepEqual(observed, [1000, 1000, 1000, 1000, 2000]);
    });
  });

  test('SYS02-R1-QA-039 · Passer l’arrivée rappelle le même pilote, la même coque et le même terrain', async () => {
    const { state, run } = landing();
    await scene({ state, appearance: run.configuration.appearance, loadout: run.configuration.loadout,
      gauntletVariantId: run.configuration.gauntletVariantId }, `
      import Arrival from './PlanetArrivalCinematic';
      window.requests = [];
      root.render(<Arrival {...input} onCheckpoint={() => true}
        onHandoff={state => { window.requests.push(state); return true; }} />);
    `, async page => {
      const skip = page.getByRole('button', { name: /Passer l’arrivée/ });
      await skip.click();
      await page.waitForFunction(() => window.requests.length > 0);
      const requests = await page.evaluate(() => window.requests);
      assert.equal(requests.length, 1);
      assert.equal(requests[0].completedBy, 'skipped');
      const skipped = arrivalTransfer(state, run, requests[0]).loaded;
      const natural = arrivalTransfer(state, run, naturalEnding(state)).loaded;
      const physical = save => {
        const receipt = { ...save.planetArrival };
        delete receipt.elapsedMs;
        delete receipt.completedBy;
        return { receipt, run: save.planetArrivalRun, roster: save.expeditionRoster,
          cargo: save.inventory, passengers: save.companionResidence, hull: save.spaceRoutesV159?.hullConditionsR1C };
      };
      assert.equal(health(skipped), 45);
      assert.deepEqual(physical(skipped), physical(natural));
      assert.equal(skipped.profile.clanMarks, natural.profile.clanMarks);
    });
  });
}
