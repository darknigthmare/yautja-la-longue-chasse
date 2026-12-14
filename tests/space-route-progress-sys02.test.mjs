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
  function dispatch(type) {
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
    })({ type });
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

test('SYS02-R1-QA-024 · À propulsion nulle, la balise survit à la reprise sans arrivée automatique', () => {
  const pendingBattle = combatInTransit();
  const pilot = battle.pendingSpaceRouteIncidentPilotV1(pendingBattle, ctx.ship);
  assert.ok(pilot);
  const report = battle.spaceRouteIncidentBattleReportV1(
    { outcome: 'victory', dishonour: 0, hullLeft: 0 }, null, { observeHull: true });
  const result = battle.resolveSpaceRouteIncidentBattleV1(pendingBattle,
    { incidentId: pilot.incidentId, tripId: pilot.tripId, report }, ctx);
  assert.equal(result.accepted, true, result.message);
  const signal = step(result.state, { kind: 'send-distress' });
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
