import assert from 'node:assert/strict';
import test from 'node:test';
import {F, R, people, living, sites, clone, MONDAY, TUESDAY, WEDNESDAY, FRIDAY, SATURDAY, SUNDAY} from './isles-residents-v1.helper.mjs';

const S = R.services, E = S.emergency, STAMPS = Object.keys(people.stamps);
/** The three services the owner asked for first, then the two extra ones. */
const RESCUE = ['police', 'secours', 'pompiers'], EXTRA = ['voirie', 'medias'];
const CITY = 'calder', ARMY = 'grayhaven', REMOTE = 'frost-isle';
const town = sites.find(site => site.islandId === CITY && site.stamp === 'city');
const NOON = 12, FAR_METERS = 4000;
const context = (more = {}) => ({responder: people.islands[CITY].responder, hour: NOON, sites, ...more});
const call = (state, service, more = {}, ctx = context()) => F.islesServicesCallV1(state, R, {service, islandId: CITY, x: town.x + 200, z: town.z, minute: 0, ...more}, ctx);
const fresh = () => F.createIslesServicesV1();
const types = record => { for (const type of Object.keys(record)) assert.ok(people.types[type], 'type ' + type); };
const stamps = (list, where) => { for (const stamp of list) assert.ok(STAMPS.includes(stamp), where + ' : ' + stamp); };

test('les services des données sont complets et compatibles avec la section people', () => {
  for (const id of [...RESCUE, ...EXTRA]) assert.ok(E.kinds[id], 'service ' + id);
  for (const [id, kind] of Object.entries(E.kinds)) {
    types(kind.crew); stamps(kind.stations, id);
    assert.ok(kind.label && kind.vehicle && kind.units >= 1 && kind.phases.length >= 2, id);
    assert.ok(kind.delay.base > 0 && kind.delay.perKm >= 0, id);
    for (const phase of kind.phases) assert.ok(phase.id && phase.label && phase.minutes > 0, id);
    assert.ok(E.onHunter[kind.onHunter], id + ' : ' + kind.onHunter);
    if (kind.minTier) assert.ok(R.notoriety.tiers.some(tier => tier.id === kind.minTier), id);
  }
  for (const behavior of Object.values(E.onHunter)) {
    for (const service of behavior.calls ?? []) assert.ok(E.kinds[service], service);
    if (behavior.notoriety) assert.ok(R.notoriety.events[behavior.notoriety], behavior.notoriety);
  }
  // Chaque service d'île de la section people a sa règle d'accès.
  for (const island of Object.values(people.islands)) assert.ok(typeof E.access[island.responder] === 'object', 'accès ' + island.responder);
  for (const [responder, access] of Object.entries(E.access)) {
    if (typeof access !== 'object') continue;
    for (const [service, own] of Object.entries(access)) { assert.ok(E.kinds[service], responder + ' : ' + service); if (own?.crew) types(own.crew); }
  }
  for (const [id, list] of Object.entries(E.incidents)) if (Array.isArray(list)) for (const service of list) assert.ok(E.kinds[service], id + ' : ' + service);
  for (const [id, round] of Object.entries(S.rounds)) if (typeof round === 'object') { types({[round.type]: 1}); stamps(round.stamps, id); assert.ok(round.to > round.from, id); }
  for (const [id, shop] of Object.entries(S.shops.kinds)) { types(shop.staff); types(shop.clients); stamps(shop.stamps, id); assert.ok(shop.label, id); }
  for (const [id, venue] of Object.entries(S.nightlife.venues)) { types(venue.crowd); stamps(venue.stamps, id); assert.ok(venue.hours[1] > venue.hours[0] && venue.label, id); }
  for (const id of Object.keys(S.transit.kinds)) assert.ok(living.transports[id], 'transport ' + id);
  types(S.transit.waiting.types);
});

