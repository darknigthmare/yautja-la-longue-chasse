import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const source = homeworldSceneSsrV78();
const api = source.load('app/game/systems/reserveHuntV1.ts');
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const catalogue = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const saves = source.load('app/game/save.ts');
const insertion = source.load('app/game/systems/planetInsertion.ts');
const hounds = source.load('app/game/systems/huntingHoundsV147.ts');
const mounts = source.load('app/game/systems/mobility/mountsV153.ts');
const OWNER = '2026-12-08T14:00:00.000Z';
const context = { shipId: 'classic-predator-spaceship', personalShipAvailable: true };
let serial = 0;
function campaign() {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  return save;
}
function command(save, payload) {
  return { ...payload, ownerCreatedAt: OWNER, expectedRevision: save.reserveHuntV1?.revision ?? 0, commandId: `reserve-test:${++serial}` };
}
function act(save, payload, expected = true) {
  const cmd = command(save, payload), before = JSON.stringify(save);
  const result = api.runReserveHuntCommand(save, cmd, context);
  assert.equal(result.ok, expected, result.message);
  assert.equal(JSON.stringify(save), before, 'le réducteur reste pur');
  if (!result.ok) return save;
  const next = { ...save, ...result.update };
  assert(api.normalizeReserveHuntV1(next.reserveHuntV1, OWNER), `état valide après ${payload.type}`);
  assert(api.reserveHuntSuccessor(save, next), `transaction rejouée ${payload.type}`);
  return next;
}
function buy(save = campaign(), definitionId = 'sere-voss') {
  const offer = api.getReserveHuntView(save, context).offers.find(offer => offer.definitionId === definitionId);
  return act(save, { type: 'buy', offerId: offer.id });
}
function prepare(save, changes = {}) {
  const state = api.getReserveHuntView(save, context).state;
  return act(save, { type: 'configure', draft: { ...state.draft, preyIds: state.captives.filter(captive => captive.status === 'stasis').map(captive => captive.id),
    headStartSeconds: 0, ...changes } });
}
function advance(save, decide, stop, limit = 10000) {
  let state = save, count = 0;
  while (!stop(state.reserveHuntV1.active) && count < limit) {
    let predicted = state.reserveHuntV1.active;
    const frames = [];
    for (let n = 0; n < 120 && count < limit && !stop(predicted); n += 1) {
      const input = decide(predicted);
      predicted = sim.stepReserveHuntField(predicted, input);
      assert(sim.reserveHuntFieldValidV1(predicted), `snapshot valide à ${predicted.tick}`);
      frames.push(input); count += 1;
    }
    state = act(state, { type: 'field-advance', frames });
    assert.deepEqual(state.reserveHuntV1.active, predicted, 'le lot rejoue les mêmes entrées sans faux résultat');
  }
  assert(stop(state.reserveHuntV1.active), `objectif atteint avant ${limit} ticks`);
  return state;
}
const terminal = field => ['returned', 'incapacitated'].includes(field.phase);
function returnToShip(save) {
  return advance(save, field => ({ move: field.player.x > 130 ? -1 : field.player.x < 110 ? 1 : 0, extract: true }), terminal);
}
function capture(save) {
  return advance(save, field => {
    if (field.phase === 'insertion') return {};
    const target = field.prey.find(prey => !['captured', 'dead', 'escaped'].includes(prey.status));
    if (!target) return {};
    const gap = target.x - field.player.x;
    return { move: gap > 55 ? 1 : gap < -55 ? -1 : 0, attack: 'stun', capture: true };
  }, field => field.prey.every(prey => prey.status === 'captured') || terminal(field), 8000);
}

test('registre initial vide et accès Élite + propriété explicite, sans prime automatique', () => {
  const save = campaign(), view = api.getReserveHuntView(save, context);
  assert.equal(view.accessReason, null);
  assert.equal(view.captives.length, 0);
  assert.equal(view.offers.length, 10);
  assert.equal(view.allies.filter(ally => ally.available).length, 0);
  assert.equal(view.quote.stasisUsed, 0);
  assert.match(api.getReserveHuntView(save).accessReason, /vaisseau/);
  const young = saves.defaultSave(OWNER);
  assert.match(api.getReserveHuntView(young, context).accessReason, /Élite/);
  assert.equal(api.runReserveHuntCommand(young, command(young, { type: 'buy', offerId: view.offers[0].id }), context).ok, false);
  assert.match(api.getReserveHuntView({ ...save, clanShipDocking: { status: 'berthed' } }, context).accessReason, /désamarrage/);
});

