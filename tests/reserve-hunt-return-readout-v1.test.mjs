import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveRescueCampaignV1, playReserveRescueInjuryV1 } from './helpers/reserve-rescue-campaign-v1.mjs';

const source = homeworldSceneSsrV78();
const readout = source.load('app/game/systems/reserveHuntReturnReadoutV1.ts');
const never = () => assert.fail('Le dossier de retour ne doit exécuter aucune commande.');
const ids = rows => rows.map(row => row.id);
const renderField = (save, extra = {}) => source.render('app/game/ReserveHuntFieldV2.tsx', { save, ...extra, onCommand: never, onExit: never });
const renderConsole = (campaign, save = campaign.game.save) => source.render('app/game/ReserveHuntCommandV1.tsx', {
  save, context: campaign.game.context, onCommand: never, onClose: never,
});
const supportHtml = (html, id) => html.split(`data-reserve-debrief-support-id="${id}"`)[1]?.split('</li>')[0] ?? '';
const playerHtml = html => html.slice(html.indexOf('data-reserve-debrief-player'), html.indexOf('data-reserve-equipment-manifest'));

function reachShuttle(campaign) {
  const world = campaign.worlds.reserveHuntWorldV2('vharuun');
  campaign.advance(field => campaign.pilot.toward(field, world.extraction), field => field.hybrid.sceneId === world.extraction.sceneId
    && field.hybrid.player.grounded && field.hybrid.player.z < 1
    && Math.hypot(field.player.x - world.extraction.x, field.player.y - world.extraction.y) <= world.extraction.radius - 6, 300);
  return world;
}

test('le dossier distingue chaque risque du rappel, de l’évacuation et des individus déjà à bord', () => {
  const c = reserveRescueCampaignV1(source), field = structuredClone(c.game.save.reserveHuntV1.active);
  // Readout-only variations: no fabricated status is passed to the writer.
  field.prey = ['active', 'stunned', 'captured', 'dead', 'escaped', 'descending'].map(status => ({ ...field.prey[0], id: `readout:${status}`, status }));
  const ally = field.supports[0];
  field.supports = [
    { ...ally, status: 'down', hp: 0 },
    { ...ally, id: 'cadet-sable', name: 'Sable', status: 'active' },
    { ...ally, id: 'readout-hound', name: 'Chien engagé', kind: 'hound', status: 'down', hp: 0 },
    { ...ally, id: 'readout-mount', name: 'Monture engagée', kind: 'mount', status: 'active', hp: 20 },
  ];
  field.hybrid.rescue.stabilizedIds = ['readout-mount'];
  const before = JSON.stringify(field), view = readout.reserveHuntReturnReadoutV1(field);
  assert.deepEqual(ids(view.unsecuredPrey), ['readout:active', 'readout:stunned']);
  assert.deepEqual(ids(view.securedPrey), ['readout:captured']);
  assert.deepEqual(ids(view.escapedPrey), ['readout:escaped']);
  assert.deepEqual(ids(view.undeployedPrey), ['readout:descending']);
  assert.deepEqual(ids(view.downAcolytes), ['karhek']);
  assert.deepEqual(ids(view.downCompanions), ['readout-hound']);
  assert.deepEqual(ids(view.recalledSupports), ['cadet-sable']);
  assert.deepEqual(ids(view.evacuatingSupports), ['readout-mount']);
  assert.equal(view.hasRisk, true); assert.equal(view.rescueEnabled, true);
  assert.equal(JSON.stringify(field), before, 'Lire les conséquences ne change aucune position ni identité.');
  field.supports[1].status = 'descending'; field.supports[3].status = 'extracted';
  const arrived = readout.reserveHuntReturnReadoutV1(field);
  assert.deepEqual(ids(arrived.undeployedSupports), ['cadet-sable']);
  assert.deepEqual(ids(arrived.aboardSupports), ['readout-mount']);
  assert.deepEqual(arrived.evacuatingSupports, []);
});