test('la police arrive après son délai, fait son travail sur place puis repart', () => {
  const {state, dispatch, refused} = call(fresh(), 'police');
  assert.equal(refused, null);
  assert.deepEqual([dispatch.service, dispatch.status, dispatch.phase, dispatch.departAt], ['police', 'attente', -1, 0]);
  assert.deepEqual(dispatch.crew, E.kinds.police.crew);
  assert.ok(dispatch.arriveAt > E.kinds.police.delay.base && dispatch.arriveAt < 15, 'délai plausible : ' + dispatch.arriveAt);
  const early = F.stepIslesServicesV1(state, dispatch.arriveAt - 0.1);
  assert.deepEqual(early.events.map(event => event.type), ['depart']);
  assert.equal(F.islesServicesViewV1(early.state, dispatch.arriveAt - 0.1)[0].doing, 'est en route');
  assert.ok(F.islesServicesViewV1(early.state, dispatch.arriveAt / 2)[0].etaMinutes > 0);
  const there = F.stepIslesServicesV1(early.state, dispatch.arriveAt);
  assert.deepEqual(there.events.map(event => event.type), ['arrivee', 'phase']);
  assert.deepEqual(there.events[0].crew, E.kinds.police.crew);
  assert.equal(F.islesServicesViewV1(there.state, dispatch.arriveAt)[0].doing, E.kinds.police.phases[0].label);
  // D'un seul pas jusqu'à la fin : tout arrive dans l'ordre, les témoins ont parlé.
  const work = E.kinds.police.phases.reduce((sum, phase) => sum + phase.minutes, 0);
  const whole = F.stepIslesServicesV1(state, dispatch.arriveAt + work);
  assert.deepEqual(whole.events.map(event => event.type), ['depart', 'arrivee', 'phase', 'phase', 'temoignage', 'phase', 'fin']);
  assert.deepEqual(whole.events.filter(event => event.type === 'phase').map(event => event.phase), E.kinds.police.phases.map(phase => phase.id));
  assert.equal(whole.state.dispatches[0].status, 'termine');
  assert.equal(F.stepIslesServicesV1(whole.state, dispatch.freeAt).state.dispatches.length, 0, 'l’équipe rentrée est oubliée');
  assert.equal(state.dispatches[0].status, 'attente', 'l’état d’origine n’est pas modifié');
  assert.deepEqual(clone(state), state, 'données simples, sauvegardables telles quelles');
});

test('la nuit, la tempête et la distance allongent le délai ; une île qui a peur est servie plus vite', () => {
  const eta = (more, at = {}) => call(fresh(), 'secours', at, context(more)).dispatch.arriveAt;
  const base = eta({});
  assert.ok(Math.abs(eta({night: true}) - base * E.modifiers.night) < 1e-9);
  assert.ok(Math.abs(eta({storm: true}) - base * E.modifiers.storm) < 1e-9);
  assert.ok(Math.abs(eta({delayFactor: 0.6}) - base * 0.6) < 1e-9);
  assert.ok(eta({}, {x: town.x + FAR_METERS}) > base, 'plus loin du poste, plus tard');
  const blind = eta({sites: undefined});
  assert.equal(blind, E.kinds.secours.delay.base + E.kinds.secours.delay.perKm * E.kinds.secours.delay.fallbackKm, 'sans carte, la distance par défaut');
});

test('pas de police sur les îles sans ville ; les secours y viennent de loin', () => {
  const remote = context({responder: people.islands[REMOTE].responder});
  assert.equal(people.islands[REMOTE].responder, 'aucun');
  const police = call(fresh(), 'police', {islandId: REMOTE}, remote);
  assert.equal(police.dispatch, null);
  assert.match(police.refused, /île/);
  assert.equal(police.state.dispatches.length, 0);
  const rescue = call(fresh(), 'secours', {islandId: REMOTE}, remote).dispatch, fire = call(fresh(), 'pompiers', {islandId: REMOTE}, remote).dispatch;
  assert.deepEqual([rescue.label, rescue.vehicle, rescue.arriveAt], [E.access.aucun.secours.label, 'hélicoptère', E.access.aucun.secours.delay.base]);
  assert.ok(rescue.arriveAt > call(fresh(), 'secours').dispatch.arriveAt, 'plus tard qu’en ville');
  assert.deepEqual(fire.crew, E.access.aucun.pompiers.crew);
  assert.equal(fire.label, 'volontaires de l’île');
  for (const service of EXTRA) assert.equal(call(fresh(), service, {islandId: REMOTE}, {...remote, notorietyScore: 100}).dispatch, null);
  // Sur une île tenue par l'armée, c'est la prévôté qui vient.
  const army = call(fresh(), 'police', {islandId: ARMY}, context({responder: people.islands[ARMY].responder})).dispatch;
  assert.deepEqual([army.label, army.crew], ['prévôté militaire', {militaire: 2}]);
  assert.match(call(fresh(), 'service-inconnu').refused, /existe pas/);
});