test('la flotte vérifiée respecte la coque choisie après acquisition, sans remplacer le reçu moderne', () => {
  const nursery = source.load('app/game/systems/nurseryCampaign.ts');
  const fleetContext = { shipId: 'game-preserve-ship', personalShipAvailable: true };
  const modern = { ...campaign(), prologue: nursery.createNurseryCampaign() };
  assert.deepEqual(api.getReserveHuntView(modern, fleetContext).context, { shipId: null, personalShipAvailable: false },
    'une coque dans le contexte ne remplace pas la mission de propriété');
  const acquired = playShipAcquisitionV161(source, campaign());
  const withReceipt = { ...acquired, prologue: modern.prologue };
  assert.deepEqual(api.getReserveHuntView(withReceipt, fleetContext).context, fleetContext,
    'le contexte validé peut désigner une autre coque possédée de la flotte');
  assert.deepEqual(api.getReserveHuntView(withReceipt).context, context, 'sans contexte fourni, le reçu reste la seule coque connue');
  assert.deepEqual(api.getReserveHuntView(withReceipt, { ...fleetContext, personalShipAvailable: false }).context,
    { ...fleetContext, personalShipAvailable: false }, 'la propriété ne rend pas disponible une coque occupée');
  assert.match(api.getReserveHuntView(withReceipt, fleetContext).accessReason, /Élite/,
    'la propriété ne court-circuite pas la progression de la chronique');
  const foreign = { ...withReceipt, createdAt: '2026-12-09T14:00:00.000Z' };
  assert.equal(api.getReserveHuntView(foreign, fleetContext).context.personalShipAvailable, false,
    'un reçu appartenant à une autre campagne ne prouve aucune propriété');
});

test('achat unique, débit et reçu atomiques ; rejeu idempotent et falsification refusée', () => {
  const save = campaign(), offer = api.getReserveHuntView(save, context).offers[0];
  const cmd = command(save, { type: 'buy', offerId: offer.id });
  const result = api.runReserveHuntCommand(save, cmd, context);
  assert(result.ok, result.message);
  const next = { ...save, ...result.update };
  assert.equal(next.profile.clanMarks, save.profile.clanMarks - offer.price);
  assert.equal(next.reserveHuntV1.captives[0].status, 'stasis');
  assert(api.reserveHuntSuccessor(save, next));
  assert.equal(api.reserveHuntSuccessor(save, { ...next, profile: save.profile }), false, 'pas de caisson gratuit');
  const repeat = api.runReserveHuntCommand(next, cmd, context);
  assert(repeat.ok); assert.deepEqual(repeat.update, {});
  assert.equal(api.runReserveHuntCommand(next, { ...cmd, offerId: 'shipment:1:marek-toll' }, context).ok, false);
  act(next, { type: 'buy', offerId: offer.id }, false);
  const poor = { ...save, profile: { ...save.profile, clanMarks: 0 } };
  assert.equal(api.runReserveHuntCommand(poor, cmd, context).ok, false);
});

test('manifestes périmés et personnes inexistantes refusés au lancement', () => {
  const save = buy(), state = save.reserveHuntV1;
  act(save, { type: 'configure', draft: { ...state.draft, preyIds: ['invented'] } }, false);
  const planned = prepare(save, { allyIds: ['karhek'], houndId: 'absent' });
  assert(api.getReserveHuntView(planned, context).launchIssues.some(issue => /Ka’rhek/.test(issue)));
  assert(api.getReserveHuntView(planned, context).launchIssues.some(issue => /non recruté/.test(issue)));
  act(planned, { type: 'launch' }, false);
  assert.equal(api.runReserveHuntCommand(planned, { ...command(planned, { type: 'archive' }), expectedRevision: 0 }, context).ok, false);
});