test('une stabilisation seule ne vaut pas rapatriement et les blessures ne masquent pas l’arrivée', () => {
  const c = reserveRescueCampaignV1(source), field = structuredClone(c.game.save.reserveHuntV1.active), actor = field.supports[0];
  const report = { outcome: 'returned', injuredSupportIds: [actor.id], missingAllyIds: [] };
  field.hybrid.rescue.stabilizedIds = [actor.id]; actor.status = 'extracted'; actor.hp = 20;
  const rescued = readout.reserveHuntSupportReturnReadoutV1(field, report, actor);
  assert.equal(rescued.outcome, 'rescued'); assert.equal(rescued.label, 'Secouru · rapatrié');
  assert.equal(rescued.recovering, true); assert.match(rescued.detail, /convalescence/);
  actor.status = 'down'; actor.hp = 0; report.missingAllyIds = [actor.id];
  const missing = readout.reserveHuntSupportReturnReadoutV1(field, report, actor);
  assert.equal(missing.outcome, 'missing'); assert.equal(missing.rescued, false); assert.equal(missing.recovering, false);
  assert.match(missing.detail, /Resté à terre/);
  actor.status = 'active';
  assert.match(readout.reserveHuntSupportReturnReadoutV1(field, report, actor).detail, /n’a pas confirmé/);
  report.missingAllyIds = []; actor.status = 'extracted'; field.hybrid.rescue.stabilizedIds = [];
  assert.equal(readout.reserveHuntSupportReturnReadoutV1(field, report, actor).label, 'Rapatrié · blessé');
  actor.status = 'descending'; report.injuredSupportIds = [];
  assert.equal(readout.reserveHuntSupportReturnReadoutV1(field, report, actor).outcome, 'undeployed');
  actor.kind = 'hound'; actor.status = 'active'; report.outcome = 'incapacitated';
  const hound = readout.reserveHuntSupportReturnReadoutV1(field, report, actor);
  assert.equal(hound.outcome, 'interrupted'); assert.equal(hound.recovering, false);
  assert.match(hound.detail, /soins du chien/);
});

test('le blessé réel est nommé avant les 45 ticks, le relâchement annule le geste et le bilan confirme l’absence', () => {
  const c = reserveRescueCampaignV1(source, { presentationRules: 'loadout-v1' });
  playReserveRescueInjuryV1(c); reachShuttle(c);
  const before = JSON.stringify(c.game.save), stored = c.game.storage.getItem(c.game.key);
  let html = renderField(c.game.save);
  assert.match(html, /data-reserve-return-review="field"/);
  assert.match(html, /data-return-risk="acolytes"/);
  assert.match(html, /data-return-risk-id="karhek"/);
  assert.match(html, /Sans secours avant l’embarquement/);
  assert.match(html, /data-reserve-return-progress="0"/);
  assert.doesNotMatch(html, /data-return-risk="prey"/);
  assert.equal(JSON.stringify(c.game.save), before); assert.equal(c.game.storage.getItem(c.game.key), stored);
  const paused = renderField(c.game.save, { externallyPaused: true });
  assert.match(paused, /data-reserve-return-review="pause"/); assert.match(paused, /data-return-group="stasis"/);
  c.act({ type: 'field-advance', frames: Array.from({ length: 18 }, () => ({ extract: true })) });
  assert.equal(c.game.save.reserveHuntV1.active.phase, 'hunt');
  assert.match(renderField(c.game.save), /data-reserve-return-progress="18"/);
  c.act({ type: 'field-advance', frames: [{}] });
  assert.equal(c.game.save.reserveHuntV1.active.extractionTicks, 0);
  c.advance(() => ({ extract: true }), field => field.phase === 'returned', 60);
  const state = c.game.save.reserveHuntV1;
  assert.deepEqual(state.history[0].missingAllyIds, ['karhek']);
  assert.equal(c.game.save.expeditionRoster.members.find(member => member.id === 'karhek').availability, 'missing');
  html = renderConsole(c);
  assert.match(html, /data-reserve-hunt-debrief=/); assert.match(html, /data-reserve-debrief-presentation="loadout-v1"/);
  const row = supportHtml(html, 'karhek');
  assert.match(row, /data-return-outcome="missing"/); assert.match(row, /data-recovering="false"/);
  assert.match(row, />Manquant</); assert.match(row, /Resté à terre/); assert.doesNotMatch(row, /Secouru · rapatrié|convalescence/);
  const temporary = source.render('app/game/ReserveHuntCommandV1.tsx', {
    save: c.game.save, context: c.game.context, temporary: true, onCommand: never, onClose: never,
  });
  assert.match(temporary, /Le registre temporaire conserve ces résultats/);
  assert.match(temporary, /Les pertes, captures et blessures restent uniquement dans cet essai/);
  assert.doesNotMatch(temporary, /Les pertes, captures et blessures sont déjà inscrites dans cette campagne/);
  assert.match(temporary, /data-reserve-debrief-presentation="loadout-v1"/);
  assert.match(temporary, /data-reserve-debrief-acolyte-rig="karhek"/);
});

