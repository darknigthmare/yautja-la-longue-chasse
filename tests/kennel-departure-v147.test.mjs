import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const system = name => qa.load('app/game/systems/' + name + '.ts');
const saves = qa.load('app/game/save.ts');
const kennel = system('houndKennelV147');
const hounds = system('huntingHoundsV147');
const routes = system('homeworldWayfindingV112');
const street = system('homeworldStreetContactsV100');
const atlas = system('homeworldAtlasLandmarksV83');
const { homeworldAtlasLandmarksV111 } = system('homeworldObjectivesV111');
const { homeworldCapitalPostV115 } = system('homeworldCapitalPopulationV115');
const { createHomeworldWorldActorV77 } = system('homeworldWorldV77');
const { stepHomeworldCargoActorV108 } = system('homeworldCargoV108');
const owner = '2026-12-10T12:00:00.000Z';
const shipId = 'classic-predator-spaceship';
const view = 'app/game/HoundDepartureV147.tsx';
const [registerId, careId] = kennel.HOUND_KENNEL_CONTACT_IDS_V147;
const site = hounds.HOUND_KENNEL_LOCATION_V147;

test('CITY-28 · both routes lead from the landing pad to the correct live keeper on foot', () => {
  const save = saves.defaultSave(owner);
  const bytes = JSON.stringify(save);
  const records = homeworldAtlasLandmarksV111(save);
  const matches = atlas.homeworldAtlasSearchV83(records, 'Chenil CITY-28');
  assert.deepEqual(matches.map(record => record.id).sort(), [registerId, careId].sort());
  for (const id of [registerId, careId]) {
    const target = atlas.homeworldAtlasTargetV83(records, id);
    const post = homeworldCapitalPostV115(id);
    assert.deepEqual(target.position, post.point);
    assert.deepEqual(target.approach, post.approach);
    let actor = createHomeworldWorldActorV77();
    const origin = { actor, levelId: '0', interiorId: null };
    const plan = routes.homeworldRoutePlanV112(save, origin, id);
    assert.equal(plan.status, 'reachable', plan.reason);
    assert.equal(plan.stages.at(-1).kind, 'interact');
    assert(plan.distance > 500);
    assert.deepEqual(plan.stages.at(-1).points.at(-1), post.approach);
    assert.notEqual(plan.destinationKey, routes.homeworldDestinationKeyV109({ ...target, approach: post.point }));
    assert.equal(routes.homeworldRouteGuidanceV112(plan, origin, { ...save, createdAt: '2026-12-11T00:00:00.000Z' }), null);
    assert.equal(street.homeworldStreetContactReachedV100(id, { ...origin, seconds: 0 }), null);
    let frame = 0;
    for (; frame < 3000; frame++) {
      const guide = routes.homeworldRouteGuidanceV112(plan, { ...origin, actor }, save);
      if (guide.state === 'arrived') break;
      assert.equal(guide.state, 'walking', JSON.stringify(actor));
      const dx = guide.waypoint.x - actor.x, dy = guide.waypoint.y - actor.y;
      const span = Math.max(Math.abs(dx) / 330, Math.abs(dy) / 260, 1 / 60);
      actor = stepHomeworldCargoActorV108(actor, {
        moveX: dx / (330 * span), climb: dy / (260 * span), jumpPressed: false,
      }, 1 / 60, '0', save.homeworld.cargoV108);
    }
    assert(frame > 0 && frame < 3000, 'unreachable ' + id + ' from ' + JSON.stringify(actor));
    const at = { ...origin, actor, seconds: frame / 60 };
    assert.equal(street.nearestHomeworldStreetContactV100(at)?.id, id);
    assert.equal(street.homeworldStreetContactReachedV100(id, { ...at, suspended: true }), null);
    assert.equal(street.homeworldStreetContactReachedV100(id, { ...at, inTransit: true }), null);
  }
  assert.equal(JSON.stringify(save), bytes, 'walking directions must not grant an adoption or a visit');
});