test('doctrine de clan, armement des proies et contrat Yautja sont distincts', () => {
  let save = prepare(buy(), { preyArmament: 'disarmed' });
  assert(api.getReserveHuntView(save, context).launchIssues.some(issue => /capable de se défendre/.test(issue)));
  save = prepare(save, { preyArmament: 'disarmed', doctrine: 'rogue' });
  assert.equal(api.getReserveHuntView(save, context).launchIssues.length, 0);
  let rival = prepare(buy(campaign(), 'khar-vek'));
  act(rival, { type: 'launch' }, false);
  rival = prepare(rival, { doctrine: 'war' });
  rival = act(rival, { type: 'launch' });
  assert.equal(rival.reserveHuntV1.active.prey[0].transport, 'pod');
  assert.equal(rival.reserveHuntV1.active.prey[0].definitionId, 'khar-vek');
});

test('capture non létale, retour, admission en stase et nouvelle chasse de la même identité', () => {
  let save = act(prepare(buy()), { type: 'launch' });
  const identity = save.reserveHuntV1.captives[0].id;
  const launch = save.reserveHuntV1.lastCommand;
  const balance = save.profile.clanMarks;
  assert.equal(save.reserveHuntV1.captives[0].status, 'deployed');
  assert(api.runReserveHuntCommand(save, launch, context).ok);
  save = capture(save);
  assert.equal(save.reserveHuntV1.active.prey[0].status, 'captured');
  assert(save.reserveHuntV1.active.prey[0].hp > 0);
  assert.equal(save.reserveHuntV1.captives[0].status, 'deployed', 'aucun transfert avant retour');
  save = returnToShip(save);
  assert.equal(save.reserveHuntV1.active.phase, 'returned');
  assert.equal(save.reserveHuntV1.history.length, 1);
  assert.deepEqual(save.reserveHuntV1.history[0].capturedIds, [identity]);
  assert.equal(save.reserveHuntV1.captives[0].status, 'stasis');
  assert.equal(save.reserveHuntV1.captives[0].recaptures, 1);
  assert.equal(save.profile.clanMarks, balance);
  const restored = saves.parseSaveImport(JSON.stringify(save));
  assert(restored.save, restored.failure);
  assert.deepEqual(restored.save.reserveHuntV1, save.reserveHuntV1);
  save = act(save, { type: 'archive' });
  save = act(save, { type: 'launch' });
  assert.equal(save.reserveHuntV1.active.prey[0].id, identity);
  assert.equal(save.reserveHuntV1.captives[0].recaptures, 1);
});

test('expédition de capture locale : aucun achat et création du seul vivant ramené', () => {
  let save = prepare(campaign(), { source: 'wild', preyIds: [] });
  assert.equal(api.getReserveHuntView(save, context).quote.preyCount, 1);
  save = act(save, { type: 'launch' });
  const native = save.reserveHuntV1.active.prey[0];
  assert.equal(native.source, 'wild'); assert.equal(native.status, 'active'); assert.equal(native.y, 438);
  assert.equal(save.reserveHuntV1.captives.length, 0);
  save = capture(save);
  assert.equal(save.reserveHuntV1.active.prey[0].status, 'captured');
  save = returnToShip(save);
  assert.equal(save.reserveHuntV1.captives.length, 1);
  assert.equal(save.reserveHuntV1.captives[0].provenance.kind, 'capture');
  assert.equal(save.reserveHuntV1.captives[0].id, native.id);
  assert.equal(save.reserveHuntV1.purchasedOfferIds.length, 0);
});

test('abattre reste irréversible, nouveau convoi finit avec une identité nouvelle', () => {
  let save = act(prepare(buy()), { type: 'launch' });
  const firstId = save.reserveHuntV1.captives[0].id;
  save = advance(save, field => ({ move: field.phase === 'hunt' && field.player.x < field.prey[0].x - 300 ? 1 : 0, attack: 'lethal' }),
    field => field.prey[0].status === 'dead', 5000);
  save = returnToShip(save);
  assert.equal(save.reserveHuntV1.captives[0].status, 'dead');
  save = act(save, { type: 'archive' });
  assert.equal(save.reserveHuntV1.draft.preyIds.length, 0);
  save = act(save, { type: 'restock' });
  assert.equal(save.reserveHuntV1.marketShipment, 2);
  save = buy(save);
  assert.equal(save.reserveHuntV1.captives.find(captive => captive.id === firstId).status, 'dead');
  assert.equal(save.reserveHuntV1.captives.at(-1).id, 'stasis:2:sere-voss');
  act(save, { type: 'restock' }, false);
});