test('quand toutes les équipes sont prises, la suivante part au retour de la première', () => {
  assert.equal(E.kinds.pompiers.units, 1);
  const first = call(fresh(), 'pompiers');
  const second = call(first.state, 'pompiers', {x: town.x + FAR_METERS, minute: 1});
  assert.equal(second.dispatch.departAt, first.dispatch.freeAt);
  assert.ok(second.dispatch.arriveAt > first.dispatch.freeAt);
  // Même lieu, même service : la même équipe, pas une seconde.
  const same = call(second.state, 'pompiers', {x: town.x + 200 + E.modifiers.sameSceneMeters / 2, minute: 2});
  assert.deepEqual([same.dispatch.id, same.state], [first.dispatch.id, second.state]);
  // Une autre île a ses propres équipes.
  const elsewhere = call(second.state, 'pompiers', {islandId: 'eastbank', minute: 2});
  assert.equal(elsewhere.dispatch.departAt, 2);
  let state = fresh(), refused = null;
  for (let i = 0; i < E.kinds.pompiers.units + E.modifiers.maxQueue + 1; i++) { const result = call(state, 'pompiers', {x: town.x + i * 500}); state = result.state; refused = result.refused; }
  assert.match(refused, /équipes/);
  assert.equal(state.dispatches.length, E.kinds.pompiers.units + E.modifiers.maxQueue);
});

test('la voirie attend le matin, les médias attendent que l’île en parle', () => {
  const night = call(fresh(), 'voirie', {}, context({hour: 23})).dispatch, [opens] = E.kinds.voirie.hours;
  assert.equal(night.departAt, (24 - 23 + opens) * 60, 'départ à l’ouverture');
  assert.equal(call(fresh(), 'voirie').dispatch.departAt, 0);
  const rumour = R.notoriety.tiers.find(tier => tier.id === E.kinds.medias.minTier).from;
  assert.match(call(fresh(), 'medias', {}, context({notorietyScore: rumour - 1})).refused, /rumeur/);
  assert.equal(call(fresh(), 'medias', {}, context({notorietyScore: rumour})).dispatch.service, 'medias');
});

test('face au chasseur : la police se bat, les secours se replient, les médias filment', () => {
  const seen = service => {
    const sent = call(fresh(), service, {}, context({notorietyScore: 100})), arrived = F.stepIslesServicesV1(sent.state, sent.dispatch.arriveAt).state;
    return {...F.islesServicesHunterSeenV1(arrived, R, sent.dispatch.id, sent.dispatch.arriveAt + 1), arrived, at: sent.dispatch.arriveAt + 1};
  };
  const police = seen('police');
  assert.deepEqual([police.outcome.behavior, police.outcome.alertRaise, police.outcome.calls], ['combattre', E.onHunter.combattre.alertRaise, []]);
  assert.equal(police.state, police.arrived, 'la police reste sur place');
  for (const service of ['secours', 'pompiers', 'voirie']) {
    const fled = seen(service);
    assert.deepEqual([fled.outcome.behavior, fled.outcome.calls, fled.outcome.alertRaise], ['se-replier', ['police'], 0], service);
    assert.deepEqual([fled.state.dispatches[0].status, fled.state.dispatches[0].freeAt], ['replie', fled.at + E.modifiers.returnMinutes]);
    assert.deepEqual(F.stepIslesServicesV1(fled.state, fled.at + 1).events, [], 'une équipe repliée ne reprend pas son travail');
    assert.equal(F.islesServicesViewV1(fled.state, fled.at)[0].doing, 'a quitté les lieux');
  }
  const media = seen('medias');
  assert.deepEqual([media.outcome.behavior, media.outcome.notoriety], ['filmer', 'video']);
  assert.equal(F.islesServicesHunterSeenV1(fresh(), R, 99, 0).outcome, null);
  const waiting = call(fresh(), 'voirie', {}, context({hour: 23}));
  assert.equal(F.islesServicesHunterSeenV1(waiting.state, R, waiting.dispatch.id, 1).outcome, null, 'une équipe pas encore partie ne voit rien');
});