test('CITY-28 · a wounded choice survives reload, can be rested and never resumes without selection', () => {
  const save = saves.defaultSave(owner);
  save.profile.clanMarks = kennel.HOUND_KENNEL_ADOPTION_PRICE_V147;
  const adopt = kennel.applyKennelActionV147(save, {
    type: 'recruit', catalogueId: 'original-companion-05', name: 'Sillage',
  }, site);
  assert(adopt.ok);
  save.houndsV147 = adopt.houndsV147;
  save.profile.clanMarks = adopt.clanMarks;
  assert.equal(adopt.clanMarks, 0);
  const chosen = kennel.activeKennelHoundV147(save, shipId);
  assert.equal(chosen.name, 'Sillage');
  const panel = controls => qa.render(view, { save, shipId, onGuide() {}, ...controls });
  assert.match(panel(), /Sillage · Pisteur/);
  assert.match(panel(), /data-hound-guide-v147="urban-v84:kennel-return"/);
  assert.doesNotMatch(panel({ lockedByHunt: true }), /peut partir/);
  const injury = hounds.woundHoundV147(save.houndsV147, chosen.id, owner);
  assert(injury.ok);
  save.houndsV147 = injury.state;
  const resumed = saves.parseSaveImport(saves.exportSave(save));
  assert(resumed.save, resumed.failure);
  const current = resumed.save;
  assert.equal(kennel.activeKennelHoundV147(current, shipId), null);
  const bytes = JSON.stringify(current);
  const props = { save: current, shipId, onGuide() {} };
  const rendered = qa.render(view, props);
  assert.match(rendered, /data-hound-departure-v147="wounded"/);
  assert.match(rendered, /Soins gratuits sur place pour Sillage/);
  assert.match(rendered, /data-hound-guide-v147="urban-v84:kennel-care"/);
  const guided = [];
  for (const disabled of [true, false]) {
    const element = qa.load(view).default({ ...props, disabled, onGuide: id => guided.push(id) });
    const button = element.props.children.find(child => child?.type === 'button');
    assert.equal(button.props.disabled, disabled);
    button.props.onClick();
  }
  assert.deepEqual(guided, [careId]);
  assert.equal(JSON.stringify(current), bytes);
  const visit = disabled => qa.render('app/game/HoundKennelPanelV147.tsx', {
    hounds: current.houndsV147, clanMarks: 0, disabled, onAction: () => false,
  });
  assert.match(visit(false), /data-hound-kennel-action="unchoose"/);
  assert.match(visit(false), /data-hound-kennel-action="heal"/);
  assert.match(visit(true), /disabled="" data-hound-kennel-action="unchoose"/);
  const rest = { type: 'choose', houndId: null };
  assert.equal(kennel.applyKennelActionV147(current, rest, 'medical-bay').reason, 'not-at-kennel');
  const rested = kennel.applyKennelActionV147(current, rest, site);
  assert(rested.ok);
  assert.equal(rested.houndsV147.hounds[0].condition, 'wounded');
  const heal = { type: 'heal', houndId: chosen.id };
  const after = { ...current, houndsV147: rested.houndsV147 };
  assert.equal(kennel.applyKennelActionV147(after, heal, 'medical-bay').ok, false);
  const healed = kennel.applyKennelActionV147(after, heal, site);
  assert(healed.ok);
  assert.equal(healed.clanMarks, 0);
  after.houndsV147 = healed.houndsV147;
  assert.equal(kennel.activeKennelHoundV147(after, shipId), null);
  const chosenAgain = kennel.applyKennelActionV147(after, { type: 'choose', houndId: chosen.id }, site);
  assert(chosenAgain.ok);
  const ready = saves.parseSaveImport(saves.exportSave({ ...after, houndsV147: chosenAgain.houndsV147 }));
  assert(ready.save, ready.failure);
  assert.deepEqual(kennel.activeKennelHoundV147(ready.save, shipId), chosen);
});