test('avance maximale conserve une fenêtre réelle pour intercepter la proie', () => {
  let save = act(prepare(buy(), { headStartSeconds: 60, dropZoneId: 'far' }), { type: 'launch' });
  save = advance(save, () => ({}), field => field.phase === 'hunt', 2500);
  assert.equal(save.reserveHuntV1.active.tick, 1920);
  assert.equal(save.reserveHuntV1.active.prey[0].status, 'active');
  save = capture(save);
  assert.equal(save.reserveHuntV1.active.prey[0].status, 'captured');
});

test('absence de poursuite laisse une fuite réelle et ne restitue pas un mort ou évadé', () => {
  let save = act(prepare(buy()), { type: 'launch' });
  save = advance(save, () => ({}), field => field.prey[0].status === 'escaped', 6000);
  save = returnToShip(save);
  assert.equal(save.reserveHuntV1.captives[0].status, 'escaped');
  assert.equal(save.reserveHuntV1.history[0].escapedIds.length, 1);
});

test('paquetage sans équipement : pas de tir à distance ni camouflage prêtés', () => {
  let save = act(prepare(buy(), { equipment: 'unarmed' }), { type: 'launch' });
  save = advance(save, () => ({ attack: 'lethal', cloak: true }), field => field.tick >= 200);
  const field = save.reserveHuntV1.active;
  assert.equal(field.player.cloak, false);
  assert.equal(field.prey[0].hp, catalogue.reservePreyV1(field.prey[0].definitionId).maxHealth);
});

test('partenaire recruté et chien vivant uniquement ; déplacement continu et réservation', () => {
  let save = buy();
  save.expeditionRoster = insertion.assignExpeditionMember(insertion.recruitExpeditionMember(null, OWNER, 'karhek'), OWNER, context.shipId, 'karhek');
  save.houndsV147 = hounds.recruitHoundV147(hounds.emptyHuntingHoundsV147(), { id: 'hound-test', name: 'Roc' }).state;
  save = act(prepare(save, { allyIds: ['karhek'], houndId: 'hound-test' }), { type: 'launch' });
  save = advance(save, () => ({}), field => field.tick >= 200);
  const before = save.reserveHuntV1.active, after = sim.stepReserveHuntField(before, { move: 1 });
  for (const actor of after.supports) {
    const old = before.supports.find(entry => entry.id === actor.id);
    assert(Math.abs(actor.x - old.x) <= 7, 'pas de téléportation du compagnon');
  }
  const illegal = structuredClone(save); illegal.expeditionRoster.members[0].availability = 'missing';
  assert.equal(api.reserveHuntSuccessor(save, illegal), false);
  const dead = buy();
  dead.houndsV147 = hounds.killHoundV147(hounds.recruitHoundV147(hounds.emptyHuntingHoundsV147(), { id: 'dead-test', name: 'Perdu' }).state, 'dead-test', OWNER).state;
  const selected = prepare(dead, { houndId: 'dead-test' });
  act(selected, { type: 'launch' }, false);
});