test('un incident appelle les bons services, dans l’ordre', () => {
  const at = {islandId: CITY, x: town.x, z: town.z, minute: 0};
  const crash = F.islesServicesIncidentV1(fresh(), R, {kind: 'accident', ...at}, context());
  assert.deepEqual(crash.dispatches.map(item => item.service), E.incidents.accident);
  assert.deepEqual(crash.refused, []);
  assert.equal(crash.state.dispatches.length, 3);
  const body = F.islesServicesIncidentV1(fresh(), R, {kind: 'corps', ...at, islandId: REMOTE}, context({responder: 'aucun'}));
  assert.deepEqual(body.dispatches.map(item => item.service), ['secours']);
  assert.deepEqual(body.refused.map(item => item.service), ['police']);
  const ghost = F.islesServicesIncidentV1(fresh(), R, {kind: 'apparition', ...at}, context({notorietyScore: 0}));
  assert.deepEqual([ghost.dispatches.map(item => item.service), ghost.refused.map(item => item.service)], [['police'], ['medias']]);
  assert.deepEqual(F.islesServicesIncidentV1(fresh(), R, {kind: 'inconnu', ...at}, context()).dispatches, []);
});

test('le courrier, les livraisons et la collecte passent à leurs heures', () => {
  const ids = (stamp, hour, day, ctx) => F.islesServiceRoundsV1(R, stamp, {hour, day}, ctx).map(round => round.id);
  assert.ok(ids('village', 9, TUESDAY).includes('courrier'));
  assert.ok(!ids('village', 9, SUNDAY).includes('courrier'), 'pas de courrier le dimanche');
  assert.ok(!ids('village', 15, TUESDAY).includes('courrier'));
  assert.ok(ids('city', 5.5, MONDAY).includes('collecte') && !ids('city', 5.5, TUESDAY).includes('collecte'));
  assert.ok(ids('city', 14, TUESDAY).includes('livraison'));
  // La balayeuse partie mardi soir tourne encore après minuit.
  assert.ok(ids('city', 23, TUESDAY).includes('balayage') && ids('city', 1, WEDNESDAY).includes('balayage'));
  assert.ok(!ids('city', 1, TUESDAY).includes('balayage'));
  assert.deepEqual(ids('city', 14, TUESDAY, {alertLevel: S.rounds.suspendAtAlert}), [], 'les tournées s’arrêtent pendant l’alerte');
  assert.deepEqual(ids('volcan', 9, TUESDAY), []);
  const mail = F.islesServiceRoundsV1(R, 'village', {hour: 10, day: TUESDAY}).find(round => round.id === 'courrier'), rule = S.rounds.courrier;
  assert.deepEqual([mail.type, mail.stop], [rule.type, Math.floor((10 - rule.from) * rule.stopsPerHour)]);
  assert.ok(mail.progress > 0 && mail.progress < 1);
  assert.equal(F.islesServiceRoundsV1(R, 'village', {hour: 10, day: 0, weekday: SUNDAY}).length, 0, 'le jour de la semaine peut venir de l’horloge');
});