test('le même acolyte secouru revient en convalescence avec son identité et son paquetage figés au bilan', () => {
  const c = reserveRescueCampaignV1(source, { presentationRules: 'loadout-v1' });
  playReserveRescueInjuryV1(c);
  c.act({ type: 'field-advance', frames: Array.from({ length: 60 }, () => ({ rescue: true, interact: true })) });
  c.advance(() => ({}), field => field.supports[0].status === 'extracted', 200);
  const world = reachShuttle(c);
  const aboard = renderField(c.game.save);
  assert.match(aboard, /data-return-group="aboard"/); assert.doesNotMatch(aboard, /data-return-risk="acolytes"/);
  c.advance(field => ({ ...c.pilot.toward(field, world.extraction), extract: true }), field => field.phase === 'returned', 100);
  const state = c.game.save.reserveHuntV1, bytes = c.game.storage.getItem(c.game.key), before = JSON.stringify(c.game.save);
  assert.equal(c.game.save.expeditionRoster.members.find(member => member.id === 'karhek').availability, 'recovering');
  assert.deepEqual(state.history[0].missingAllyIds, []); assert.deepEqual(state.history[0].injuredSupportIds, ['karhek']);
  const html = renderConsole(c), row = supportHtml(html, 'karhek');
  assert.match(row, /data-return-outcome="rescued"/); assert.match(row, /data-recovering="true"/);
  assert.match(row, /Secouru · rapatrié/); assert.match(row, /convalescence/); assert.match(row, /data-reserve-debrief-acolyte-rig="karhek"/);
  assert.match(html, /data-reserve-equipment-manifest="standard"/); assert.match(playerHtml(html), /data-hunter-rig/);
  const changed = structuredClone(c.game.save);
  changed.profile.hunterName = 'Un autre nom après le départ';
  changed.appearance = { ...changed.appearance, bodyMorphId: 'elder', dreadTintId: 'obsidian' };
  changed.loadout = { ...changed.loadout, weaponIds: ['wristblades', 'combistick'], gearIds: ['snare', 'motion-sensor'] };
  const changedHtml = renderConsole(c, changed);
  assert.equal(playerHtml(changedHtml), playerHtml(html)); assert.equal(supportHtml(changedHtml, 'karhek'), row);
  assert.doesNotMatch(playerHtml(changedHtml), /Un autre nom après le départ/);
  assert.equal(JSON.stringify(c.game.save), before); assert.equal(c.game.storage.getItem(c.game.key), bytes);
  const restored = c.saves.parseSaveImport(bytes); assert(restored.save, restored.failure);
  assert.equal(playerHtml(renderConsole(c, restored.save)), playerHtml(html));
});

test('un départ ancien sans présentation figée garde son bilan et ses conséquences réelles', () => {
  const c = reserveRescueCampaignV1(source, { rescue: false });
  c.advance(() => ({}), field => field.phase === 'hunt', 200);
  const world = reachShuttle(c);
  assert.match(renderField(c.game.save), /data-return-risk="prey"/);
  c.advance(field => ({ ...c.pilot.toward(field, world.extraction), extract: true }), field => field.phase === 'returned', 300);
  assert.equal(c.game.save.reserveHuntV1.active.presentationV1, undefined);
  const html = renderConsole(c);
  assert.match(html, /data-reserve-debrief-presentation="legacy"/);
  assert.match(html, /data-reserve-debrief-player/); assert.match(html, /data-reserve-equipment-manifest="standard"/);
  assert.match(html, /tenue de l’acolyte/); assert.doesNotMatch(html, /Tenue et paquetage engagés au départ/);
});