test('monture recrutée : lien requis, position selle réelle et fatigue au retour', () => {
  let save = campaign();
  function mountAction(payload) {
    const result = mounts.actMountsV153(save, { ...payload, ownerCreatedAt: OWNER, expectedRevision: save.mountsV153?.revision ?? 0 });
    assert(result.accepted, result.message);
    save = { ...save, mountsV153: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
  }
  mountAction({ type: 'begin-trial', mountId: 'kha_rha' });
  for (const [exerciseId, optionId] of Object.entries({ 'approach-without-fire': 'no-fire', 'shared-scent': 'scent-first', 'short-circuit': 'stop-return' }))
    mountAction({ type: 'trust-exercise', trialId: 'trial-kha-rha', exerciseId, optionId, eventId: `event-reserve-${++serial}` });
  mountAction({ type: 'recruit', mountId: 'kha_rha', trialId: 'trial-kha-rha' });
  save = prepare(buy(save), { mountId: 'kha_rha' });
  act(save, { type: 'launch' }, false);
  // Test fixture raises only bond after real recruitment; not a gameplay reward.
  save.mountsV153.mounts[0].bond = 50;
  save = act(save, { type: 'launch' });
  save = advance(save, () => ({}), field => field.tick >= 200);
  save = act(save, { type: 'field-advance', frames: [{ mount: true }, { move: 1 }] });
  const field = save.reserveHuntV1.active, mount = field.supports.find(actor => actor.kind === 'mount');
  assert(field.player.mounted); assert.equal(mount.x, field.player.x);
  save = returnToShip(save);
  assert(save.mountsV153.mounts[0].fatigue > 0);
  assert.equal(save.mountsV153.mounts[0].bond, 50, 'aucun lien cadeau');
});

test('le véritable débrief distingue le portrait du chien et de la monture homonymes stoneback', () => {
  let base = campaign();
  const nativeHound = source.load('app/game/companionPilotArt.ts').COMPANION_PILOT_ART.breche.src;
  const nativeMount = source.load('app/game/systems/mobility/sourceArt.ts').mobilitySourceArt('stoneback').src;
  const expedition = source.load('app/game/systems/mobility/mountExpeditionsV153.ts').mountExpeditionV153('stoneback');
  function mountAction(payload) {
    const result = mounts.actMountsV153(base, { ...payload, ownerCreatedAt: OWNER, expectedRevision: base.mountsV153?.revision ?? 0 });
    assert(result.accepted, result.message);
    base = { ...base, mountsV153: result.state, profile: { ...base.profile, clanMarks: result.clanMarks } };
  }
  mountAction({ type: 'begin-trial', mountId: 'stoneback' });
  const trialId = base.mountsV153.trial.id;
  for (const stage of expedition.stages) {
    while (base.mountsV153.trial.fieldAt < stage.position) mountAction({ type: 'step-trial', trialId, direction: 1 });
    mountAction({ type: 'trust-exercise', trialId, exerciseId: stage.id,
      optionId: stage.options.find(option => option.ok).id, eventId: `event-portrait-${++serial}` });
  }
  mountAction({ type: 'recruit', mountId: 'stoneback', trialId });
  // Declared departure prerequisite, as in the riding test above; no bond reward is claimed.
  base.mountsV153.mounts[0].bond = 50;
  const recruited = hounds.recruitHoundV147(hounds.emptyHuntingHoundsV147(), { id: 'stoneback', name: 'Brèche homonyme', catalogueId: 'breche' });
  assert(recruited.ok); base.houndsV147 = recruited.state;
  const rows = api.getReserveHuntView(base, context);
  assert.equal(rows.hounds.find(row => row.id === 'stoneback').art.src, nativeHound);
  assert.equal(rows.mounts.find(row => row.id === 'stoneback').art.src, nativeMount);
  assert.notEqual(nativeHound, nativeMount);

  for (const kind of ['mount', 'hound']) {
    const selection = kind === 'mount' ? { mountId: 'stoneback' } : { houndId: 'stoneback' };
    let save = act(prepare(buy(structuredClone(base)), selection), { type: 'launch' });
    save = returnToShip(save);
    assert.equal(save.reserveHuntV1.active.phase, 'returned');
    assert.deepEqual(save.reserveHuntV1.active.supports.map(actor => [actor.kind, actor.id]), [[kind, 'stoneback']]);
    assert.equal(api.getReserveHuntView(save, context).phase, 'debrief');
    const before = JSON.stringify(save), never = () => assert.fail('Le rendu du bilan ne doit exécuter aucune commande.');
    const html = source.render('app/game/ReserveHuntCommandV1.tsx', { save, context, onCommand: never, onClose: never });
    assert.match(html, /data-reserve-hunt-debrief=/);
    const support = html.split('data-reserve-debrief-support-id="stoneback"')[1]?.split('</li>')[0] ?? '';
    const expected = kind === 'mount' ? nativeMount : nativeHound, other = kind === 'mount' ? nativeHound : nativeMount;
    assert(support.includes(`src="${expected}"`), `Le ${kind} revenu doit garder son portrait natif.`);
    assert(!support.includes(`src="${other}"`), 'Une identité d’une autre catégorie ne fournit jamais le portrait.');
    assert.equal(JSON.stringify(save), before, 'Afficher les portraits ne change ni registre, ni accès, ni coût.');
  }
});

test('imports malformés et versions futures refusés sans casser la lecture', () => {
  const save = buy(), state = save.reserveHuntV1;
  for (const bad of [null, [], 42, 'captif']) {
    const corrupt = structuredClone(state); corrupt.captives[0] = bad;
    assert.equal(api.normalizeReserveHuntV1(corrupt, OWNER), null);
  }
  const launched = act(prepare(save), { type: 'launch' });
  for (const fieldKey of ['prey', 'supports']) {
    for (const bad of [null, [], 42, 'acteur']) {
      const corrupt = structuredClone(launched.reserveHuntV1); corrupt.active[fieldKey] = [bad];
      assert.equal(api.normalizeReserveHuntV1(corrupt, OWNER), null);
    }
  }
  const future = { ...save, reserveHuntV1: { ...state, version: 2 } };
  assert.equal(saves.parseSaveImport(JSON.stringify(future)).failure, 'future-version');
  assert.equal(api.normalizeReserveHuntV1(state, '2026-12-09T14:00:00.000Z'), null);
});

test('le writer rejoue les entrées et rejette un faux résultat ou un lot surdimensionné', () => {
  const save = act(prepare(buy()), { type: 'launch' });
  const cmd = command(save, { type: 'field-advance', frames: [{}] });
  const result = api.runReserveHuntCommand(save, cmd, context); assert(result.ok);
  const good = { ...save, ...result.update }; assert(api.reserveHuntSuccessor(save, good));
  const forged = structuredClone(good); forged.reserveHuntV1.active.player.x += 50;
  assert.equal(api.reserveHuntSuccessor(save, forged), false);
  assert.equal(api.runReserveHuntCommand(save, command(save, { type: 'field-advance', frames: Array.from({ length: 121 }, () => ({})) }), context).ok, false);
  assert.equal(api.runReserveHuntCommand(save, command(save, { type: 'field-advance', frames: [{ move: 9 }] }), context).ok, false);
});

test('un captif ancien reste référencé au bilan après trente-deux pertes plus récentes', () => {
  let save = buy(), oldIdentity = save.reserveHuntV1.captives[0].id;
  for (let cycle = 0; cycle < 9; cycle += 1) {
    const offers = api.getReserveHuntView(save, context).offers.filter(offer => offer.available && offer.species === 'human').slice(0, 4);
    assert.equal(offers.length, cycle === 0 ? 3 : 4);
    for (const offer of offers) save = act(save, { type: 'buy', offerId: offer.id });
    const ids = save.reserveHuntV1.captives.filter(captive => captive.status === 'stasis' && captive.id !== oldIdentity).map(captive => captive.id);
    save = act(prepare(save, { preyIds: ids }), { type: 'launch' });
    save = advance(save, () => ({}), field => field.tick >= 240);
    save = returnToShip(save);
    save = act(save, { type: 'archive' });
    if (cycle < 8) save = act(save, { type: 'restock' });
  }
  assert.equal(save.reserveHuntV1.captives.filter(captive => captive.status === 'escaped').length, 32);
  save = act(prepare(save, { preyIds: [oldIdentity] }), { type: 'launch' });
  save = advance(save, field => ({ move: field.phase === 'hunt' && field.player.x < field.prey[0].x - 300 ? 1 : 0, attack: 'lethal' }),
    field => field.prey[0].status === 'dead', 5000);
  save = returnToShip(save);
  assert.equal(save.reserveHuntV1.captives.find(captive => captive.id === oldIdentity)?.status, 'dead', 'identité conservée tant que le bilan la référence');
  assert(api.normalizeReserveHuntV1(save.reserveHuntV1, OWNER));
  save = act(save, { type: 'archive' });
  assert(api.normalizeReserveHuntV1(save.reserveHuntV1, OWNER));
});