test('les commerces ouvrent et ferment à l’heure, et baissent le rideau pendant l’alerte', () => {
  const shop = (stamp, id, hour, day, ctx) => F.islesShopsV1(R, stamp, {hour, day}, ctx).find(item => item.id === id);
  const bakery = shop('town', 'boulangerie', 7.5, TUESDAY);
  assert.deepEqual([bakery.open, bakery.closedBy, bakery.peak, bakery.staff], [true, null, true, S.shops.kinds.boulangerie.staff]);
  assert.equal(bakery.clients.citadin, Math.round(S.shops.kinds.boulangerie.clients.citadin * S.shops.peakFactor));
  assert.deepEqual([shop('town', 'boulangerie', 3, TUESDAY).open, shop('town', 'boulangerie', 3, TUESDAY).closedBy], [false, 'horaire']);
  assert.deepEqual(shop('town', 'boulangerie', 3, TUESDAY).clients, {});
  assert.equal(shop('town', 'boulangerie', 15, SATURDAY).open, false, 'fermée le samedi après-midi');
  // Après minuit, c'est encore la soirée de la veille.
  assert.equal(shop('city', 'bar', 0.5, WEDNESDAY).open, true);
  assert.equal(shop('city', 'bar', 3, WEDNESDAY).open, false);
  assert.equal(shop('city', 'club', 23, TUESDAY).open, false);
  assert.equal(shop('city', 'club', 23, SATURDAY).open, true);
  assert.equal(shop('city', 'club', 3, MONDAY).open, true, 'la nuit du dimanche se finit le lundi matin');
  assert.equal(shop('city', 'restaurant', 16, TUESDAY).open, false, 'fermé entre les deux services');
  assert.equal(shop('motel', 'station-service', 4, SUNDAY).open, true);
  const shut = shop('town', 'boulangerie', 7.5, TUESDAY, {alertLevel: S.shops.closeAtAlert});
  assert.deepEqual([shut.open, shut.closedBy, shut.staff], [false, 'alerte', {}]);
  assert.deepEqual(F.islesShopsV1(R, 'volcan', {hour: 10, day: TUESDAY}), []);
  assert.ok(F.islesShopsV1(R, 'city', {hour: 10, day: TUESDAY}).length >= 8, 'une ville a tous ses commerces');
});

test('les transports tiennent l’horaire : pointe, soirée, dernier départ, service de nuit, retards', () => {
  const metro = (hour, ctx) => F.islesTransitServiceV1(R, 'metro', 6, {hour, day: TUESDAY}, ctx), M = S.transit.kinds.metro, P = S.transit.punctuality;
  assert.deepEqual([metro(8).running, metro(8).headwayMinutes, metro(8).peak, metro(8).onTime], [true, 6 * M.peakFactor, true, true]);
  assert.equal(metro(11).headwayMinutes, 6);
  assert.equal(metro(22).headwayMinutes, 6 * M.eveningFactor);
  assert.deepEqual([metro(0.2).running, metro(0.2).headwayMinutes], [true, 6 * M.eveningFactor], 'le dernier métro passe après minuit');
  assert.deepEqual([metro(3).running, metro(3).waiting], [false, {}]);
  const bus = F.islesTransitServiceV1(R, 'bus', 10, {hour: 3, day: TUESDAY});
  assert.deepEqual([bus.running, bus.headwayMinutes], [true, S.transit.kinds.bus.night.everyMinutes], 'le bus de nuit');
  const late = metro(11, {alertLevel: 2, storm: true});
  assert.deepEqual([late.delaySeconds, late.onTime, late.running], [2 * P.delayPerAlertLevel + P.stormDelay, false, true]);
  assert.equal(metro(11, {alertLevel: P.suspendAtAlert}).running, false, 'réseau suspendu');
  const heads = record => Object.values(record).reduce((sum, n) => sum + n, 0);
  assert.ok(heads(metro(8).waiting) > 0 && heads(metro(8).waiting) <= S.transit.waiting.most);
  assert.ok(heads(metro(22).waiting) >= heads(metro(11).waiting), 'plus on attend, plus le quai se remplit');
  for (const type of Object.keys(metro(8).waiting)) assert.ok(people.types[type]);
  const other = F.islesTransitServiceV1(R, 'motoneige', 30, {hour: 3, day: TUESDAY});
  assert.deepEqual([other.running, other.headwayMinutes], [true, 30], 'un transport sans horaire garde sa cadence');
  for (const line of living.lines) assert.ok(F.islesTransitServiceV1(R, line.kind, line.everyMinutes, {hour: 8, day: TUESDAY}).running, line.id + ' roule à 8 h');
});

test('la nuit vit : terrasses, sorties de boîte, pêche de nuit, fournil, rondes', () => {
  const venues = (stamp, hour, day, ctx) => F.islesNightlifeV1(R, stamp, {hour, day}, ctx), ids = (...args) => venues(...args).map(venue => venue.id);
  assert.deepEqual(venues('city', 12, FRIDAY), [], 'rien de nocturne en plein jour');
  const friday = ids('city', 23, FRIDAY);
  for (const id of ['terrasses', 'sortie-de-boite', 'cinema', 'maraude', 'veille-des-secours', 'collecte-de-nuit']) assert.ok(friday.includes(id), id + ' : ' + friday);
  assert.ok(!ids('city', 23, TUESDAY).includes('sortie-de-boite'), 'la boîte n’ouvre que le week-end');
  assert.ok(ids('city', 2, SATURDAY).includes('sortie-de-boite') && ids('city', 2, SATURDAY).includes('noctambules'), 'la nuit du vendredi se finit le samedi matin');
  assert.ok(ids('city', 4, WEDNESDAY).includes('fournil'));
  assert.ok(ids('harbor', 23, TUESDAY).includes('peche-de-nuit'));
  assert.ok(ids('beach', 22, SATURDAY).includes('feu-de-plage') && !ids('beach', 22, TUESDAY).includes('feu-de-plage'));
  assert.ok(ids('port', 2, WEDNESDAY).includes('quart-de-nuit'));
  const heads = list => list.reduce((sum, venue) => sum + Object.values(venue.counts).reduce((a, b) => a + b, 0), 0);
  const calm = venues('city', 23, FRIDAY), week = venues('city', 23, TUESDAY);
  assert.ok(heads(calm) > heads(week), 'plus de monde le week-end');
  for (const venue of calm) { assert.ok(venue.label && venue.tenue); for (const type of Object.keys(venue.counts)) assert.ok(people.types[type], type); }
  // La peur, la pluie et le couvre-feu vident la nuit ; ceux qui sont de garde restent.
  assert.ok(heads(venues('city', 23, FRIDAY, {nightOutFactor: 0.4})) < heads(calm));
  assert.ok(heads(venues('city', 23, FRIDAY, {rain: true})) < heads(calm));
  for (const ctx of [{curfew: true}, {alertLevel: S.shops.closeAtAlert}]) {
    const left = venues('city', 23, FRIDAY, ctx);
    assert.ok(left.length > 0 && left.every(venue => venue.onDuty), JSON.stringify(ctx));
  }
  const total = F.islesNightCountsV1(R, 'city', {hour: 23, day: FRIDAY});
  assert.equal(Object.values(total).reduce((a, b) => a + b, 0), heads(calm));
  assert.ok(total.citadin > 5);
});

test('la vie nocturne couvre toute la nuit et tous les lieux de vie', () => {
  // Du crépuscule à l'aube, une ville n'est jamais vide.
  for (const day of [TUESDAY, SATURDAY]) for (let hour = S.nightlife.from; hour < S.nightlife.to; hour += 0.5) {
    assert.ok(F.islesNightlifeV1(R, 'city', {hour: hour % 24, day: day + Math.floor(hour / 24)}).length > 0, 'ville à ' + (hour % 24) + ' h');
  }
  for (const stamp of ['city', 'town', 'village', 'suburb', 'pier', 'beach', 'harbor', 'port', 'industrial', 'mall', 'motel', 'marina', 'fair', 'stilt-village', 'park']) {
    const alive = [22, 23.5, 1, 3, 5].some(hour => [FRIDAY, SATURDAY].some(day => F.islesNightlifeV1(R, stamp, {hour, day}).length > 0));
    assert.ok(alive, stamp + ' vit la nuit');
  }
});
